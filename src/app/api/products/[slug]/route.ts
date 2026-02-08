export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAuth } from "@/lib/admin-auth";
import { updateProductSchema } from "@/lib/validation";

// GET /api/products/[slug] - Public: fetch product by slug
export async function GET(
  _request: Request,
  { params }: { params: { slug: string } },
) {
  const product = await prisma.product.findUnique({
    where: { slug: params.slug, active: true },
    include: {
      images: { orderBy: { order: "asc" } },
      category: true,
    },
  });

  if (!product) {
    return NextResponse.json(
      { error: "Product not found" },
      { status: 404 },
    );
  }

  return NextResponse.json(product);
}

// PUT /api/products/[slug] - Admin: update product by slug
export async function PUT(
  request: Request,
  { params }: { params: { slug: string } },
) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.product.findUnique({
      where: { slug: params.slug },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 },
      );
    }

    if (parsed.data.categoryId) {
      const categoryExists = await prisma.category.findUnique({
        where: { id: parsed.data.categoryId },
      });
      if (!categoryExists) {
        return NextResponse.json(
          { error: "Category not found" },
          { status: 400 },
        );
      }
    }

    const product = await prisma.product.update({
      where: { slug: params.slug },
      data: parsed.data,
      include: {
        images: { orderBy: { order: "asc" } },
        category: true,
      },
    });

    return NextResponse.json(product);
  } catch {
    return NextResponse.json(
      { error: "Failed to update product" },
      { status: 500 },
    );
  }
}

// DELETE /api/products/[slug] - Admin: delete product by slug
export async function DELETE(
  request: Request,
  { params }: { params: { slug: string } },
) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const existing = await prisma.product.findUnique({
      where: { slug: params.slug },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Product not found" },
        { status: 404 },
      );
    }

    await prisma.product.delete({ where: { slug: params.slug } });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete product" },
      { status: 500 },
    );
  }
}
