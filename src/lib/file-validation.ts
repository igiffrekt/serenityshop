import { MAX_UPLOAD_SIZE, MAX_UPLOAD_FILES } from "./constants";

/** Read the first N bytes of a File as a Uint8Array. */
async function readFileHeader(file: File, bytes: number): Promise<Uint8Array> {
  const slice = file.slice(0, bytes);
  const buffer = await slice.arrayBuffer();
  return new Uint8Array(buffer);
}

function matchBytes(
  header: Uint8Array,
  expected: number[],
  offset = 0,
): boolean {
  for (let i = 0; i < expected.length; i++) {
    if (header[offset + i] !== expected[i]) return false;
  }
  return true;
}

/** Validate file type by checking magic bytes, not just MIME. */
async function validateMagicBytes(file: File): Promise<boolean> {
  const header = await readFileHeader(file, 12);

  // JPEG: FF D8 FF
  if (matchBytes(header, [0xff, 0xd8, 0xff])) return true;

  // PNG: 89 50 4E 47
  if (matchBytes(header, [0x89, 0x50, 0x4e, 0x47])) return true;

  // WebP: RIFF....WEBP
  if (
    matchBytes(header, [0x52, 0x49, 0x46, 0x46]) &&
    matchBytes(header, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return true;
  }

  // HEIC: ftyp at offset 4, then brand string at offset 8
  // Must also check brand to exclude MP4/MOV which share the ISOBMFF ftyp marker
  if (matchBytes(header, [0x66, 0x74, 0x79, 0x70], 4)) {
    const brandStr = String.fromCharCode(header[8], header[9], header[10], header[11]);
    const heicBrands = ["heic", "heix", "hevc", "hevx", "mif1"];
    if (heicBrands.includes(brandStr)) return true;
  }

  return false;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/** Validate a single file: type (magic bytes) + size. */
export async function validateFile(file: File): Promise<FileValidationResult> {
  if (file.size > MAX_UPLOAD_SIZE) {
    const sizeMB = (MAX_UPLOAD_SIZE / 1024 / 1024).toFixed(0);
    return { valid: false, error: `File too large (max ${sizeMB}MB)` };
  }

  const validType = await validateMagicBytes(file);
  if (!validType) {
    return {
      valid: false,
      error: "Invalid file type. Allowed: JPEG, PNG, WebP, HEIC",
    };
  }

  return { valid: true };
}

/** Validate multiple files: individual checks + count limit. */
export async function validateFiles(
  newFiles: File[],
  existingCount: number,
): Promise<{ accepted: File[]; errors: string[] }> {
  const errors: string[] = [];
  const accepted: File[] = [];

  const totalAfter = existingCount + newFiles.length;
  if (totalAfter > MAX_UPLOAD_FILES) {
    errors.push(
      `Maximum ${MAX_UPLOAD_FILES} photos allowed. You can add ${Math.max(0, MAX_UPLOAD_FILES - existingCount)} more.`,
    );
    // Still validate the ones that can fit
    newFiles = newFiles.slice(0, MAX_UPLOAD_FILES - existingCount);
  }

  for (const file of newFiles) {
    const result = await validateFile(file);
    if (result.valid) {
      accepted.push(file);
    } else {
      errors.push(`${file.name}: ${result.error}`);
    }
  }

  return { accepted, errors };
}
