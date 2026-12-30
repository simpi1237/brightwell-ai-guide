import { AlertCircle, Phone, RefreshCw, ShieldAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { errorText } from "@/hooks/use-health";
import type { Urgency } from "@/lib/assessment";
import type { EmergencyKind } from "@/lib/emergency";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border bg-card p-5 shadow-card sm:p-6", className)}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const URGENCY: Record<Urgency, { label: string; className: string; bars: number }> = {
  low: { label: "Low", className: "bg-low text-low-ink", bars: 1 },
  moderate: { label: "Moderate", className: "bg-moderate text-moderate-ink", bars: 2 },
  high: { label: "High", className: "bg-high text-high-ink", bars: 3 },
};

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const { label, className, bars } = URGENCY[urgency];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        className,
      )}
    >
      <span className="flex items-end gap-0.5" aria-hidden="true">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn("w-1 rounded-full bg-current", bar > bars && "opacity-25")}
            style={{ height: 3 + bar * 3 }}
          />
        ))}
      </span>
      {label} urgency
    </span>
  );
}

export function EmergencyBanner({ kind }: { kind: EmergencyKind }) {
  if (!kind) return null;
  return (
    <div
      role="alert"
      className="rise-in rounded-2xl border-2 border-high-ink/40 bg-high p-5 text-high-ink"
    >
      <p className="flex items-center gap-2 font-display text-lg font-bold">
        <ShieldAlert className="size-5 shrink-0" aria-hidden="true" />
        {kind === "crisis" ? "You deserve help right now" : "This could be an emergency"}
      </p>
      <p className="mt-1.5 text-sm">
        {kind === "crisis"
          ? "If you might harm yourself, contact emergency services or a crisis line now, or stay with someone you trust. In the US, call or text 988."
          : "Get medical care immediately. Call your local emergency number and don't wait for a result here."}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
        <Phone className="size-4" aria-hidden="true" />
        <span>US 911</span>
        <span>UK 999</span>
        <span>EU and India 112</span>
      </p>
    </div>
  );
}

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("flex gap-2 text-sm text-muted-foreground", className)}>
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>
        General health information only. It is not a medical diagnosis and can't replace a doctor.
        In an emergency, call your local emergency number.
      </span>
    </p>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: LucideIcon;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-muted px-6 py-10 text-center">
      <Icon className="size-7 text-primary" strokeWidth={1.6} aria-hidden="true" />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface QueryLike<T> {
  data: T | undefined;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
}

/** One place for loading and error states, so every list behaves the same. */
export function Loaded<T>({
  query,
  rows = 3,
  children,
}: {
  query: QueryLike<T>;
  rows?: number;
  children: (data: T) => ReactNode;
}) {
  if (query.data !== undefined) return children(query.data);
  if (query.isError)
    return (
      <div role="alert" className="rounded-xl bg-high p-5 text-sm text-high-ink">
        <p className="font-semibold">{errorText(query.error)}</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => void query.refetch()}>
          <RefreshCw /> Try again
        </Button>
      </div>
    );
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 rounded-xl" />
      ))}
    </div>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** Props that tie an input to its Field's error message. */
export const invalid = (id: string, error: string | undefined) =>
  error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
