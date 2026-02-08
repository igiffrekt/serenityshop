"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/components/cart/CartProvider";

interface SessionInfo {
  status: "paid" | "pending";
  maskedEmail?: string | null;
}

function CheckoutSuccessContent() {
  const { clearCart } = useCart();
  const searchParams = useSearchParams();
  const [verifying, setVerifying] = useState(true);
  const [session, setSession] = useState<SessionInfo | null>(null);

  useEffect(() => {
    const sessionId = searchParams.get("session_id");
    if (!sessionId) {
      setVerifying(false);
      return;
    }

    async function verifySession() {
      try {
        const res = await fetch(
          `/api/checkout/session?id=${encodeURIComponent(sessionId!)}`,
        );
        if (res.ok) {
          const data: SessionInfo = await res.json();
          setSession(data);
          if (data.status === "paid") {
            clearCart();
          }
        }
      } catch {
        // Verification failed - still show a generic success message
        // but don't clear the cart since we can't confirm payment
      } finally {
        setVerifying(false);
      }
    }

    verifySession();
  }, [searchParams, clearCart]);

  if (verifying) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <Loader2
          size={32}
          className="mx-auto text-sage animate-spin motion-reduce:animate-none"
        />
        <p className="mt-4 text-text-secondary">Verifying your payment...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint/40">
        <CheckCircle size={32} className="text-sage" />
      </div>
      <h1 className="mt-6 text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
        Thank you for your order!
      </h1>
      {session?.status === "paid" ? (
        <p className="mt-4 text-text-secondary leading-relaxed">
          Your payment was successful.
          {session.maskedEmail && (
            <>
              {" "}
              A confirmation email will be sent to{" "}
              <span className="font-medium text-text-primary">
                {session.maskedEmail}
              </span>
              .
            </>
          )}
        </p>
      ) : (
        <p className="mt-4 text-text-secondary leading-relaxed">
          We are processing your order. You will receive a confirmation email
          shortly.
        </p>
      )}
      <div className="mt-8">
        <Link href="/products">
          <Button size="lg">Continue Shopping</Button>
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
          <Loader2
            size={32}
            className="mx-auto text-sage animate-spin motion-reduce:animate-none"
          />
          <p className="mt-4 text-text-secondary">Loading...</p>
        </div>
      }
    >
      <CheckoutSuccessContent />
    </Suspense>
  );
}
