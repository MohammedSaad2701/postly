import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { Resvg } from "@resvg/resvg-js";

type Layer = { color: string; path: string; strokeWidth?: number };

function validLayer(layer: Layer) {
  return layer && typeof layer.color === "string" && /^#[a-f0-9]{6}$/i.test(layer.color)
    && typeof layer.path === "string" && layer.path.length <= 2400
    && /^M[MLHVCSQTAZ0-9., +\-]+$/i.test(layer.path)
    && (layer.strokeWidth === undefined || (Number.isFinite(layer.strokeWidth) && layer.strokeWidth >= 0 && layer.strokeWidth <= 40));
}

export function renderIllustration(layers: Layer[]) {
  // Only allow geometry and solid colors. Never render model-supplied markup.
  if (!Array.isArray(layers) || layers.length < 3 || layers.length > 60 || !layers.every(validLayer)) {
    throw new Error("Invalid illustration");
  }
  const shapes = layers.map(({ color, path, strokeWidth = 0 }) => {
    if (strokeWidth) return `<path fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" d="${path}"/>`;
    return `<path fill="${color}" d="${path}"/>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 500 500">${shapes.join("")}</svg>`;
  const renderer = new Resvg(svg, { font: { loadSystemFonts: false } });
  return "data:image/png;base64," + renderer.render().asPng().toString("base64");
}

export async function illustrate(prompt: string, signal: AbortSignal) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const result = await ai.models.generateContent({
    model: "gemini-3.5-flash",
    contents: prompt,
    config: {
      abortSignal: signal,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: `Design a polished editorial illustration for this social post as 20 to 48 SVG paths in back-to-front order. Use a 500 by 500 canvas, start with a full background M0 0H500V500H0Z. Center the subject at (250,250), occupying the central 70 percent. Keep the entire subject and shadow within x=40..460 and y=40..460. Depict the requested object literally with its defining features. Use simple clean geometry and a clear silhouette. Draw a large recognizable subject, harmonious colors, layered details, cast shadows and highlights. Use strokeWidth=0 for solid filled silhouettes. Use strokeWidth=2 to 12 to draw open lines and outlines (e.g. wheel rims, spokes, frames, branches, faces), with no fill. Ensure components are connected at precise matching coordinates. Include visual detail and depth. No text. Each path starts with M, uses only standard SVG path commands and numbers. Colors are #RRGGBB.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: { color: { type: Type.STRING }, path: { type: Type.STRING }, strokeWidth: { type: Type.NUMBER } },
          required: ["color", "path", "strokeWidth"],
        },
      },
    },
  });
  const layers: Layer[] = JSON.parse(result.text || "[]");
  // Discard malformed details before visual review, without rendering untrusted markup.
  return renderIllustration(layers.map(layer => ({
    ...layer,
    path: layer.path.trim().replace(/\s+/g, " "),
    color: layer.color.trim().replace(/^#?([a-f0-9]{6})$/i, "#$1"),
  })).filter(validLayer));
}
