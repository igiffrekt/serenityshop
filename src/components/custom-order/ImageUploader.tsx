"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { validateFiles } from "@/lib/file-validation";
import { processImageFiles } from "@/lib/image-processing-client";
import { MAX_UPLOAD_FILES } from "@/lib/constants";

interface ImageUploaderProps {
  files: File[];
  onChange: (files: File[]) => void;
  error?: string;
}

interface PreviewItem {
  file: File;
  url: string;
}

export function ImageUploader({ files, onChange, error }: ImageUploaderProps) {
  const [previews, setPreviews] = useState<PreviewItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const announceRef = useRef<HTMLDivElement>(null);
  // Track blob URLs in a ref so we can revoke individually on remove
  const blobUrlsRef = useRef<Map<File, string>>(new Map());

  const announce = useCallback((message: string) => {
    if (announceRef.current) {
      announceRef.current.textContent = message;
    }
  }, []);

  /** Create a blob URL for a file, tracking it for later cleanup. */
  const createPreview = useCallback((file: File): PreviewItem => {
    const existing = blobUrlsRef.current.get(file);
    if (existing) return { file, url: existing };
    const url = URL.createObjectURL(file);
    blobUrlsRef.current.set(file, url);
    return { file, url };
  }, []);

  // Revoke all remaining blob URLs on unmount
  useEffect(() => {
    const urlMap = blobUrlsRef.current;
    return () => {
      urlMap.forEach((url) => URL.revokeObjectURL(url));
      urlMap.clear();
    };
  }, []);

  const handleFiles = useCallback(
    async (incoming: File[]) => {
      setValidationErrors([]);
      setProcessing(true);
      announce("Processing photos...");

      try {
        // Step 1: Validate magic bytes and file count (pre-compression size check is lenient)
        const { accepted: validated, errors: validationErrs } =
          await validateFiles(incoming, files.length);

        // Step 2: Process accepted files (HEIC conversion + compression)
        const { processed, errors: processingErrs } =
          await processImageFiles(validated);

        const allErrors = [...validationErrs, ...processingErrs];
        if (allErrors.length > 0) {
          setValidationErrors(allErrors);
        }

        if (processed.length > 0) {
          const updated = [...files, ...processed];
          // Create preview URLs for new files
          const newPreviews = [
            ...previews,
            ...processed.map((f) => createPreview(f)),
          ];
          setPreviews(newPreviews);
          onChange(updated);
          announce(
            `${processed.length} photo${processed.length > 1 ? "s" : ""} added. ${updated.length} of ${MAX_UPLOAD_FILES} total.`,
          );
        }
      } catch {
        setValidationErrors(["Failed to process images. Please try again."]);
      } finally {
        setProcessing(false);
      }
    },
    [files, previews, onChange, announce, createPreview],
  );

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFiles(droppedFiles);
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      handleFiles(selected);
      e.target.value = "";
    }
  }

  function removeFile(index: number) {
    const removed = files[index];
    // Immediately revoke the blob URL for the removed file
    const blobUrl = blobUrlsRef.current.get(removed);
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      blobUrlsRef.current.delete(removed);
    }
    const updated = files.filter((_, i) => i !== index);
    setPreviews((prev) => prev.filter((_, i) => i !== index));
    onChange(updated);
    announce(
      `${removed.name} removed. ${updated.length} of ${MAX_UPLOAD_FILES} photos remaining.`,
    );
  }

  const canAddMore = files.length < MAX_UPLOAD_FILES;

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-text-primary">
        Reference Photos
        <span className="ml-1 text-text-muted font-normal">
          ({files.length}/{MAX_UPLOAD_FILES})
        </span>
      </label>

      {/* Screen reader announcements */}
      <div ref={announceRef} aria-live="polite" className="sr-only" />

      {/* Drop zone */}
      {canAddMore && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !processing && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !processing) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Upload pet reference photos. Click or drag files here."
          aria-disabled={processing}
          className={cn(
            "flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors duration-200",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 focus-visible:ring-offset-cream",
            processing && "opacity-60 cursor-wait",
            dragOver
              ? "border-sage bg-mint/20"
              : "border-muted-gold hover:border-sage hover:bg-mint/5",
          )}
        >
          {processing ? (
            <>
              <Loader2
                size={28}
                className="text-sage animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
              <p className="mt-3 text-sm text-text-secondary">
                Processing photos...
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Converting and compressing for upload
              </p>
            </>
          ) : (
            <>
              <Upload size={28} className="text-sage" aria-hidden="true" />
              <p className="mt-3 text-sm text-text-secondary">
                Drop photos here or click to browse
              </p>
              <p className="mt-1 text-xs text-text-muted">
                JPEG, PNG, WebP, or HEIC. Photos will be compressed automatically.
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/heic"
        onChange={handleInputChange}
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        disabled={processing}
      />

      {/* Validation errors */}
      {validationErrors.length > 0 && (
        <div role="alert" className="space-y-1">
          {validationErrors.map((err, i) => (
            <p key={i} className="text-sm text-error">
              {err}
            </p>
          ))}
        </div>
      )}

      {/* Form-level error */}
      {error && (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      )}

      {/* Previews */}
      {previews.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {previews.map((preview, index) => (
            <div key={index} className="group relative">
              <div className="aspect-square overflow-hidden rounded-lg border border-muted-gold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.url}
                  alt={`Upload preview: ${preview.file.name}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <button
                onClick={() => removeFile(index)}
                type="button"
                aria-label={`Remove ${preview.file.name}`}
                className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-error text-white shadow-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error"
              >
                <X size={14} />
              </button>
              <p className="mt-1 truncate text-xs text-text-muted">
                {preview.file.name}
              </p>
              <p className="text-xs text-text-muted">
                {(preview.file.size / 1024 / 1024).toFixed(1)}MB
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
