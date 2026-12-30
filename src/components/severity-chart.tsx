import { format, parseISO } from "date-fns";
import { LineChart } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { EmptyState } from "@/components/health-ui";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { Assessment } from "@/services/types";

const config = { severity: { label: "Severity", color: "var(--chart-1)" } } satisfies ChartConfig;

export function SeverityChart({ assessments }: { assessments: Assessment[] }) {
  if (assessments.length < 2)
    return (
      <EmptyState icon={LineChart} title="Your trend starts with two checks">
        Each symptom check adds a point, from 1 (mild) to 10 (worst).
      </EmptyState>
    );

  const points = [...assessments]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-12)
    .map((a) => ({
      id: a.id,
      date: format(parseISO(a.createdAt), "d MMM"),
      severity: a.input.severity,
    }));

  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto h-60 w-full">
        <AreaChart data={points} margin={{ left: -24, right: 12, top: 8 }}>
          <defs>
            <linearGradient id="severity" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-severity)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--color-severity)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} strokeDasharray="3 6" />
          <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={10} minTickGap={16} />
          <YAxis domain={[0, 10]} ticks={[0, 5, 10]} tickLine={false} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Area
            dataKey="severity"
            type="monotone"
            stroke="var(--color-severity)"
            strokeWidth={2.5}
            fill="url(#severity)"
            dot={{ r: 4, fill: "var(--card)", strokeWidth: 2.5 }}
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ChartContainer>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        What you reported at each check, 1 is mild and 10 is the worst.
      </figcaption>
    </figure>
  );
}
