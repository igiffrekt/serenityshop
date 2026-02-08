import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import crypto from "crypto";
import path from "path";
import fs from "fs/promises";

// Per The_Skeptic's security recommendations
sharp.cache(false);
sharp.concurrency(1);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_DIMENSION = 10000;
const RESIZE_WIDTH = 1000;
const WEBP_QUALITY = 82;
const LIMIT_INPUT_PIXELS = 100_000_000;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
]);

const ALLOWED_FILE_TYPE_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heif",
  "image/heic",
]);

export interface ImageValidationError {
  field: string;
  message: string;
}

export function validateImageFile(
  file: File,
): ImageValidationError | null {
  if (file.size > MAX_FILE_SIZE) {
    return {
      field: "images",
      message: `File "${file.name}" exceeds maximum size of 10MB`,
    };
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      field: "images",
      message: `File "${file.name}" has unsupported type "${file.type}". Accepted: JPEG, PNG, WebP, HEIC`,
    };
  }
  return null;
}

export async function validateImageBuffer(
  buffer: Buffer,
  filename: string,
): Promise<ImageValidationError | null> {
  // Validate magic bytes using file-type
  const type = await fileTypeFromBuffer(buffer);
  if (!type || !ALLOWED_FILE_TYPE_MIMES.has(type.mime)) {
    return {
      field: "images",
      message: `File "${filename}" failed format validation. File content does not match an accepted image format.`,
    };
  }

  // Check dimensions to prevent decompression bombs
  try {
    const metadata = await sharp(buffer, {
      limitInputPixels: LIMIT_INPUT_PIXELS,
    }).metadata();

    if (
      metadata.width &&
      metadata.height &&
      (metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION)
    ) {
      return {
        field: "images",
        message: `File "${filename}" dimensions (${metadata.width}x${metadata.height}) exceed maximum of ${MAX_DIMENSION}x${MAX_DIMENSION}`,
      };
    }
  } catch {
    return {
      field: "images",
      message: `File "${filename}" could not be read as a valid image`,
    };
  }

  return null;
}

export async function processImage(
  buffer: Buffer,
  subfolder: string,
): Promise<string> {
  const filename = `${crypto.randomUUID()}.webp`;
  const uploadDir = path.join(
    process.cwd(),
    "public",
    "uploads",
    subfolder,
  );

  await fs.mkdir(uploadDir, { recursive: true });

  const outputPath = path.join(uploadDir, filename);

  await sharp(buffer, { limitInputPixels: LIMIT_INPUT_PIXELS })
    .resize({ width: RESIZE_WIDTH, withoutEnlargement: true })
    .webp({ quality: WEBP_QUALITY })
    .toFile(outputPath);

  return `/uploads/${subfolder}/${filename}`;
}

/**
 * Sanitize original filename: strip HTML tags, limit length, remove path separators.
 */
export function sanitizeFilename(name: string): string {
  return name
    .replace(/<[^>]*>/g, "") // strip HTML tags
    .replace(/[/\\]/g, "_") // replace path separators
    .slice(0, 255); // truncate to reasonable length
}

export async function processImages(
  files: File[],
  subfolder: string,
): Promise<{ urls: string[]; originalNames: string[]; errors: ImageValidationError[] }> {
  const urls: string[] = [];
  const originalNames: string[] = [];
  const errors: ImageValidationError[] = [];

  for (const file of files) {
    const fileError = validateImageFile(file);
    if (fileError) {
      errors.push(fileError);
      continue;
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const bufferError = await validateImageBuffer(buffer, file.name);
    if (bufferError) {
      errors.push(bufferError);
      continue;
    }

    const url = await processImage(buffer, subfolder);
    urls.push(url);
    originalNames.push(sanitizeFilename(file.name));
  }

  return { urls, originalNames, errors };
}
