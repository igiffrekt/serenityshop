export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminAuth } from "@/lib/admin-auth";
import { updateCustomOrderStatusSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  const authError = requireAdminAuth(request);
  if (authError) return authError;

  try {
    const body = await request.json();
    const parsed = updateCustomOrderStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const existing = await prisma.customOrder.findUnique({
      where: { id: params.id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Custom order not found" },
        { status: 404 },
      );
    }

    const order = await prisma.customOrder.update({
      where: { id: params.id },
      data: { status: parsed.data.status },
      include: { images: true },
    });

    return NextResponse.json(order);
  } catch {
    return NextResponse.json(
      { error: "Failed to update custom order" },
      { status: 500 },
    );
  }
}
