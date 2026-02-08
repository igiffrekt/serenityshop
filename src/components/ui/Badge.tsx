import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
}

export function Badge({ children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-mint px-3 py-1 text-xs font-medium tracking-wider text-text-on-mint",
        className,
      )}
    >
      {children}
    </span>
  );
}
