import type { Appointment } from "@/services/types";

export const SPECIALTIES = [
  "General practice",
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Mental health",
  "Eye care",
];

const SLOT_MINUTES = Array.from({ length: 15 }, (_, i) => 9 * 60 + i * 30); // 09:00 – 16:00

export interface Slot {
  startsAt: Date;
  available: boolean;
}

/** Half-hour slots for a day. Past times and times the patient already booked are unavailable. */
export function slotsFor(day: Date, appointments: Appointment[], now = new Date()): Slot[] {
  const taken = new Set(
    appointments.filter((a) => a.status === "scheduled").map((a) => new Date(a.startsAt).getTime()),
  );
  return SLOT_MINUTES.map((minutes) => {
    const startsAt = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
    return { startsAt, available: startsAt > now && !taken.has(startsAt.getTime()) };
  });
}

export function splitAppointments(appointments: Appointment[], now = new Date()) {
  const upcoming = appointments
    .filter((a) => a.status === "scheduled" && new Date(a.startsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = appointments
    .filter((a) => !upcoming.includes(a))
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return { upcoming, past };
}
