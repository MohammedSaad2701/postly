import test from "node:test";
import assert from "node:assert/strict";
import { generatePost } from "../controllers/postController.ts";
import { Generation } from "../models/Generation.ts";
import { cloudinary } from "../config/cloudinary.ts";
import { renderIllustration } from "../services/illustration.ts";

const layers = ["#ff0000", "#00ff00", "#0000ff"].map((color, i) => ({
  color, path: `M0 0H${500 - i * 100}V500H0Z`,
}));

test("rejects markup in model-generated paths", () => {
  assert.throws(() => renderIllustration([...layers, { color: "#ffffff", path: 'M0"/><image href="x"/>' }]));
});

for (const mode of ["upload fails", "caption fails", "image fails", "text only"]) {
  test(mode, async t => {
    process.env.GEMINI_API_KEY = "test";
    delete process.env.HF_TOKEN;
    delete process.env.HUGGINGFACE_API_KEY;
    let imageCalls = 0;
    t.mock.method(globalThis, "fetch", async (_, options) => {
      const isImage = JSON.parse(options.body).generationConfig?.responseMimeType === "application/json";
      if (isImage) imageCalls++;
      const text = isImage ? (mode === "image fails" ? "[]" : JSON.stringify(layers))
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
      body: { prompt: "A cup", generateImage: mode !== "text only" },
    }, {
      status(code) { assert.equal(code, 201); return this; },
      json(body) { response = body; },
    }, error => { throw error; });
    assert.equal(imageCalls, mode === "text only" ? 0 : 1);
    assert.equal(response.data.content, mode === "caption fails" ? "A cup" : "Sample caption");
    assert.equal(response.data.captionFallback, mode === "caption fails");
    assert.equal(Boolean(response.imageError), mode === "image fails");
    if (mode === "upload fails") assert.match(response.data.mediaUrl, /^data:image\/png;base64,iVBOR/);
    if (mode === "caption fails") assert.equal(response.data.mediaUrl, "https://example.org/image.png");
  });
}
