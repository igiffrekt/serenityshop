export const dynamic = "force-dynamic";
// Allow longer execution for image processing + Stripe sync
export const maxDuration = 60;

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { requireAdminAuth } from "@/lib/admin-auth";
import { createProductSchema, productQuerySchema } from "@/lib/validation";
import { processImages } from "@/lib/image-processing";
import { slugify } from "@/lib/slugify";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const parsed = productQuerySchema.safeParse({
    category: searchParams.get("category") ?? undefined,
    featured: searchParams.get("featured") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    offset: searchParams.get("offset") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const { category, featured, limit, offset } = parsed.data;

  const where = {
    active: true,
    ...(featured !== undefined && { featured }),
    ...(category && {
      category: { slug: category },
    }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({ products, total });
}

export async function POST(request: NextRequest) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const formData = await request.formData();

    const parsed = createProductSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description"),
      price: formData.get("price"),
      categoryId: formData.get("categoryId"),
      featured: formData.get("featured"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const { name, description, price, categoryId, featured } = parsed.data;

    const categoryExists = await prisma.category.findUnique({
      where: { id: categoryId },
    });
    if (!categoryExists) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 400 },
      );
    }

    // Process images
    const imageFiles = formData.getAll("images") as File[];
    if (imageFiles.length === 0) {
      return NextResponse.json(
        { error: "At least one image is required" },
        { status: 400 },
      );
    }
    if (imageFiles.length > 5) {
      return NextResponse.json(
        { error: "Maximum 5 images allowed" },
        { status: 400 },
      );
    }

    const { urls: imageUrls, errors: imageErrors } = await processImages(
      imageFiles,
      "products",
    );

    if (imageErrors.length > 0) {
      return NextResponse.json(
        { error: "Image validation failed", details: imageErrors },
        { status: 400 },
      );
    }

    // Generate unique slug
    let slug = slugify(name);
    const existingSlug = await prisma.product.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }

    // Create Stripe product and price
    const stripeProduct = await stripe.products.create({
      name,
      description,
      images: imageUrls.map(
        (url) => `${process.env.NEXT_PUBLIC_BASE_URL}${url}`,
      ),
    });

    const stripePrice = await stripe.prices.create({
      product: stripeProduct.id,
      unit_amount: price,
      currency: "usd",
    });

    // Create product in database
    const product = await prisma.product.create({
      data: {
        name,
        slug,
        description,
        price,
        categoryId,
        featured,
        stripeProductId: stripeProduct.id,
        stripePriceId: stripePrice.id,
        images: {
          create: imageUrls.map((url, index) => ({
            url,
            order: index,
          })),
        },
      },
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Failed to create product:", error);
    return NextResponse.json(
      { error: "Failed to create product" },
      { status: 500 },
    );
  }
}
