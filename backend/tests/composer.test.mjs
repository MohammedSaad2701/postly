import test from "node:test";
import assert from "node:assert/strict";
import { generatePost, deleteGeneration, attachGenerationImage } from "../controllers/postController.ts";
import { Generation } from "../models/Generation.ts";
import { cloudinary } from "../config/cloudinary.ts";
import { addImage, compose } from "../services/composer.ts";
import { renderIllustration } from "../services/illustration.ts";

const layers = ["#ff0000", "#00ff00", "#0000ff"].map((color, i) => ({
  color, path: `M0 0H${500 - i * 100}V500H0Z`,
}));

const png = renderIllustration(layers).split(",")[1];

test.beforeEach(() => {
  for (const key of ["HF_TOKEN", "HUGGINGFACE_API_KEY", "OPENAI_API_KEY", "CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"]) {
    delete process.env[key];
  }
  process.env.GEMINI_API_KEY = "test";
});

test("rejects markup in model-generated paths", () => {
  assert.throws(() => renderIllustration([...layers, { color: "#ffffff", path: 'M0"/><image href="x"/>' }]));
});

for (const mode of ["upload fails", "caption fails", "image fails", "unrelated", "text only"]) {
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
    t.mock.method(cloudinary.uploader, "upload", async () => {
      if (mode === "upload fails") throw new Error("upload failed");
      return { secure_url: "https://example.org/image.png" };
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
    if (mode === "upload fails") assert.match(response.data.mediaUrl, /^data:image\/png;base64,iVBOR/);
    if (mode === "caption fails") assert.equal(response.data.mediaUrl, "https://example.org/image.png");
  });
}

const request = { params: { id: "123456789012345678901234" }, user: { _id: "987654321098765432109876" } };
const ownerFilter = { _id: request.params.id, user: request.user._id };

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
  t.mock.method(cloudinary.uploader, "upload", async () => ({ secure_url: "https://example.org/new.png" }));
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
  assert.equal(saved.mediaUrl, "https://example.org/new.png");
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
  t.mock.method(cloudinary.uploader, "upload", async () => ({ secure_url: "https://example.org/new.png" }));
  const prompt = "Describe the blue hour at Hawa Mahal in Jaipur";
  const result = await compose(prompt, "Casual", true, request.user._id);
  assert.equal(result.mediaUrl, "https://example.org/new.png");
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
  t.mock.method(cloudinary.uploader, "upload", async () => ({ secure_url: "https://example.org/bike.png" }));
  const result = await addImage("Red cargo bike", "In the Alps", request.user._id);
  assert.equal(result.mediaUrl, "https://example.org/bike.png");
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
  t.mock.method(cloudinary.uploader, "upload", async () => ({ secure_url: "https://example.org/retry.png" }));
  const prompt = "An orange bicycle against a purple wall";
  const result = await addImage(prompt, "Weekend cycling", request.user._id);
  assert.equal(result.mediaUrl, "https://example.org/retry.png");
  assert.equal(prompts.length, 2);
  assert.equal(prompts[0], "A bicycle");
  assert.match(prompts[1], /Paint the frame orange/);
  assert.ok(prompts[1].endsWith(prompt));
  assert.equal(reviews, 2);
});
