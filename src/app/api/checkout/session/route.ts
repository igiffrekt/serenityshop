export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("id");

  if (!sessionId || typeof sessionId !== "string") {
    return NextResponse.json({ error: "Missing session ID" }, { status: 400 });
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== "paid") {
      return NextResponse.json({ status: "pending" });
    }

    // Mask the email for display: j***@example.com
    let maskedEmail: string | null = null;
    const email = session.customer_details?.email;
    if (email) {
      const [local, domain] = email.split("@");
      maskedEmail =
        local.length > 1
          ? `${local[0]}${"*".repeat(local.length - 1)}@${domain}`
          : `${local}@${domain}`;
    }

    return NextResponse.json({
      status: "paid",
      maskedEmail,
    });
  } catch {
    return NextResponse.json({ error: "Invalid session" }, { status: 400 });
  }
}
