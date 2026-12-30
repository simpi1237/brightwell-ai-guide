import { createFileRoute, Link } from "@tanstack/react-router";
import { format, formatDistanceToNow, parseISO } from "date-fns";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  FileText,
  FileUp,
  MessageCircleHeart,
  Pill,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { EmptyState, Loaded, Panel, UrgencyBadge } from "@/components/health-ui";
import { SeverityChart } from "@/components/severity-chart";
import { Button } from "@/components/ui/button";
import { useHealth } from "@/hooks/use-health";
import { pageMeta } from "@/lib/page-meta";
import { splitAppointments } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import { useServices } from "@/services/context";
import type {
  Appointment,
  Assessment,
  MedicalRecord,
  Prescription,
  Profile,
} from "@/services/types";

export const Route = createFileRoute("/$space/dashboard")({
  head: () => pageMeta("Dashboard", "Your health overview.", { index: false }),
  component: Dashboard,
});

const linkClass =
  "inline-flex items-center gap-1 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};

const isActive = (p: Prescription) => !p.endDate || p.endDate >= format(new Date(), "yyyy-MM-dd");

function profileCompleteness(profile: Profile | null) {
  if (!profile) return 0;
  const parts = [
    profile.fullName,
    profile.dateOfBirth,
    profile.gender,
    profile.bloodGroup,
    profile.emergencyPhone,
  ];
  return Math.round((parts.filter(Boolean).length / parts.length) * 100);
}

function Dashboard() {
  const { space } = useServices();
  const profile = useHealth("profile");
  const appointments = useHealth("appointments");
  const assessments = useHealth("assessments");
  const prescriptions = useHealth("prescriptions");
  const records = useHealth("records");

  const firstName = profile.data?.fullName.split(" ")[0];
  const next = appointments.data && splitAppointments(appointments.data).upcoming[0];

  return (
    <div className="space-y-6">
      <section className="wash rounded-3xl p-6 sm:p-9">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
          <div>
            <h1 className="min-h-10 text-3xl font-bold sm:text-5xl">
              {profile.isPending ? "Welcome" : `${greeting()}${firstName ? `, ${firstName}` : ""}`}
            </h1>
            <p className="mt-3 text-secondary-foreground">How are you feeling today?</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button asChild>
                <Link to="/$space/symptoms" params={{ space }}>
                  <Stethoscope /> Check symptoms
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/$space/assistant" params={{ space }}>
                  <MessageCircleHeart /> Ask a question
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/$space/appointments" params={{ space }} search={{ book: true }}>
                  <CalendarPlus /> Book a visit
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/$space/records" params={{ space }} search={{ upload: true }}>
                  <FileUp /> Add a report
                </Link>
              </Button>
            </div>
          </div>
          <Link
            to="/$space/appointments"
            params={{ space }}
            className="block rounded-2xl bg-card p-5 shadow-card transition-transform duration-300 hover:-translate-y-0.5"
          >
            <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CalendarCheck className="size-4" aria-hidden="true" /> Next visit
            </p>
            {next ? (
              <>
                <p className="mt-2 font-display text-xl font-semibold">{next.specialty}</p>
                <p className="mt-0.5 text-sm">
                  {format(parseISO(next.startsAt), "EEEE d MMMM, h:mm a")}
                </p>
              </>
            ) : (
              <p className="mt-2 font-display text-xl font-semibold">
                {appointments.isPending ? "Loading…" : "Nothing planned"}
              </p>
            )}
          </Link>
        </div>
      </section>

      {profile.isSuccess && !profile.data && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/30 bg-accent p-5">
          <div>
            <h2 className="text-lg font-semibold">Finish your patient profile</h2>
            <p className="text-sm text-accent-foreground">
              Allergies and conditions make guidance fit you better.
            </p>
          </div>
          <Button asChild>
            <Link to="/welcome">Set up profile</Link>
          </Button>
        </section>
      )}

      <section
        aria-label="Health overview"
        className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
      >
        <Stat
          icon={CalendarCheck}
          tone="bg-sky text-sky-ink"
          label="Upcoming visits"
          value={appointments.data && splitAppointments(appointments.data).upcoming.length}
        />
        <Stat
          icon={Pill}
          tone="bg-lilac text-lilac-ink"
          label="Active prescriptions"
          value={prescriptions.data?.filter(isActive).length}
        />
        <Stat
          icon={FileText}
          tone="bg-aqua text-aqua-ink"
          label="Reports saved"
          value={records.data?.length}
        />
        <Stat
          icon={UserRound}
          tone="bg-sky text-sky-ink"
          label="Profile complete"
          value={profile.data === undefined ? undefined : `${profileCompleteness(profile.data)}%`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="How strong your symptoms were">
          <Loaded query={assessments} rows={3}>
            {(data) => <SeverityChart assessments={data} />}
          </Loaded>
        </Panel>
        <Panel
          title="Recent assessments"
          action={
            <Link to="/$space/symptoms" params={{ space }} className={linkClass}>
              All <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        >
          <Loaded query={assessments}>
            {(data) =>
              data.length === 0 ? (
                <EmptyState icon={Stethoscope} title="No assessments yet">
                  Check a symptom and the result appears here.
                </EmptyState>
              ) : (
                <ul className="divide-y">
                  {data.slice(0, 4).map((a) => (
                    <li key={a.id}>
                      <Link
                        to="/$space/symptoms"
                        params={{ space }}
                        search={{ assessment: a.id }}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-muted"
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{assessmentTitle(a)}</span>
                          <span className="text-sm text-muted-foreground">
                            {format(parseISO(a.createdAt), "d MMM")}
                          </span>
                        </span>
                        <UrgencyBadge urgency={a.urgency} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )
            }
          </Loaded>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Prescriptions and reports"
          action={
            <Link to="/$space/records" params={{ space }} className={linkClass}>
              Records <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        >
          <div className="space-y-5">
            <Loaded query={prescriptions} rows={2}>
              {(data) => {
                const active = data.filter(isActive).slice(0, 2);
                return active.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No active prescriptions.</p>
                ) : (
                  <ul className="space-y-3">
                    {active.map((p) => (
                      <Row
                        key={p.id}
                        icon={Pill}
                        tone="bg-lilac text-lilac-ink"
                        title={`${p.medication}, ${p.dosage}`}
                      >
                        {p.frequency}
                      </Row>
                    ))}
                  </ul>
                );
              }}
            </Loaded>
            <div className="border-t pt-5">
              <Loaded query={records} rows={2}>
                {(data) =>
                  data.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No reports saved yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {data.slice(0, 3).map((r) => (
                        <Row
                          key={r.id}
                          icon={FileText}
                          tone="bg-aqua text-aqua-ink"
                          title={r.title}
                        >
                          {format(parseISO(r.recordDate), "d MMM yyyy")}
                        </Row>
                      ))}
                    </ul>
                  )
                }
              </Loaded>
            </div>
          </div>
        </Panel>
        <Panel title="Health activity">
          <Timeline
            loading={
              appointments.isPending ||
              assessments.isPending ||
              records.isPending ||
              prescriptions.isPending
            }
            items={timelineOf(
              appointments.data ?? [],
              assessments.data ?? [],
              records.data ?? [],
              prescriptions.data ?? [],
            )}
          />
        </Panel>
      </div>
    </div>
  );
}

const assessmentTitle = (a: Assessment) =>
  a.input.symptoms.join(", ") || a.input.description || "Symptom check";

function Stat({
  icon: Icon,
  tone,
  label,
  value,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  value: number | string | undefined;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-card sm:p-5">
      <Icon className={cn("size-9 rounded-xl p-2", tone)} aria-hidden="true" />
      <p className="mt-4 font-display text-3xl font-bold tabular-nums">{value ?? "–"}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function Row({
  icon: Icon,
  tone,
  title,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3">
      <Icon className={cn("size-9 shrink-0 rounded-xl p-2", tone)} aria-hidden="true" />
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}

interface TimelineItem {
  id: string;
  at: string;
  text: string;
  icon: LucideIcon;
}

function timelineOf(
  appointments: Appointment[],
  assessments: Assessment[],
  records: MedicalRecord[],
  prescriptions: Prescription[],
): TimelineItem[] {
  return [
    ...appointments.map((a) => ({
      id: a.id,
      at: a.createdAt,
      text: `Planned a ${a.specialty.toLowerCase()} visit`,
      icon: CalendarCheck,
    })),
    ...assessments.map((a) => ({
      id: a.id,
      at: a.createdAt,
      text: `Checked symptoms: ${assessmentTitle(a)}`,
      icon: Stethoscope,
    })),
    ...records.map((r) => ({
      id: r.id,
      at: r.createdAt,
      text: `Saved ${r.title}`,
      icon: FileText,
    })),
    ...prescriptions.map((p) => ({
      id: p.id,
      at: p.createdAt,
      text: `Added ${p.medication}`,
      icon: Pill,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);
}

function Timeline({ items, loading }: { items: TimelineItem[]; loading: boolean }) {
  if (loading && items.length === 0)
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (items.length === 0)
    return (
      <EmptyState icon={Activity} title="Nothing here yet">
        Visits, checks and reports show up here as you add them.
      </EmptyState>
    );
  return (
    <ol className="relative space-y-5 before:absolute before:inset-y-3 before:left-4 before:w-px before:bg-border">
      {items.map((item) => (
        <li key={item.id} className="relative flex gap-4">
          <item.icon
            className="size-8 shrink-0 rounded-full border bg-card p-1.5 text-primary"
            aria-hidden="true"
          />
          <div className="min-w-0 pt-1">
            <p className="line-clamp-2 text-sm font-medium">{item.text}</p>
            <p className="text-sm text-muted-foreground">
              {formatDistanceToNow(parseISO(item.at), { addSuffix: true })}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
