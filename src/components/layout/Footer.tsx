import Link from "next/link";
import { SITE_NAME, NAV_LINKS } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="bg-surface-dark text-cream">
      {/* Gradient divider at top */}
      <div className="h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-5">
            <p className="text-xl font-medium tracking-brand-wide uppercase">
              <span className="text-mint">Serenity</span>
              <span className="ml-2 text-cream/60 text-base tracking-brand">
                Shop
              </span>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/70">
              Handcrafted pet-themed keepsakes made with love. Each piece is
              sculpted, carved, or molded to capture your companion&apos;s
              unique spirit.
            </p>
            {/* Decorative rule */}
            <div
              className="mt-6 h-px w-12 bg-mint/30"
              aria-hidden="true"
            />
            {/* Trust indicators */}
            <div className="mt-6 flex gap-8">
              <div>
                <p className="text-xl font-semibold text-cream">500+</p>
                <p className="text-xs text-cream/50">Happy Pets</p>
              </div>
              <div>
                <p className="text-xl font-semibold text-cream">100%</p>
                <p className="text-xs text-cream/50">Handmade</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-3">
            <h3 className="text-overline font-medium uppercase text-cream/50">
              Navigate
            </h3>
            <ul className="mt-4 space-y-3">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block text-sm text-cream/70 hover:text-mint hover:translate-x-1 transition-all duration-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/cart"
                  className="inline-block text-sm text-cream/70 hover:text-mint hover:translate-x-1 transition-all duration-300"
                >
                  Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-4">
            <h3 className="text-overline font-medium uppercase text-cream/50">
              Get in Touch
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-cream/70">
              Questions about custom orders or our process? We would love to
              hear from you.
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-16 pt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cream/20 to-transparent" aria-hidden="true" />
          <p className="text-xs text-cream/40">
            &copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
          <p className="text-xs text-cream/40">Handcrafted with care.</p>
        </div>
      </div>
    </footer>
  );
}
