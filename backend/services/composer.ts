import { GoogleGenAI } from "@google/genai";
import { InferenceClient } from "@huggingface/inference";
import { illustrate } from "./illustration.js";
import { cloudinary } from "../config/cloudinary.js";

async function withTimeout<T>(ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    return await Promise.race([
      run(controller.signal),
      new Promise<never>((_, reject) => {
        controller.signal.addEventListener("abort", () => reject(new Error("Timed out")));
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

async function caption(prompt: string, tone: string) {
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing Gemini key");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  for (const model of ["gemini-3.1-flash-lite", "gemini-3.5-flash"]) {
    try {
      const response = await withTimeout(12000, abortSignal => ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          abortSignal,
          systemInstruction: `Write one ${tone} social media post with relevant hashtags and emojis. Return only the finished caption as plain text.`,
        },
      }));
      if (response.text?.trim()) return response.text.trim();
      throw new Error("No caption returned");
    } catch (error: any) {
      console.warn("Caption unavailable", model, error.status ?? error.name);
      if ([400, 401, 403].includes(error.status) || error.message === "No caption returned") throw error;
    }
  }
  throw new Error("Caption generation unavailable");
}

async function imageSource(prompt: string, signal: AbortSignal) {
  const token = process.env.HF_TOKEN || process.env.HUGGINGFACE_API_KEY;
  if (token) {
    try {
      const blob = await new InferenceClient(token).textToImage({
        provider: "fal-ai",
        model: "black-forest-labs/FLUX.1-schnell",
        inputs: prompt,
      }, { signal, retry_on_error: false, outputType: "blob" });
      if (!/^image\/(png|jpeg|webp)$/.test(blob.type) || !blob.size || blob.size > 8_000_000) throw new Error("Invalid image");
      const source = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString("base64")}`;
      return { source, illustration: false };
    } catch (error: any) {
      const status = error.httpResponse?.status;
      if (![401, 402, 403, 429, 503].includes(status) || !process.env.GEMINI_API_KEY) throw error;
      console.warn("Hugging Face unavailable, using illustration fallback", status);
    }
  }
  if (!process.env.GEMINI_API_KEY) throw new Error("Missing image credentials");
  return { source: await illustrate(prompt, signal), illustration: true };
}

async function image(prompt: string) {
  const { source, illustration } = await withTimeout(30000, signal => imageSource(prompt, signal));
  try {
    const uploaded = await withTimeout(15000, () => cloudinary.uploader.upload(source, {
      folder: "saas_social_posts",
      timeout: 15000,
    }));
    if (!uploaded.secure_url) throw new Error("No image URL returned");
    return { mediaUrl: uploaded.secure_url, illustration };
  } catch (error: any) {
    console.warn("Cloudinary upload failed, retaining downloadable image", error.http_code);
    return { mediaUrl: source, illustration };
  }
}

export async function compose(prompt: string, tone: string, generateImage: boolean) {
  const [text, picture] = await Promise.allSettled([
    caption(prompt, tone),
    generateImage ? image(prompt) : Promise.resolve({ mediaUrl: "", illustration: false }),
  ]);
  const { mediaUrl, illustration } = picture.status === "fulfilled" ? picture.value : { mediaUrl: "", illustration: false };
  let imageError: string | undefined;
  if (picture.status === "rejected") {
    const error = picture.reason;
    const status = error.httpResponse?.status ?? error.http_code ?? error.status;
    console.warn("Composer image failed", status, error.name);
    imageError = status === 402 ? "Check your Hugging Face inference credits."
      : status === 401 || status === 403 ? "Check image provider credentials and permissions."
      : error.message === "Timed out" ? "Image generation timed out. Try again."
      : "Image unavailable. Please try again.";
  }
  if (text.status === "rejected" && !mediaUrl) {
    throw Object.assign(new Error(imageError || "Caption unavailable. Please try again."), { status: 503 });
  }
  return {
    content: text.status === "fulfilled" ? text.value : prompt,
    captionFallback: text.status === "rejected",
    mediaUrl,
    illustration,
    imageError,
  };
}
