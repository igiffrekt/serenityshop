export const dynamic = "force-dynamic";
// Allow longer execution for image processing
export const maxDuration = 60;

import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin-auth";
import { processImages } from "@/lib/image-processing";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  // Rate limit: 20 requests per hour per IP
  const ip = getClientIp(request);
  const { allowed, retryAfterSeconds } = rateLimit(
    `upload:${ip}`,
    20,
    60 * 60 * 1000,
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
    );
  }

  try {
    const formData = await request.formData();
    const imageFiles = formData.getAll("images") as File[];

    if (imageFiles.length === 0) {
      return NextResponse.json(
        { error: "No images provided" },
        { status: 400 },
      );
    }
    if (imageFiles.length > 5) {
      return NextResponse.json(
        { error: "Maximum 5 images allowed per upload" },
        { status: 400 },
      );
    }

    const subfolder = (formData.get("subfolder") as string) || "products";
    if (!["products", "custom-orders"].includes(subfolder)) {
      return NextResponse.json(
        { error: "Invalid subfolder. Must be 'products' or 'custom-orders'" },
        { status: 400 },
      );
    }

    const { urls, errors } = await processImages(imageFiles, subfolder);

    if (errors.length > 0) {
      return NextResponse.json(
        { error: "Some images failed validation", urls, errors },
        { status: 400 },
      );
    }

    return NextResponse.json({ urls });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json(
      { error: "Failed to process images" },
      { status: 500 },
    );
  }
}
