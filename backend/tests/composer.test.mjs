import test from "node:test";
import assert from "node:assert/strict";
import cron from "node-cron";
import { Account } from "../models/Account.ts";
import { ActivityLog } from "../models/ActivityLog.ts";
import { Generation } from "../models/Generation.ts";
import { Post } from "../models/Post.ts";
import { addImage, compose } from "../services/composer.ts";
import { renderIllustration } from "../services/illustration.ts";

process.env.ZERNIO_API_KEY = "test-key";
const { default: zernio } = await import("../config/zernio.ts");
const { generatePost, deleteGeneration, attachGenerationImage, schedulePost } = await import("../controllers/postController.ts");
const { initScheduler } = await import("../services/schedulerService.ts");

const layers = ["#ff0000", "#00ff00", "#0000ff"].map((color, i) => ({
  color, path: `M0 0H${500 - i * 100}V500H0Z`,
}));

const imageUrl = renderIllustration(layers);
const png = imageUrl.split(",")[1];

test.beforeEach(() => {
  for (const key of ["HF_TOKEN", "HUGGINGFACE_API_KEY", "OPENAI_API_KEY", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN",
    "NODE_ENV", "NVIDIA_API_KEY", "NVIDIA_IMAGE_TRIAL"]) {
    delete process.env[key];
  }
  process.env.GEMINI_API_KEY = "test";
});

function enableTrial() {
  Object.assign(process.env, {
    NODE_ENV: "development", NVIDIA_API_KEY: "trial-key", NVIDIA_IMAGE_TRIAL: "true",
    CLOUDFLARE_ACCOUNT_ID: "test-account", CLOUDFLARE_API_TOKEN: "test-token",
  });
}

for (const useFallback of [false, true]) {
  test(`NVIDIA is first and the relevance retry stays on ${useFallback ? "Cloudflare after 404" : "NVIDIA"}`, async t => {
    enableTrial();
    process.env.OPENAI_API_KEY = "unused";
    const calls = [];
    let reviews = 0;
    t.mock.method(globalThis, "fetch", async (url, options) => {
      const host = new URL(url).host;
      if (host === "ai.api.nvidia.com") {
        const body = JSON.parse(options.body);
        calls.push(["NVIDIA", body.prompt]);
        assert.equal(options.headers.Authorization, "Bearer trial-key");
        assert.deepEqual(body, {
          model_mode: "text2image", prompt: body.prompt, resolution: "720_1_1", num_frames: 1,
          num_inference_steps: 50, guidance_scale: 4, flow_shift: 3,
        });
        return useFallback ? new Response("Not found", { status: 404 }) : Response.json({ b64_image: png });
      }
      if (host === "api.cloudflare.com") {
        calls.push(["Cloudflare", options.body.get("prompt")]);
        return Response.json({ result: { image: png } });
      }
      assert.equal(host, "generativelanguage.googleapis.com");
      const parts = JSON.parse(options.body).contents[0].parts;
      const text = parts.some(p => p.inlineData) ? (++reviews === 1 ? "NO: Use red glaze" : "YES") : "A mug";
      return Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] } }] });
    });
    const result = await addImage("Red mug", "Coffee", "user");
    assert.equal(result.mediaUrl, imageUrl);
    assert.deepEqual(calls.map(([name]) => name), useFallback ? ["NVIDIA", "Cloudflare", "Cloudflare"] : ["NVIDIA", "NVIDIA"]);
    assert.equal(calls[0][1], "A mug");
    assert.match(calls.at(-1)[1], /Use red glaze.*Red mug/s);
    assert.equal(reviews, 2);
  });
}

test("production ignores the local NVIDIA trial", async t => {
  enableTrial();
  process.env.NODE_ENV = "production";
  delete process.env.GEMINI_API_KEY;
  t.mock.method(globalThis, "fetch", async () => Response.json({ result: { image: png } }));
  await addImage("Red mug", "Coffee", "user");
  assert.equal(new URL(globalThis.fetch.mock.calls[0].arguments[0]).host, "api.cloudflare.com");
});

for (const status of [401, 403, 422]) {
  test(`NVIDIA HTTP ${status} does not send the brief to a fallback`, async t => {
    enableTrial();
    delete process.env.GEMINI_API_KEY;
    t.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
    await assert.rejects(addImage("Red mug", "Coffee", "user"), /NVIDIA/);
    assert.equal(globalThis.fetch.mock.callCount(), 1);
  });
}

test("both provider errors are visible and the caption survives", async t => {
  enableTrial();
  t.mock.method(globalThis, "fetch", async url => {
    const host = new URL(url).host;
    if (host === "ai.api.nvidia.com") return new Response(null, { status: 404 });
    if (host === "api.cloudflare.com") return new Response(null, { status: 429 });
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "Coffee break" }] } }] });
  });
  const result = await compose("Red mug", "Casual", true, "user");
  assert.equal(result.content, "Coffee break");
  assert.equal(result.mediaUrl, "");
  assert.match(result.imageError, /NVIDIA.*404.*Cloudflare image limit/);
});

test("the image deadline cancels a stalled request and returns the caption", async t => {
  process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
  process.env.CLOUDFLARE_API_TOKEN = "test-token";
  let imageSignal;
  let imageStarted;
  const started = new Promise(resolve => { imageStarted = resolve; });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (new URL(url).host === "api.cloudflare.com") {
      imageSignal = options.signal;
      imageStarted();
      return new Promise(() => {});
    }
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "Coffee break" }] } }] });
  });

  const pending = compose("Red mug", "Casual", true, "user");
  await started;
  t.mock.timers.tick(45000);
  const result = await pending;
  assert.equal(imageSignal.aborted, true);
  assert.equal(result.content, "Coffee break");
  assert.equal(result.mediaUrl, "");
  assert.match(result.imageError, /timed out/);
});

test("a stalled relevance review does not discard the generated image", async t => {
  process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
  process.env.CLOUDFLARE_API_TOKEN = "test-token";
  let reviewStarted;
  const started = new Promise(resolve => { reviewStarted = resolve; });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (new URL(url).host === "api.cloudflare.com") return Response.json({ result: { image: png } });
    if (JSON.parse(options.body).contents[0].parts.some(part => part.inlineData)) {
      reviewStarted();
      return new Promise(() => {});
    }
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "A red mug" }] } }] });
  });

  const pending = addImage("Red mug", "Coffee", "user");
  await started;
  t.mock.timers.tick(8000);
  assert.equal((await pending).mediaUrl, imageUrl);
});

test("NVIDIA connection failure falls back and Cloudflare retries a temporary outage once", async t => {
  enableTrial();
  delete process.env.GEMINI_API_KEY;
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async url => {
    if (new URL(url).host === "ai.api.nvidia.com") throw new TypeError("fetch failed");
    if (++attempts === 1) return new Response(null, { status: 503 });
    return Response.json({ result: { image: png } });
  });
  const result = await addImage("Red mug", "Coffee", "user");
  assert.equal(attempts, 2);
  assert.equal(result.mediaUrl, imageUrl);
});

test("rejects markup in model-generated paths", () => {
  assert.throws(() => renderIllustration([...layers, { color: "#ffffff", path: 'M0"/><image href="x"/>' }]));
});

test("an image draft saves the original brief when caption generation fails", async t => {
  enableTrial();
  t.mock.method(globalThis, "fetch", async url => {
    assert.equal(new URL(url).host, "generativelanguage.googleapis.com");
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "" }] } }] });
  });
  t.mock.method(Generation, "create", async doc => doc);
  let response;
  await generatePost({
    user: { _id: "123456789012345678901234" },
    body: { prompt: "A red mug", generateImage: true, deferImage: true },
  }, {
    status(code) { assert.equal(code, 201); return this; },
    json(body) { response = body; },
  }, assert.fail);
  assert.equal(response.data.content, "A red mug");
  assert.equal(response.data.captionFallback, true);
  assert.equal(response.data.mediaUrl, "");
  assert.equal(response.imageUnavailable, false);
  assert.equal(globalThis.fetch.mock.callCount(), 1);
});

for (const mode of ["image ready", "caption fails", "image fails", "unrelated", "text only"]) {
  test(mode, async t => {

    let imageCalls = 0;
    t.mock.method(globalThis, "fetch", async (_, options) => {
      const body = JSON.parse(options.body);
      const isImage = body.generationConfig?.responseModalities?.includes("IMAGE");
      const review = body.contents[0].parts.some(part => part.inlineData);
      if (isImage) {
        imageCalls++;
        assert.match(body.contents[0].parts[0].text, /red cup/);
      }
      if (isImage && mode !== "image fails") {
        return Response.json({ candidates: [{ content: { role: "model", parts: [{ inlineData: { mimeType: "image/png", data: png } }] } }] });
      }
      const text = review ? (mode === "unrelated" ? "NO" : "YES")
        : body.systemInstruction?.parts[0].text.includes("English image generation prompt") ? "A red cup"
        : mode === "caption fails" ? "" : "Sample caption";
      return Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] } }] });
    });
    t.mock.method(Generation, "create", async doc => {
      const generation = new Generation(doc);
      await generation.validate();
      return generation;
    });
    let response;
    await generatePost({
      user: { _id: "123456789012345678901234" },
      body: { prompt: "A cup", generateImage: mode === "text only" ? false : undefined },
    }, {
      status(code) { assert.equal(code, 201); return this; },
      json(body) { response = body; },
    }, error => { throw error; });
    assert.equal(imageCalls, mode === "text only" ? 0 : 1);
    assert.equal(response.data.content, mode === "caption fails" ? "A cup" : "Sample caption");
    assert.equal(response.data.captionFallback, mode === "caption fails");
    const unavailable = mode === "image fails" || mode === "unrelated";
    assert.equal(response.imageUnavailable, unavailable);
    assert.equal(response.data.mediaType, mode === "text only" || unavailable ? undefined : "image");
    if (unavailable) assert.equal(response.data.mediaUrl, "");
    if (mode === "text only") assert.equal(globalThis.fetch.mock.callCount(), 1);
    if (!unavailable && mode !== "text only") assert.equal(response.data.mediaUrl, imageUrl);
  });
}

const request = { params: { id: "123456789012345678901234" }, user: { _id: "987654321098765432109876" } };
const ownerFilter = { _id: request.params.id, user: request.user._id };

for (const uploadSucceeds of [true, false]) {
  test(`scheduling uploads saved bytes immediately and ${uploadSucceeds ? "keeps the selected time" : "leaves the draft on failure"}`, async t => {
    const saved = { mediaUrl: imageUrl };
    t.mock.method(Generation, "findOne", async filter => {
      assert.deepEqual(filter, ownerFilter);
      return saved;
    });
    const uploadUrl = "https://storage.example.org/signed-put";
    const publicUrl = "https://media.zernio.com/temp/mug.png";
    const bytes = Buffer.from(png, "base64");
    const scheduledFor = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    t.mock.method(zernio.media, "getMediaPresignedUrl", async ({ body }) => {
      assert.deepEqual(body, { filename: "post.png", contentType: "image/png", size: bytes.length });
      return { data: { uploadUrl, publicUrl } };
    });
    const put = t.mock.method(globalThis, "fetch", async (url, options) => {
      assert.equal(url, uploadUrl);
      assert.equal(options.method, "PUT");
      assert.deepEqual(options.headers, { "Content-Type": "image/png" });
      assert.deepEqual(Buffer.from(options.body), bytes);
      return new Response(null, { status: uploadSucceeds ? 200 : 503 });
    });
    const create = t.mock.method(Post, "create", async doc => {
      assert.equal(put.mock.callCount(), 1);
      assert.equal(doc.status, "scheduled");
      assert.equal(doc.mediaUrl, publicUrl);
      assert.deepEqual(doc.scheduledFor, scheduledFor);
      assert.deepEqual(doc.mediaUpload.bytes, bytes);
      const post = new Post(doc);
      await post.validate();
      return post;
    });
    const publish = t.mock.method(zernio.posts, "createPost", assert.fail);

    let response;
    await schedulePost({
      ...request,
      body: { content: "A red mug", platforms: ["instagram"], scheduledFor, storedImageId: request.params.id },
    }, {
      status(code) { assert.equal(code, uploadSucceeds ? 201 : 503); return this; },
      json(body) { response = body; },
    }, assert.fail);

    assert.equal(put.mock.callCount(), 1);
    assert.equal(create.mock.callCount(), uploadSucceeds ? 1 : 0);
    assert.equal(publish.mock.callCount(), 0);
    assert.equal(saved.mediaUrl, imageUrl);
    if (uploadSucceeds) assert.equal(response.post.mediaUpload, undefined);
    else assert.match(response.message, /Zernio could not upload/);
  });
}

test("the scheduler refreshes an old Zernio upload before publishing a due post", async t => {
  let tick;
  t.mock.method(cron, "schedule", (_, run) => { tick = run; });
  const post = new Post({
    user: request.user._id, content: "A red mug", platforms: ["instagram"],
    scheduledFor: new Date(Date.now() - 1000), status: "scheduled",
    mediaUrl: "https://media.zernio.com/temp/old.png", mediaType: "image",
    mediaUpload: { bytes: Buffer.from(png, "base64"), contentType: "image/png", uploadedAt: new Date("2020-01-01") },
  });
  t.mock.method(Post, "find", query => {
    assert.equal(query.status, "scheduled");
    assert.ok(post.scheduledFor <= query.scheduledFor.$lte);
    return { select(projection) { assert.equal(projection, "+mediaUpload"); return [post]; } };
  });
  t.mock.method(Account, "find", async () => [{ platform: "instagram", zernioAccountId: "account-id" }]);
  t.mock.method(post, "save", async () => post);
  t.mock.method(ActivityLog, "create", async () => ({}));
  const freshUrl = "https://media.zernio.com/temp/fresh.png";
  t.mock.method(zernio.media, "getMediaPresignedUrl", async () => ({
    data: { uploadUrl: "https://storage.example.org/signed-put", publicUrl: freshUrl },
  }));
  const put = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 200 }));
  const publish = t.mock.method(zernio.posts, "createPost", async ({ body }) => {
    assert.equal(put.mock.callCount(), 1);
    assert.equal(body.publishNow, true);
    assert.deepEqual(body.mediaItems, [{ type: "image", url: freshUrl }]);
    return { data: { post: {} } };
  });

  initScheduler();
  await tick();
  assert.equal(publish.mock.callCount(), 1);
  assert.equal(post.status, "published");
  assert.equal(post.mediaUpload, undefined);
});

test("delete is restricted to the owner's history", async t => {
  for (const deletedCount of [0, 1]) {
    const deletion = t.mock.method(Generation, "deleteOne", async filter => {
      assert.deepEqual(filter, ownerFilter);
      return { deletedCount };
    });
    let status;
    await deleteGeneration(request, { sendStatus(code) { status = code; } }, assert.fail);
    assert.equal(status, deletedCount ? 204 : 404);
    deletion.mock.restore();
  }
});

test("replacing an image preserves the caption and checks the previous image", async t => {
  process.env.GEMINI_API_KEY = "test";
  process.env.HF_TOKEN = "hf_test";
  let failed = false;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (!String(url).includes("googleapis.com")) {
      failed = true;
      throw new TypeError("Connection unavailable");
    }
    const body = JSON.parse(options.body);
    const part = body.generationConfig?.responseModalities ? { inlineData: { mimeType: "image/png", data: png } } : { text: "YES" };
    return Response.json({ candidates: [{ content: { role: "model", parts: [part] } }] });
  });
  const original = { prompt: "Cup", content: "Coffee", mediaUrl: "old" };
  t.mock.method(Generation, "findOne", async filter => {
    assert.deepEqual(filter, ownerFilter);
    return original;
  });
  t.mock.method(Generation, "findOneAndUpdate", async (filter, update) => {
    assert.deepEqual(filter, { ...ownerFilter, mediaUrl: "old" });
    assert.equal(update.$set.content, undefined);
    return { ...original, ...update.$set };
  });
  let saved;
  await attachGenerationImage({ ...request, body: { replace: true } }, { json({ data }) { saved = data; } }, assert.fail);
  assert.equal(failed, true);
  assert.equal(saved.mediaUrl, imageUrl);
});

test("OpenAI receives the original subject and caption with web and image tools", async t => {
  process.env.OPENAI_API_KEY = "openai-test";
  process.env.CLOUDFLARE_ACCOUNT_ID = "unused";
  let requestBody;
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push(String(url));
    const body = JSON.parse(options.body);
    if (String(url).includes("api.openai.com")) {
      requestBody = body;
      return Response.json({ output: [
        { type: "web_search_call" },
        { type: "image_generation_call", result: png },
      ] });
    }
    const text = body.contents[0].parts.some(p => p.inlineData) ? "YES" : "A caption";
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] } }] });
  });
  const prompt = "Describe the blue hour at Hawa Mahal in Jaipur";
  const result = await compose(prompt, "Casual", true, request.user._id);
  assert.equal(result.mediaUrl, imageUrl);
  assert.deepEqual(JSON.parse(requestBody.input), { prompt, caption: "A caption" });
  assert.equal(requestBody.store, false);
  assert.match(requestBody.safety_identifier, /^[0-9a-f]{64}$/);
  assert.deepEqual(requestBody.tools.map(tool => tool.type), ["web_search", "image_generation"]);
  assert.equal(requestBody.tools[1].quality, "high");
  assert.equal(calls.length, 3);
  await compose(prompt, "Casual", false, request.user._id);
  assert.equal(calls.length, 4);
  assert.equal(calls.filter(url => url.includes("api.openai.com")).length, 1);
});

test("Cloudflare gets a multipart visual prompt and returns a verified image", async t => {
  process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
  process.env.CLOUDFLARE_API_TOKEN = "test-token";
  let form;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (String(url).includes("api.cloudflare.com")) {
      form = options.body;
      return Response.json({ result: { image: png } });
    }
    const text = JSON.parse(options.body).contents[0].parts.some(p => p.inlineData) ? "YES" : "Red cargo bike in the Alps";
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] } }] });
  });
  const result = await addImage("Red cargo bike", "In the Alps", request.user._id);
  assert.equal(result.mediaUrl, imageUrl);
  assert.equal(form.get("prompt"), "Red cargo bike in the Alps");
  assert.equal(form.get("width"), "1024");
});

test("a provider limit saves the caption and does not generate a substitute", async t => {
  process.env.OPENAI_API_KEY = "test";
  t.mock.method(globalThis, "fetch", async url => {
    if (String(url).includes("api.openai.com")) return Response.json({}, { status: 429 });
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text: "Keep this caption" }] } }] });
  });
  const result = await compose("Jasmine tea", "Funny", true, request.user._id);
  assert.equal(result.content, "Keep this caption");
  assert.equal(result.mediaUrl, "");
  assert.match(result.imageError, /OpenAI image limit/);
  assert.equal(globalThis.fetch.mock.callCount(), 2);
});

test("Cloudflare retries a rejected image with the original brief", async t => {
  process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
  process.env.CLOUDFLARE_API_TOKEN = "test-token";
  const prompts = [];
  let reviews = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (String(url).includes("api.cloudflare.com")) {
      prompts.push(options.body.get("prompt"));
      return Response.json({ result: { image: png } });
    }
    const parts = JSON.parse(options.body).contents[0].parts;
    const text = parts.some(part => part.inlineData) ? (++reviews === 1 ? "NO: Paint the frame orange." : "YES") : "A bicycle";
    return Response.json({ candidates: [{ content: { role: "model", parts: [{ text }] } }] });
  });
  const prompt = "An orange bicycle against a purple wall";
  const result = await addImage(prompt, "Weekend cycling", request.user._id);
  assert.equal(result.mediaUrl, imageUrl);
  assert.equal(prompts.length, 2);
  assert.equal(prompts[0], "A bicycle");
  assert.match(prompts[1], /Paint the frame orange/);
  assert.ok(prompts[1].endsWith(prompt));
  assert.equal(reviews, 2);
});
