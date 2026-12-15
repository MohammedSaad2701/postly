import { GoogleGenAI, Type } from "@google/genai";
import { Resvg } from "@resvg/resvg-js";

export function renderIllustration(layers: { color: string; path: string }[]) {
  // Only allow geometry and solid colors. Never render model-supplied markup.
  if (!Array.isArray(layers) || layers.length < 3 || layers.length > 60) throw new Error("Invalid illustration");
  const shapes = layers.map(({ color, path }) => {
    if (!/^#[a-f0-9]{6}$/i.test(color) || typeof path !== "string" || path.length > 2400 ||
        !/^M[MLHVCSQTAZ0-9., +\-]+$/i.test(path)) throw new Error("Invalid shape");
    return `<path fill="${color}" d="${path}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 500 500">${shapes.join("")}</svg>`;
  const renderer = new Resvg(svg, { font: { loadSystemFonts: false } });
  return "data:image/png;base64," + renderer.render().asPng().toString("base64");
}

export async function illustrate(prompt: string, signal: AbortSignal) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const result = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents: prompt,
    config: {
      abortSignal: signal,
      systemInstruction: `Design a polished editorial illustration for this social post as 12 to 24 filled SVG paths in back-to-front order. Use a 500 by 500 canvas, start with a full background M0 0H500V500H0Z. Center the subject at (250,250), occupying the central 70 percent. Keep the entire subject and shadow within x=40..460 and y=40..460. Draw a large recognizable subject, harmonious colors, layered details, cast shadows and highlights. No text. Each path starts with M, uses only standard SVG path commands and numbers. Colors are #RRGGBB.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { color: { type: Type.STRING }, path: { type: Type.STRING } },
          required: ["color", "path"],
        },
      },
    },
  });
  return renderIllustration(JSON.parse(result.text || "[]"));
}
