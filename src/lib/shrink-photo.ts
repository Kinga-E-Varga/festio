import { PHOTO_MAX_MB, PHOTO_MAX_SIDE, PHOTO_PICK_MAX_MB } from "@/lib/config";
import { MB } from "@/lib/photos";

const QUALITY = 0.85;
const QUALITY_RETRY = 0.7;

export type PhotoProblem = "tooLarge" | "unreadable";

/** Why a picked photo can't be used. */
export class PhotoError extends Error {
  constructor(readonly problem: PhotoProblem) {
    super(problem);
  }
}

/** A photo's size scaled so its longer side is at most `max`; never enlarged. */
export function photoSize(
  width: number,
  height: number,
  max = PHOTO_MAX_SIDE,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Set once the browser has shown it can't make WebP (Safari), so later photos go straight to JPEG. */
let webpUnsupported = false;

function encode(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Draws the photo; on white for JPEG, which has no transparency. */
function draw(
  context: CanvasRenderingContext2D,
  bitmap: ImageBitmap,
  width: number,
  height: number,
  onWhite: boolean,
) {
  context.clearRect(0, 0, width, height);
  if (onWhite) {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(bitmap, 0, 0, width, height);
}

/** The canvas as WebP, or as JPEG once the browser has shown it can't make WebP (`redraw` puts it on white first). */
async function encodeBest(
  canvas: HTMLCanvasElement,
  quality: number,
  redraw: () => void,
): Promise<Blob | null> {
  if (!webpUnsupported) {
    const webp = await encode(canvas, "image/webp", quality);
    if (webp?.type === "image/webp") return webp;
    webpUnsupported = true;
    redraw();
  }
  return encode(canvas, "image/jpeg", quality);
}

/** Shrinks a picked photo in the browser: upright, at most `PHOTO_MAX_SIDE` on its longer side, WebP (or JPEG) under `PHOTO_MAX_MB`. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.size > PHOTO_PICK_MAX_MB * MB) throw new PhotoError("tooLarge");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new PhotoError("unreadable");
  }
  try {
    const { width, height } = photoSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new PhotoError("unreadable");
    draw(context, bitmap, width, height, webpUnsupported);
    for (const quality of [QUALITY, QUALITY_RETRY]) {
      const blob = await encodeBest(canvas, quality, () =>
        draw(context, bitmap, width, height, true),
      );
      if (!blob) throw new PhotoError("unreadable");
      if (blob.size <= PHOTO_MAX_MB * MB) return blob;
    }
    throw new PhotoError("tooLarge");
  } finally {
    bitmap.close();
  }
}
