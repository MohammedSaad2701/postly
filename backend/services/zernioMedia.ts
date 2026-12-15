import zernio from "../config/zernio.js";

const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
  ["video/mp4", "mp4"],
] as const);

type ContentType = "image/jpeg" | "image/png" | "image/webp" | "image/gif" | "video/mp4";

export async function uploadZernioMedia(bytes: Uint8Array, contentType: string) {
  const extension = extensions.get(contentType as ContentType);
  if (!extension || !bytes.length) throw new Error("Unsupported or empty media file");

  const signal = AbortSignal.timeout(20000);
  const { data, response } = await zernio.media.getMediaPresignedUrl({
    body: { filename: `post.${extension}`, contentType: contentType as ContentType, size: bytes.length },
    signal,
  });
  if (!data?.uploadUrl || !data.publicUrl) throw new Error(`Zernio upload URL request failed (HTTP ${response.status})`);
  if (!data.uploadUrl.startsWith("https://") || !data.publicUrl.startsWith("https://")) {
    throw new Error("Zernio returned an insecure media URL");
  }

  const upload = await fetch(data.uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: new Uint8Array(bytes),
    redirect: "error",
    signal,
  });
  if (!upload.ok) throw new Error(`Zernio media upload failed (HTTP ${upload.status})`);

  return data.publicUrl;
}
