import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return <img src="/favicon.svg" alt="" className={cn("size-9 shrink-0", className)} />;
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
        Healthcare AI<span className="text-primary">+</span>
      </span>
    </span>
  );
}

/** The product's signature line: a resting heartbeat, with an optional travelling trace. */
export function PulseLine({ className, active = false }: { className?: string; active?: boolean }) {
  const d =
    "M0 40H180l14-18 14 18h40l12 8 18-44 20 72 16-36h60l16-14 18 14H640l14-18 14 18h40l12 8 18-44 20 72 16-36h226";
  return (
    <svg
      viewBox="0 0 1000 80"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={cn("h-14 w-full", className)}
    >
      <path d={d} className="stroke-chart-1/25" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      {active && (
        <path
          d={d}
          pathLength={1000}
          className="pulse-trace stroke-chart-1"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
