import Link from "next/link";
import { Camera, Package, Heart } from "lucide-react";
import { Button } from "@/components/ui/Button";

const steps = [
  {
    icon: Camera,
    title: "Upload your pet\u2019s photos",
    description:
      "Share a few clear photos of your pet from different angles. The more detail, the better the result.",
  },
  {
    icon: Package,
    title: "Choose your product",
    description:
      "Select from our handcrafted options: a detailed statue, a portable keychain, or a glowing lamp.",
  },
  {
    icon: Heart,
    title: "Receive your keepsake",
    description:
      "We carefully craft your one-of-a-kind piece and ship it to your door, ready to treasure.",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-white/50 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-medium tracking-brand text-text-primary sm:text-3xl">
          How Custom Orders Work
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-center text-text-secondary">
          Three simple steps to turn your pet into a handcrafted keepsake.
        </p>

        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.title} className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-mint/40">
                <step.icon size={28} className="text-sage" aria-hidden="true" />
              </div>
              <div className="mt-2 text-sm font-semibold text-sage" aria-hidden="true">
                Step {index + 1}
              </div>
              <h3 className="mt-2 text-lg font-medium tracking-wider text-text-primary">
                {step.title}
              </h3>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link href="/custom-order">
            <Button size="lg">Start Your Custom Order</Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
