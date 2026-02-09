export const dynamic = "force-dynamic";
// Allow longer execution for image processing (5 images at 10MB each)
export const maxDuration = 60;

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAuth } from "@/lib/admin-auth";
import { createCustomOrderSchema } from "@/lib/validation";
import { processImages } from "@/lib/image-processing";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const DEDUP_WINDOW_MS = 60_000; // 60 seconds

export async function GET(request: Request) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  const orders = await prisma.customOrder.findMany({
    include: { images: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  try {
    // Rate limit: 3 requests per hour per IP
    const ip = getClientIp(request);
    const { allowed, retryAfterSeconds } = rateLimit(
      `custom-orders:${ip}`,
      3,
      60 * 60 * 1000,
    );
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
      );
    }

    const formData = await request.formData();

    // Honeypot check — bots fill the hidden "website" field
    const honeypot = formData.get("website");
    if (honeypot) {
      // Silently return a fake success so bots don't know they were caught
      return NextResponse.json({ id: "ok" }, { status: 201 });
    }

    const parsed = createCustomOrderSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      productType: formData.get("productType"),
      description: formData.get("description"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    // Deduplication: check for identical submission within 60 seconds
    const recentDuplicate = await prisma.customOrder.findFirst({
      where: {
        email: parsed.data.email,
        description: parsed.data.description,
        createdAt: { gte: new Date(Date.now() - DEDUP_WINDOW_MS) },
      },
      include: { images: true },
    });

    if (recentDuplicate) {
      return NextResponse.json(recentDuplicate, { status: 200 });
    }

    const imageFiles = formData.getAll("images") as File[];
    if (imageFiles.length === 0) {
      return NextResponse.json(
        { error: "At least one reference image is required" },
        { status: 400 },
      );
    }
    if (imageFiles.length > 5) {
      return NextResponse.json(
        { error: "Maximum 5 images allowed" },
        { status: 400 },
      );
    }

    const { urls: imageUrls, originalNames, errors: imageErrors } = await processImages(
      imageFiles,
      "custom-orders",
    );

    if (imageErrors.length > 0) {
      return NextResponse.json(
        { error: "Image validation failed", details: imageErrors },
        { status: 400 },
      );
    }

    const order = await prisma.customOrder.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        productType: parsed.data.productType,
        description: parsed.data.description,
        images: {
          create: imageUrls.map((url, index) => ({
            url,
            originalName: originalNames[index],
          })),
        },
      },
      include: { images: true },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("Failed to create custom order:", error);
    return NextResponse.json(
      { error: "Failed to create custom order" },
      { status: 500 },
    );
  }
}
