// Runs in the browser: turns iPhone HEIC into JPG and shrinks big images
// so 1 GB of free storage lasts for thousands of screenshots.

const MAX_EDGE = 1600; // px, longest side
const QUALITY = 0.82;
export const MAX_FILE_BYTES = 10 * 1024 * 1024; // matches the storage bucket limit

function isHeic(file: File) {
  return /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
}

export type PreparedFile = { blob: Blob; ext: string; mime: string; kind: "image" | "pdf" };

export async function prepareFile(file: File): Promise<PreparedFile> {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    return { blob: file, ext: "pdf", mime: "application/pdf", kind: "pdf" };
  }

  let source: Blob = file;
  if (isHeic(file)) {
    const heic2any = (await import("heic2any")).default;
    const out = await heic2any({ blob: file, toType: "image/jpeg", quality: QUALITY });
    source = Array.isArray(out) ? out[0] : out;
  }

  try {
    const bitmap = await createImageBitmap(source);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // transparent PNGs get a white background
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const jpeg = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", QUALITY));
    if (jpeg && (jpeg.size < source.size || isHeic(file))) {
      return { blob: jpeg, ext: "jpg", mime: "image/jpeg", kind: "image" };
    }
  } catch {
    // Browser couldn't decode it; fall through and upload the original.
  }
  const ext = (source.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  return { blob: source, ext, mime: source.type || "image/jpeg", kind: "image" };
}
