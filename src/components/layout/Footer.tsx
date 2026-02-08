import Link from "next/link";
import { SITE_NAME, NAV_LINKS } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-gold/30 bg-cream">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {/* Brand */}
          <div>
            <p className="text-lg font-medium tracking-brand-wide text-text-primary uppercase">
              <span className="text-sage">Serenity</span> Shop
            </p>
            <p className="mt-2 text-sm text-text-muted">
              Handcrafted pet-themed keepsakes made with love.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="text-sm font-medium tracking-wider text-text-primary uppercase">
              Navigate
            </h3>
            <ul className="mt-3 space-y-2">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/cart"
                  className="text-sm text-text-secondary hover:text-text-primary transition-colors"
                >
                  Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-medium tracking-wider text-text-primary uppercase">
              Contact
            </h3>
            <p className="mt-3 text-sm text-text-muted">
              Questions about custom orders? Reach out and we will be happy to
              help.
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 border-t border-gold/30 pt-6">
          <p className="text-center text-xs text-text-muted">
            &copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
