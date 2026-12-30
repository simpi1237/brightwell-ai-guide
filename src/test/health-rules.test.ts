import { describe, expect, it } from "vitest";

import {
  applyEmergencyOverride,
  symptomInputSchema,
  type AssessmentResult,
} from "@/lib/assessment";
import { detectEmergency } from "@/lib/emergency";
import { slotsFor, splitAppointments } from "@/lib/schedule";
import type { Appointment } from "@/services/types";

const lowResult: AssessmentResult = {
  summary: "",
  urgency: "low",
  urgencyReason: "",
  emergency: false,
  possibleCauses: [],
  nextSteps: [],
  selfCare: [],
  seekCareIf: [],
};

const booking = (id: string, startsAt: Date, status: Appointment["status"] = "scheduled") =>
  ({
    id,
    startsAt: startsAt.toISOString(),
    status,
    specialty: "Cardiology",
    visitType: "video",
    reason: null,
    createdAt: startsAt.toISOString(),
  }) satisfies Appointment;

describe("emergency symptoms", () => {
  it.each([
    "I have chest pain",
    "I can’t breathe",
    "my speech: slurred speech",
    "Shortness of breath",
  ])("flags %s", (text) => expect(detectEmergency(text)).toBe("medical"));

  it("does not flag everyday symptoms", () => {
    expect(detectEmergency("runny nose and mild headache since yesterday")).toBeNull();
  });

  it("raises urgency to high even when the model said low", () => {
    expect(applyEmergencyOverride(lowResult, true).urgency).toBe("high");
    expect(applyEmergencyOverride(lowResult, false).urgency).toBe("low");
  });
});

describe("appointments", () => {
  const now = new Date(2026, 5, 10, 11, 0);

  it("offers only future times the patient has not booked", () => {
    const booked = new Date(2026, 5, 10, 14, 0);
    const open = slotsFor(now, [booking("a", booked)], now).filter((s) => s.available);
    expect(open.every((s) => s.startsAt > now)).toBe(true);
    expect(open.some((s) => s.startsAt.getTime() === booked.getTime())).toBe(false);
  });

  it("lists cancelled visits with past ones", () => {
    const { upcoming, past } = splitAppointments(
      [
        booking("next", new Date(2026, 5, 11)),
        booking("cancelled", new Date(2026, 5, 12), "cancelled"),
        booking("old", new Date(2026, 5, 1)),
      ],
      now,
    );
    expect(upcoming.map((a) => a.id)).toEqual(["next"]);
    expect(past.map((a) => a.id)).toEqual(["cancelled", "old"]);
  });
});

it("needs a symptom or a description before analysing", () => {
  const base = { duration: "1–3 days", severity: 3, ageGroup: "Adult (18–64)", details: "" };
  expect(symptomInputSchema.safeParse({ ...base, symptoms: [], description: "" }).success).toBe(
    false,
  );
  expect(
    symptomInputSchema.safeParse({ ...base, symptoms: ["Cough"], description: "" }).success,
  ).toBe(true);
});
