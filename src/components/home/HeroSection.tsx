import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/Button";

interface HeroSectionProps {
  featuredImage?: {
    url: string;
    alt: string;
  };
}

export function HeroSection({ featuredImage }: HeroSectionProps) {
  return (
    <section className="relative min-h-[85vh] lg:min-h-screen overflow-hidden">
      <div className="grid lg:grid-cols-2 min-h-[85vh] lg:min-h-screen">
        {/* Left: Brand story */}
        <div className="relative flex flex-col justify-center bg-cream px-6 py-20 sm:px-12 lg:px-16 xl:px-24">
          {/* Organic blob shapes */}
          <div
            className="absolute -top-24 -right-24 h-96 w-96 bg-mint/20 animate-blob blur-3xl motion-reduce:animate-none"
            aria-hidden="true"
          />
          <div
            className="absolute bottom-12 left-8 h-72 w-72 bg-gold/15 animate-blob blur-2xl motion-reduce:animate-none"
            style={{ animationDelay: "2s" }}
            aria-hidden="true"
          />

          <div className="relative">
            {/* Overline label */}
            <p className="text-overline font-medium uppercase text-text-muted">
              Handcrafted with intention
            </p>

            <h1 className="mt-6 text-display font-medium text-text-primary leading-[1.08]">
              Keepsakes that
              <span className="block mt-2 text-sage">capture spirit</span>
            </h1>

            {/* Decorative gold rule */}
            <div
              className="mt-8 h-px w-16 bg-gold animate-scale-line origin-left motion-reduce:animate-none"
              aria-hidden="true"
            />

            <p className="mt-8 max-w-md text-body-lg text-text-secondary leading-relaxed">
              Transform your favorite pet photos into beautifully crafted
              statues, keychains, and lamps. Each piece is made with care to
              honor your companion.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link href="/products">
                <Button size="lg">Shop Collection</Button>
              </Link>
              <Link href="/custom-order">
                <Button variant="outline" size="lg">
                  Custom Order
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Full-bleed product image (desktop) */}
        <div className="relative hidden lg:block bg-gradient-to-br from-mint/20 to-sage/10">
          {/* Decorative blob behind image area */}
          <div
            className="absolute top-1/3 left-1/4 h-80 w-80 bg-sage/15 animate-blob blur-3xl motion-reduce:animate-none"
            style={{ animationDelay: "4s" }}
            aria-hidden="true"
          />

          <div className="relative flex h-full items-center justify-center p-16">
            {featuredImage ? (
              <div className="relative">
                {/* Gradient glow behind image */}
                <div
                  className="absolute -inset-8 bg-gradient-to-br from-mint/40 to-sage/20 blur-2xl"
                  aria-hidden="true"
                />
                <div className="relative">
                  <Image
                    src={featuredImage.url}
                    alt={featuredImage.alt}
                    width={500}
                    height={600}
                    className="rounded-3xl shadow-2xl shadow-sage/20 animate-float motion-reduce:animate-none object-cover"
                    priority
                  />
                  {/* Glassmorphic price badge */}
                  <div className="absolute -bottom-4 -left-4 rounded-2xl bg-white/80 backdrop-blur-md border border-gold/20 shadow-xl shadow-gold/10 px-5 py-3">
                    <p className="text-xs font-medium text-text-muted">Starting at</p>
                    <p className="text-lg font-semibold text-text-primary">$89</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-mint/30">
                  <svg
                    className="h-16 w-16 text-sage"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
                    />
                  </svg>
                </div>
                <p className="mt-6 text-lg font-medium tracking-wider text-text-primary">
                  Your pet, forever in art
                </p>
                <p className="mt-2 text-sm text-text-muted">
                  Add product photos to bring this to life
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile: decorative band below text */}
      <div className="relative h-48 bg-gradient-to-br from-mint/20 to-sage/10 lg:hidden">
        <div
          className="absolute inset-0 bg-mint/10 animate-blob blur-2xl motion-reduce:animate-none"
          aria-hidden="true"
        />
        <div className="relative flex h-full items-center justify-center">
          {featuredImage ? (
            <Image
              src={featuredImage.url}
              alt={featuredImage.alt}
              width={160}
              height={200}
              className="rounded-2xl shadow-lg shadow-sage/20 object-cover"
            />
          ) : (
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-mint/30">
              <svg
                className="h-10 w-10 text-sage"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z"
                />
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
