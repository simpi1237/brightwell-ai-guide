import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  FlaskConical,
  HeartHandshake,
  ListChecks,
  MessageCircleHeart,
  Plus,
  ScanSearch,
  Stethoscope,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

import { PulseLine } from "@/components/brand";
import {
  Disclaimer,
  EmergencyBanner,
  EmptyState,
  Field,
  invalid,
  Loaded,
  PageHeader,
  Panel,
  UrgencyBadge,
} from "@/components/health-ui";
import { OptionSelect } from "@/components/option-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { useHealth, useHealthAction } from "@/hooks/use-health";
import { AGE_GROUPS, DURATIONS, symptomInputSchema, type SymptomInput } from "@/lib/assessment";
import { detectEmergency } from "@/lib/emergency";
import { fieldErrors } from "@/lib/form-errors";
import { pageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";
import { useServices } from "@/services/context";
import type { Assessment } from "@/services/types";

export const Route = createFileRoute("/$space/symptoms")({
  validateSearch: z.object({ assessment: z.string().optional() }),
  head: () => pageMeta("Symptom checker", "Understand your symptoms.", { index: false }),
  component: Symptoms,
});

const SUGGESTIONS = [
  "Headache",
  "Fever",
  "Cough",
  "Sore throat",
  "Fatigue",
  "Nausea",
  "Dizziness",
  "Stomach pain",
  "Back pain",
  "Rash",
  "Runny nose",
  "Joint pain",
  "Chest pain",
  "Shortness of breath",
];

function Symptoms() {
  const { assessment: assessmentId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const assessments = useHealth("assessments");
  const analyze = useHealthAction((s, input: SymptomInput) => s.symptoms.analyze(input), {
    refresh: ["assessments"],
  });

  if (analyze.isPending) return <Analyzing />;

  if (assessmentId)
    return (
      <Loaded query={assessments}>
        {(data) => {
          const found = data.find((a) => a.id === assessmentId);
          return found ? (
            <Result assessment={found} />
          ) : (
            <EmptyState
              icon={ScanSearch}
              title="We can’t find this assessment"
              action={
                <Button asChild>
                  <Link from={Route.fullPath} search={{}}>
                    Start a new check
                  </Link>
                </Button>
              }
            >
              It may have been removed.
            </EmptyState>
          );
        }}
      </Loaded>
    );

  return (
    <>
      <PageHeader
        title="Symptom checker"
        description="Tell us how you feel. You’ll see possible causes, how urgent it seems and what to do next."
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <SymptomForm
          initial={analyze.variables}
          onSubmit={(input) =>
            analyze.mutate(input, {
              onSuccess: (a) => void navigate({ to: ".", search: { assessment: a.id } }),
            })
          }
        />
        <Panel title="Past checks">
          <Loaded query={assessments}>
            {(data) =>
              data.length === 0 ? (
                <p className="text-sm text-muted-foreground">Your results will be saved here.</p>
              ) : (
                <ul className="-mx-2 max-h-[32rem] overflow-y-auto">
                  {data.map((a) => (
                    <li key={a.id}>
                      <Link
                        from={Route.fullPath}
                        search={{ assessment: a.id }}
                        className="block rounded-xl px-2 py-3 transition-colors hover:bg-muted"
                      >
                        <span className="block truncate font-medium">{titleOf(a)}</span>
                        <span className="mt-1.5 flex items-center justify-between gap-2 text-sm text-muted-foreground">
                          {format(parseISO(a.createdAt), "d MMM yyyy")}
                          <UrgencyBadge urgency={a.urgency} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )
            }
          </Loaded>
        </Panel>
      </div>
    </>
  );
}

const titleOf = (a: Assessment) => a.input.symptoms.join(", ") || a.input.description;

function SymptomForm({
  initial,
  onSubmit,
}: {
  initial: SymptomInput | undefined;
  onSubmit: (input: SymptomInput) => void;
}) {
  const [form, setForm] = useState<SymptomInput>(
    initial ?? {
      symptoms: [],
      description: "",
      duration: "",
      severity: 3,
      ageGroup: "",
      details: "",
    },
  );
  const [custom, setCustom] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof SymptomInput>(key: K, value: SymptomInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const emergency = detectEmergency(...form.symptoms, form.description, form.details);
  const chips = [...SUGGESTIONS, ...form.symptoms.filter((s) => !SUGGESTIONS.includes(s))];

  const toggle = (symptom: string) =>
    set(
      "symptoms",
      form.symptoms.includes(symptom)
        ? form.symptoms.filter((s) => s !== symptom)
        : [...form.symptoms, symptom],
    );

  function addCustom() {
    const symptom = custom.trim();
    if (symptom && !form.symptoms.some((s) => s.toLowerCase() === symptom.toLowerCase()))
      set("symptoms", [...form.symptoms, symptom]);
    setCustom("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = symptomInputSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    onSubmit(parsed.data);
  }

  return (
    <form onSubmit={submit} noValidate className="min-w-0 space-y-6">
      <EmergencyBanner kind={emergency} />
      <Panel title="What are you feeling?">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Common symptoms">
          {chips.map((symptom) => {
            const selected = form.symptoms.includes(symptom);
            return (
              <button
                key={symptom}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(symptom)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-medium transition-all focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden active:scale-95",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:border-primary/50 hover:bg-accent",
                )}
              >
                {selected && <Check className="size-3.5" aria-hidden="true" />}
                {symptom}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex gap-2">
          <Input
            aria-label="Add another symptom"
            placeholder="Add another symptom"
            maxLength={60}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              addCustom();
            }}
          />
          <Button type="button" variant="outline" className="h-11" onClick={addCustom}>
            <Plus /> Add
          </Button>
        </div>
        <Field
          id="description"
          label="Describe it in your own words"
          error={errors["description"] ?? errors["symptoms"]}
          className="mt-6"
        >
          <Textarea
            id="description"
            rows={3}
            placeholder="A dull ache behind both eyes since Monday, worse in the evening"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            {...invalid("description", errors["description"] ?? errors["symptoms"])}
          />
        </Field>
      </Panel>

      <Panel title="A few details">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field id="duration" label="How long?" error={errors["duration"]}>
            <OptionSelect
              id="duration"
              value={form.duration}
              onChange={(v) => set("duration", v)}
              options={DURATIONS}
              error={errors["duration"]}
            />
          </Field>
          <Field id="ageGroup" label="Age group" error={errors["ageGroup"]}>
            <OptionSelect
              id="ageGroup"
              value={form.ageGroup}
              onChange={(v) => set("ageGroup", v)}
              options={AGE_GROUPS}
              error={errors["ageGroup"]}
            />
          </Field>
          <div className="sm:col-span-2">
            <div className="flex items-baseline justify-between">
              <span id="severity-label" className="text-sm font-medium">
                How bad is it?
              </span>
              <span className="font-display text-2xl font-bold text-primary tabular-nums">
                {form.severity}
                <span className="text-sm font-medium text-muted-foreground"> of 10</span>
              </span>
            </div>
            <Slider
              aria-labelledby="severity-label"
              className="mt-4"
              min={1}
              max={10}
              step={1}
              value={[form.severity]}
              onValueChange={([value]) => value !== undefined && set("severity", value)}
            />
            <div className="mt-2 flex justify-between text-sm text-muted-foreground">
              <span>Barely there</span>
              <span>Worst I’ve felt</span>
            </div>
          </div>
          <Field
            id="details"
            label="Anything else? (optional)"
            error={errors["details"]}
            className="sm:col-span-2"
          >
            <Textarea
              id="details"
              rows={2}
              placeholder="Recent travel, new medicine, what makes it better or worse"
              value={form.details}
              onChange={(e) => set("details", e.target.value)}
              {...invalid("details", errors["details"])}
            />
          </Field>
        </div>
      </Panel>
      <div className="space-y-4">
        <Button type="submit" size="lg" className="w-full sm:w-auto">
          <ScanSearch /> Analyze Symptoms
        </Button>
        <Disclaimer />
      </div>
    </form>
  );
}

function Analyzing() {
  const { space } = useServices();
  return (
    <div
      role="status"
      className="wash flex min-h-[28rem] flex-col items-center justify-center rounded-3xl p-8 text-center"
    >
      <PulseLine active className="h-24 max-w-xl" />
      <p className="mt-6 font-display text-3xl font-bold">Looking at your symptoms</p>
      <p className="mt-2 max-w-md text-secondary-foreground">
        {space === "demo"
          ? "Opening a prewritten sample result."
          : "This usually takes under a minute. Your result is saved when it’s ready."}
      </p>
    </div>
  );
}

function Result({ assessment }: { assessment: Assessment }) {
  const { space } = useServices();
  const { result, input } = assessment;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [assessment.id]);
  const emergencyKind = result.emergency
    ? (detectEmergency(...input.symptoms, input.description, input.details) ?? "medical")
    : null;

  return (
    <div className="rise-in space-y-6">
      <Button variant="ghost" className="-ml-3" asChild>
        <Link from={Route.fullPath} search={{}}>
          <ArrowLeft /> New check
        </Link>
      </Button>

      {assessment.source === "sample" && (
        <div className="flex gap-3 rounded-2xl bg-lilac p-4 text-sm text-lilac-ink">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            <strong>Prewritten sample, not AI.</strong> The demo shows the same example whatever you
            enter.{" "}
            <Link to="/signup" className="font-semibold underline underline-offset-4">
              Create an account
            </Link>{" "}
            for a real analysis.
          </p>
        </div>
      )}

      <EmergencyBanner kind={emergencyKind} />

      <section className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <UrgencyBadge urgency={result.urgency} />
          <span className="text-sm text-muted-foreground">
            {format(parseISO(assessment.createdAt), "d MMMM yyyy, h:mm a")}
          </span>
        </div>
        <h1 ref={heading} tabIndex={-1} className="mt-4 text-3xl font-bold outline-hidden">
          {titleOf(assessment)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {input.duration}, severity {input.severity} of 10, {input.ageGroup.toLowerCase()}
        </p>
        <p className="mt-5 max-w-3xl text-lg">{result.summary}</p>
        <p className="mt-2 max-w-3xl text-muted-foreground">{result.urgencyReason}</p>
      </section>

      {result.possibleCauses.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-semibold">Possible causes</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {result.possibleCauses.map((cause) => (
              <article
                key={cause.name}
                className="flex flex-col rounded-2xl border bg-card p-5 shadow-card transition-transform duration-300 hover:-translate-y-0.5"
              >
                <Likelihood value={cause.likelihood} />
                <h3 className="mt-3 text-lg font-semibold">{cause.name}</h3>
                <p className="mt-1.5 text-sm text-secondary-foreground">{cause.description}</p>
                <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">Why it fits: </span>
                  {cause.whyItFits}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <GuidanceList
          icon={ListChecks}
          title="Next steps"
          items={result.nextSteps}
          tone="bg-aqua"
        />
        <GuidanceList
          icon={HeartHandshake}
          title="Looking after yourself"
          items={result.selfCare}
          tone="bg-sky"
        />
        <GuidanceList
          icon={TriangleAlert}
          title="Get care sooner if"
          items={result.seekCareIf}
          tone="bg-high"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to="/$space/appointments" params={{ space }} search={{ book: true }}>
            <CalendarPlus /> Plan a visit
          </Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to="/$space/assistant" params={{ space }}>
            <MessageCircleHeart /> Ask the assistant
          </Link>
        </Button>
      </div>
      <Disclaimer />
    </div>
  );
}

const LEVELS = { "less likely": 1, possible: 2, "more likely": 3 } as const;

function Likelihood({ value }: { value: keyof typeof LEVELS }) {
  return (
    <p className="flex items-center gap-2 text-sm font-medium text-primary">
      <span className="flex gap-1" aria-hidden="true">
        {[1, 2, 3].map((level) => (
          <span
            key={level}
            className={cn(
              "h-1.5 w-5 rounded-full bg-primary",
              level > LEVELS[value] && "opacity-20",
            )}
          />
        ))}
      </span>
      {value.charAt(0).toUpperCase() + value.slice(1)}
    </p>
  );
}

function GuidanceList({
  icon: Icon,
  title,
  items,
  tone,
}: {
  icon: LucideIcon;
  title: string;
  items: string[];
  tone: string;
}) {
  if (items.length === 0) return null;
  return (
    <section className={cn("rounded-2xl p-5 sm:p-6", tone)}>
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className="size-5" aria-hidden="true" /> {title}
      </h2>
      <ul className="mt-4 space-y-3 text-sm">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-current" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
