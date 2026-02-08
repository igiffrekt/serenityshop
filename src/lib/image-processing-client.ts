/**
 * Client-side image processing pipeline:
 * 1. Convert HEIC to JPEG (if needed)
 * 2. Compress/resize to max 2000px width via canvas
 *
 * This runs before upload to reduce file sizes (phone photos are often 8-15MB)
 * and to convert HEIC (iPhone default) to a universally supported format.
 */

const MAX_CLIENT_WIDTH = 2000;
const JPEG_QUALITY = 0.85;

/** Check if a file is HEIC by magic bytes (ftyp at offset 4). */
async function isHeic(file: File): Promise<boolean> {
  if (file.size < 12) return false;
  const buffer = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  // ftyp at offset 4
  return (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  );
}

/** Convert HEIC blob to JPEG using heic2any. */
async function convertHeicToJpeg(file: File): Promise<File> {
  const heic2any = (await import("heic2any")).default;
  const result = await heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: JPEG_QUALITY,
  });
  const blob = Array.isArray(result) ? result[0] : result;
  // Rename: replace .heic extension with .jpg
  const name = file.name.replace(/\.heic$/i, ".jpg");
  return new File([blob], name, { type: "image/jpeg" });
}

/** Compress and resize an image file using canvas. Returns a JPEG File. */
function compressImage(file: File): Promise<File> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(url);

      let { width, height } = img;

      // Only downscale, never upscale
      if (width > MAX_CLIENT_WIDTH) {
        height = Math.round(height * (MAX_CLIENT_WIDTH / width));
        width = MAX_CLIENT_WIDTH;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file); // Fallback: return original if canvas fails
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          // Keep original name but ensure .jpg extension for JPEG output
          const name = file.name.replace(/\.[^.]+$/, ".jpg");
          resolve(new File([blob], name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        JPEG_QUALITY,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to load image: ${file.name}`));
    };

    img.src = url;
  });
}

/**
 * Process a single image file:
 * 1. Convert HEIC to JPEG if needed
 * 2. Compress/resize via canvas
 */
export async function processImageFile(file: File): Promise<File> {
  let processed = file;

  // Step 1: HEIC conversion
  if (await isHeic(processed)) {
    processed = await convertHeicToJpeg(processed);
  }

  // Step 2: Compress via canvas (resize to max 2000px, JPEG quality 0.85)
  processed = await compressImage(processed);

  return processed;
}

/**
 * Process multiple image files.
 * Returns processed files and any errors that occurred.
 */
export async function processImageFiles(
  files: File[],
): Promise<{ processed: File[]; errors: string[] }> {
  const processed: File[] = [];
  const errors: string[] = [];

  for (const file of files) {
    try {
      const result = await processImageFile(file);
      processed.push(result);
    } catch {
      errors.push(`${file.name}: Failed to process image`);
    }
  }

  return { processed, errors };
}
