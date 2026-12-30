import { createFileRoute } from "@tanstack/react-router";
import { addMonths, format, isWeekend, parseISO, startOfDay } from "date-fns";
import {
  Building2,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Video,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { z } from "zod";

import { ConfirmButton } from "@/components/confirm-button";
import { EmptyState, Field, Loaded, PageHeader, Panel } from "@/components/health-ui";
import { OptionSelect } from "@/components/option-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useHealth, useHealthAction } from "@/hooks/use-health";
import { pageMeta } from "@/lib/page-meta";
import { slotsFor, SPECIALTIES, splitAppointments } from "@/lib/schedule";
import { cn } from "@/lib/utils";
import type { Appointment, AppointmentService, VisitType } from "@/services/types";

export const Route = createFileRoute("/$space/appointments")({
  validateSearch: z.object({ book: z.boolean().optional() }),
  head: () => pageMeta("Appointments", "Plan and manage your visits.", { index: false }),
  component: Appointments,
});

const when = (iso: string) => format(parseISO(iso), "EEEE d MMMM yyyy, h:mm a");
const VISITS: Record<VisitType, { label: string; icon: LucideIcon }> = {
  in_person: { label: "In person", icon: Building2 },
  video: { label: "Video call", icon: Video },
};

function Appointments() {
  const { book } = Route.useSearch();
  const navigate = Route.useNavigate();
  const appointments = useHealth("appointments");
  const [moving, setMoving] = useState<Appointment | null>(null);
  const setBooking = (open: boolean) =>
    void navigate({ to: ".", search: open ? { book: true } : {}, replace: true });

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Plan visits, move them and look back. This is your personal planner and isn’t connected to a clinic yet."
        action={
          !book && (
            <Button size="lg" onClick={() => setBooking(true)}>
              <CalendarPlus /> Book appointment
            </Button>
          )
        }
      />
      {book && <BookingPanel taken={appointments.data ?? []} onClose={() => setBooking(false)} />}
      <Loaded query={appointments}>
        {(data) => {
          const { upcoming, past } = splitAppointments(data);
          return (
            <div className="space-y-10">
              <section>
                <h2 className="mb-4 text-2xl font-semibold">Upcoming</h2>
                {upcoming.length === 0 ? (
                  <EmptyState icon={CalendarCheck} title="No visits planned">
                    Book an appointment and it shows up here.
                  </EmptyState>
                ) : (
                  <ul className="grid gap-4 md:grid-cols-2">
                    {upcoming.map((a) => (
                      <UpcomingCard key={a.id} appointment={a} onMove={() => setMoving(a)} />
                    ))}
                  </ul>
                )}
              </section>
              <section>
                <h2 className="mb-4 text-2xl font-semibold">Past and cancelled</h2>
                {past.length === 0 ? (
                  <p className="text-muted-foreground">Nothing here yet.</p>
                ) : (
                  <ul className="divide-y rounded-2xl border bg-card px-5 shadow-card">
                    {past.map((a) => (
                      <li
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-4"
                      >
                        <div>
                          <p className="font-medium">{a.specialty}</p>
                          <p className="text-sm text-muted-foreground">{when(a.startsAt)}</p>
                        </div>
                        <Badge variant={a.status === "cancelled" ? "outline" : "secondary"}>
                          {a.status === "cancelled" ? "Cancelled" : "Past"}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          );
        }}
      </Loaded>
      <RescheduleDialog
        appointment={moving}
        taken={appointments.data ?? []}
        onClose={() => setMoving(null)}
      />
    </>
  );
}

function UpcomingCard({ appointment, onMove }: { appointment: Appointment; onMove: () => void }) {
  const cancel = useHealthAction((s, id: string) => s.appointments.cancel(id), {
    refresh: ["appointments"],
    success: "Appointment cancelled",
  });
  const date = parseISO(appointment.startsAt);
  const visit = VISITS[appointment.visitType];
  return (
    <li className="rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex gap-4">
        <div className="flex h-18 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-sky text-sky-ink">
          <span className="text-sm font-semibold">{format(date, "MMM")}</span>
          <span className="font-display text-2xl leading-none font-bold">{format(date, "d")}</span>
        </div>
        <div className="min-w-0">
          <h3 className="text-lg font-semibold">{appointment.specialty}</h3>
          <p className="text-sm">{format(date, "EEEE, h:mm a")}</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <visit.icon className="size-4" aria-hidden="true" /> {visit.label}
          </p>
        </div>
      </div>
      {appointment.reason && (
        <p className="mt-4 text-sm text-secondary-foreground">{appointment.reason}</p>
      )}
      <div className="mt-5 flex gap-2 border-t pt-4">
        <Button variant="outline" size="sm" onClick={onMove}>
          Reschedule
        </Button>
        <ConfirmButton
          trigger={
            <Button variant="ghost" size="sm" disabled={cancel.isPending}>
              Cancel visit
            </Button>
          }
          title={`Cancel your ${appointment.specialty.toLowerCase()} visit?`}
          description={`${when(appointment.startsAt)}. If you booked it with a clinic, let them know too.`}
          confirm="Cancel visit"
          keep="Keep visit"
          onConfirm={() => cancel.mutate(appointment.id)}
        />
      </div>
    </li>
  );
}

function SlotPicker({
  taken,
  value,
  onChange,
}: {
  taken: Appointment[];
  value: Date | null;
  onChange: (slot: Date | null) => void;
}) {
  const [day, setDay] = useState<Date | undefined>(value ?? undefined);
  const slots = day ? slotsFor(day, taken) : [];
  return (
    <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)]">
      <Calendar
        mode="single"
        selected={day}
        onSelect={(next) => {
          setDay(next);
          onChange(null);
        }}
        disabled={(date) => date < startOfDay(new Date()) || isWeekend(date)}
        startMonth={new Date()}
        endMonth={addMonths(new Date(), 6)}
        className="mx-auto rounded-2xl border p-3"
      />
      <div>
        <p className="mb-3 text-sm font-medium" aria-live="polite">
          {day ? `Times on ${format(day, "EEEE d MMMM")}` : "Pick a weekday to see times"}
        </p>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Times">
          {slots.map((slot) => {
            const selected = value?.getTime() === slot.startsAt.getTime();
            return (
              <button
                key={slot.startsAt.toISOString()}
                type="button"
                disabled={!slot.available}
                aria-pressed={selected}
                onClick={() => onChange(slot.startsAt)}
                className={cn(
                  "cursor-pointer rounded-xl border py-2.5 text-sm font-medium transition-all focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:text-muted-foreground disabled:line-through disabled:opacity-50",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "enabled:hover:border-primary/50 enabled:hover:bg-accent",
                )}
              >
                {format(slot.startsAt, "h:mm a")}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function BookingPanel({ taken, onClose }: { taken: Appointment[]; onClose: () => void }) {
  const [specialty, setSpecialty] = useState("");
  const [visitType, setVisitType] = useState<VisitType>("in_person");
  const [slot, setSlot] = useState<Date | null>(null);
  const [reason, setReason] = useState("");
  const book = useHealthAction(
    (s, input: Parameters<AppointmentService["book"]>[0]) => s.appointments.book(input),
    { refresh: ["appointments"] },
  );

  if (book.data)
    return (
      <section role="status" className="rise-in wash mb-10 rounded-3xl p-8 text-center sm:p-12">
        <CheckCircle2
          className="mx-auto size-12 text-primary"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <h2 className="mt-4 text-3xl font-bold">It’s in your planner</h2>
        <p className="mt-3 text-lg">
          {book.data.specialty}, {VISITS[book.data.visitType].label.toLowerCase()}
        </p>
        <p className="font-semibold">{when(book.data.startsAt)}</p>
        <p className="mx-auto mt-4 max-w-md text-sm text-secondary-foreground">
          Healthcare AI+ isn’t connected to clinics yet. Call your clinic to confirm the time.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={onClose}>Done</Button>
          <Button
            variant="outline"
            onClick={() => {
              book.reset();
              setSlot(null);
              setReason("");
            }}
          >
            Book another
          </Button>
        </div>
      </section>
    );

  const missing = !specialty ? "Choose a specialty" : !slot ? "Pick a date and time" : null;

  return (
    <Panel title="Book an appointment" className="rise-in mb-10">
      <div className="space-y-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="specialty" label="Doctor specialty">
            <OptionSelect
              id="specialty"
              value={specialty}
              onChange={setSpecialty}
              options={SPECIALTIES}
            />
          </Field>
          <div role="group" aria-labelledby="visit-type" className="space-y-2">
            <p id="visit-type" className="text-sm leading-none font-medium">
              Visit type
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(VISITS) as VisitType[]).map((type) => {
                const visit = VISITS[type];
                return (
                  <Button
                    key={type}
                    type="button"
                    variant={visitType === type ? "secondary" : "outline"}
                    className={cn("h-11", visitType === type && "ring-2 ring-primary")}
                    aria-pressed={visitType === type}
                    onClick={() => setVisitType(type)}
                  >
                    <visit.icon /> {visit.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
        <SlotPicker taken={taken} value={slot} onChange={setSlot} />
        <Field id="reason" label="Reason for the visit (optional)">
          <Textarea
            id="reason"
            rows={2}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="lg"
            disabled={missing !== null || book.isPending}
            onClick={() =>
              slot &&
              book.mutate({
                specialty,
                visitType,
                startsAt: slot.toISOString(),
                reason: reason.trim() || null,
              })
            }
          >
            {book.isPending ? "Saving…" : "Confirm appointment"}
          </Button>
          <Button size="lg" variant="ghost" onClick={onClose}>
            Close
          </Button>
          {missing && <p className="text-sm text-muted-foreground">{missing}</p>}
        </div>
      </div>
    </Panel>
  );
}

function RescheduleDialog({
  appointment,
  taken,
  onClose,
}: {
  appointment: Appointment | null;
  taken: Appointment[];
  onClose: () => void;
}) {
  const [slot, setSlot] = useState<Date | null>(null);
  const move = useHealthAction(
    (s, input: { id: string; startsAt: string }) =>
      s.appointments.reschedule(input.id, input.startsAt),
    { refresh: ["appointments"], success: "Appointment moved" },
  );
  const close = () => {
    setSlot(null);
    onClose();
  };
  return (
    <Dialog open={appointment !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Pick a new time</DialogTitle>
          <DialogDescription>
            {appointment && `${appointment.specialty}, now ${when(appointment.startsAt)}`}
          </DialogDescription>
        </DialogHeader>
        <SlotPicker taken={taken} value={slot} onChange={setSlot} />
        <Button
          size="lg"
          disabled={!slot || move.isPending}
          onClick={() =>
            appointment &&
            slot &&
            move.mutate({ id: appointment.id, startsAt: slot.toISOString() }, { onSuccess: close })
          }
        >
          {move.isPending ? "Moving…" : "Move appointment"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
