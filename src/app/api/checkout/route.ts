export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { checkoutSchema } from "@/lib/validation";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    // Rate limit: 10 requests per hour per IP
    const ip = getClientIp(request);
    const { allowed, retryAfterSeconds } = rateLimit(
      `checkout:${ip}`,
      10,
      60 * 60 * 1000,
    );
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    if (!baseUrl) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 },
      );
    }

    // Look up products by ID and validate they are active with Stripe prices
    const productIds = parsed.data.items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        active: true,
      },
      select: { id: true, stripePriceId: true, name: true, price: true },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    const missingProducts = productIds.filter((id) => !productMap.has(id));

    if (missingProducts.length > 0) {
      return NextResponse.json(
        { error: "One or more items are no longer available" },
        { status: 400 },
      );
    }

    // Verify all products have Stripe prices
    const missingPrices = products.filter((p) => !p.stripePriceId);
    if (missingPrices.length > 0) {
      return NextResponse.json(
        { error: "One or more items are not yet available for purchase" },
        { status: 400 },
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: parsed.data.items.map((item) => ({
        price: productMap.get(item.productId)!.stripePriceId!,
        quantity: item.quantity,
      })),
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout/cancel`,
      expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 minutes
    });

    // Create a pending Order record for webhook idempotency
    const total = parsed.data.items.reduce((sum, item) => {
      const product = productMap.get(item.productId)!;
      return sum + product.price * item.quantity;
    }, 0);

    await prisma.order.create({
      data: {
        stripeCheckoutSessionId: session.id,
        email: "", // Will be populated by webhook
        total,
        items: {
          create: parsed.data.items.map((item) => {
            const product = productMap.get(item.productId)!;
            return {
              productId: item.productId,
              name: product.name,
              price: product.price,
              quantity: item.quantity,
            };
          }),
        },
      },
    });

    return NextResponse.json({ sessionUrl: session.url });
  } catch (error) {
    console.error("Failed to create checkout session:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 },
    );
  }
}
