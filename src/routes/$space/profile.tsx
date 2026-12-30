import { createFileRoute } from "@tanstack/react-router";
import { differenceInYears, format, parseISO } from "date-fns";
import { History, Pencil, Phone, Plus, Trash2, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState, Field, invalid, Loaded, PageHeader, Panel } from "@/components/health-ui";
import { OptionSelect } from "@/components/option-select";
import { ProfileForm } from "@/components/profile-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useHealth, useHealthAction } from "@/hooks/use-health";
import { fieldErrors } from "@/lib/form-errors";
import { pageMeta } from "@/lib/page-meta";
import type { HealthEvent, HealthEventCategory, Profile } from "@/services/types";

export const Route = createFileRoute("/$space/profile")({
  head: () => pageMeta("Health profile", "Your patient profile.", { index: false }),
  component: ProfilePage,
});

function ProfilePage() {
  const profile = useHealth("profile");
  const [editing, setEditing] = useState(false);
  const save = useHealthAction((s, value: Profile) => s.profile.save(value), {
    refresh: ["profile"],
    success: "Profile saved",
  });

  return (
    <>
      <PageHeader
        title="Health profile"
        description="The details a clinician asks for first. The AI uses your age, gender, allergies and conditions to tailor guidance."
        action={
          !editing &&
          profile.data && (
            <Button size="lg" onClick={() => setEditing(true)}>
              <Pencil /> Edit profile
            </Button>
          )
        }
      />
      <Loaded query={profile}>
        {(data) =>
          editing ? (
            <Panel title="Edit profile" className="max-w-2xl">
              <ProfileForm
                initial={data}
                submitLabel="Save changes"
                saving={save.isPending}
                onSave={(value) => save.mutate(value, { onSuccess: () => setEditing(false) })}
                secondary={
                  <Button type="button" size="lg" variant="ghost" onClick={() => setEditing(false)}>
                    Discard
                  </Button>
                }
              />
            </Panel>
          ) : data ? (
            <Summary profile={data} />
          ) : (
            <EmptyState
              icon={UserRound}
              title="No profile yet"
              action={<Button onClick={() => setEditing(true)}>Create profile</Button>}
            >
              Add your details once and they’re ready for every visit.
            </EmptyState>
          )
        }
      </Loaded>
      <HealthHistory />
    </>
  );
}

function Summary({ profile }: { profile: Profile }) {
  const age = profile.dateOfBirth
    ? `${differenceInYears(new Date(), parseISO(profile.dateOfBirth))} years`
    : "Not added";
  return (
    <div className="space-y-6">
      <section className="wash rounded-3xl p-6 sm:p-9">
        <h2 className="text-3xl font-bold sm:text-4xl">{profile.fullName || "Your name"}</h2>
        <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-4">
          {[
            ["Age", age],
            ["Gender", profile.gender ?? "Not added"],
            ["Blood group", profile.bloodGroup ?? "Not added"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-secondary-foreground">{label}</dt>
              <dd className="font-display text-xl font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="grid gap-6 md:grid-cols-3">
        <Panel title="Allergies">
          <Tags items={profile.allergies} tone="bg-high text-high-ink" />
        </Panel>
        <Panel title="Conditions">
          <Tags items={profile.conditions} tone="bg-sky text-sky-ink" />
        </Panel>
        <Panel title="Emergency contact">
          {profile.emergencyName || profile.emergencyPhone ? (
            <>
              <p className="font-semibold">{profile.emergencyName ?? "Contact"}</p>
              {profile.emergencyRelation && (
                <p className="text-sm text-muted-foreground">{profile.emergencyRelation}</p>
              )}
              {profile.emergencyPhone && (
                <a
                  href={`tel:${profile.emergencyPhone.replace(/[^+\d]/g, "")}`}
                  className="mt-3 inline-flex items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline"
                >
                  <Phone className="size-4" aria-hidden="true" /> {profile.emergencyPhone}
                </a>
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Not added</p>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Tags({ items, tone }: { items: string[]; tone: string }) {
  if (items.length === 0) return <p className="text-sm text-muted-foreground">None listed</p>;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className={`rounded-full px-3 py-1.5 text-sm font-medium ${tone}`}>
          {item}
        </li>
      ))}
    </ul>
  );
}

const EVENT_TYPES: { value: HealthEventCategory; label: string }[] = [
  { value: "diagnosis", label: "Diagnosis" },
  { value: "surgery", label: "Surgery" },
  { value: "vaccination", label: "Vaccination" },
  { value: "injury", label: "Injury" },
  { value: "other", label: "Other" },
];

function HealthHistory() {
  const events = useHealth("events");
  const [adding, setAdding] = useState(false);
  const remove = useHealthAction((s, id: string) => s.profile.removeEvent(id), {
    refresh: ["events"],
    success: "Entry removed",
  });
  return (
    <Panel
      title="Health history"
      className="mt-6"
      action={
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Plus /> Add entry
        </Button>
      }
    >
      <Loaded query={events}>
        {(data) =>
          data.length === 0 ? (
            <EmptyState icon={History} title="No history yet">
              Add past diagnoses, surgeries and vaccinations.
            </EmptyState>
          ) : (
            <ol className="divide-y">
              {data.map((event) => (
                <li key={event.id} className="flex items-start gap-4 py-4">
                  <span className="w-20 shrink-0 text-sm text-muted-foreground sm:w-28">
                    {format(parseISO(event.date), "MMM yyyy")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{event.title}</p>
                    {event.notes && <p className="text-sm text-muted-foreground">{event.notes}</p>}
                  </div>
                  <Badge variant="secondary" className="hidden sm:inline-flex">
                    {EVENT_TYPES.find((t) => t.value === event.category)?.label}
                  </Badge>
                  <ConfirmButton
                    trigger={
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="text-muted-foreground"
                        aria-label={`Remove ${event.title}`}
                      >
                        <Trash2 />
                      </Button>
                    }
                    title="Remove this entry?"
                    description="It’s removed from your history for good."
                    confirm="Remove"
                    onConfirm={() => remove.mutate(event.id)}
                  />
                </li>
              ))}
            </ol>
          )
        }
      </Loaded>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add to health history</DialogTitle>
            <DialogDescription>An estimate of the date is fine.</DialogDescription>
          </DialogHeader>
          <EventForm onDone={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

const eventSchema = z.object({
  title: z.string().trim().min(1, "Enter what happened").max(160),
  category: z.enum(["diagnosis", "surgery", "vaccination", "injury", "other"], "Choose a type"),
  date: z
    .string()
    .min(1, "Enter a date")
    .refine((v) => v <= format(new Date(), "yyyy-MM-dd"), "Enter a date in the past"),
  notes: z
    .string()
    .trim()
    .max(1000)
    .transform((v) => v || null),
});

function EventForm({ onDone }: { onDone: () => void }) {
  const [form, setForm] = useState({ title: "", category: "", date: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const add = useHealthAction((s, event: Omit<HealthEvent, "id">) => s.profile.addEvent(event), {
    refresh: ["events"],
    success: "Entry added",
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = eventSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    add.mutate(parsed.data, { onSuccess: onDone });
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Field id="event-title" label="What happened" error={errors["title"]}>
        <Input
          id="event-title"
          placeholder="Tetanus vaccination"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          {...invalid("event-title", errors["title"])}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="event-type" label="Type" error={errors["category"]}>
          <OptionSelect
            id="event-type"
            value={form.category}
            onChange={(category) => setForm({ ...form, category })}
            options={EVENT_TYPES}
            error={errors["category"]}
          />
        </Field>
        <Field id="event-date" label="Date" error={errors["date"]}>
          <Input
            id="event-date"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            {...invalid("event-date", errors["date"])}
          />
        </Field>
      </div>
      <Field id="event-notes" label="Notes (optional)">
        <Textarea
          id="event-notes"
          rows={2}
          maxLength={1000}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={add.isPending}>
        {add.isPending ? "Saving…" : "Add entry"}
      </Button>
    </form>
  );
}
