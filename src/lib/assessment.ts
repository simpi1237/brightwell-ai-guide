import { z } from "zod";

export const AGE_GROUPS = ["Child (0–12)", "Teen (13–17)", "Adult (18–64)", "Older adult (65+)"];
export const DURATIONS = ["Less than a day", "1–3 days", "4–7 days", "1–4 weeks", "Over a month"];

export const symptomInputSchema = z
  .object({
    symptoms: z.array(z.string().trim().min(1).max(60)).max(20),
    description: z.string().trim().max(1500, "Keep this under 1,500 characters"),
    duration: z.string().min(1, "Choose how long this has been going on").max(40),
    severity: z.number().int().min(1).max(10),
    ageGroup: z.string().min(1, "Choose an age group").max(40),
    details: z.string().trim().max(1000, "Keep this under 1,000 characters"),
  })
  .refine((v) => v.symptoms.length > 0 || v.description.length >= 3, {
    message: "Pick at least one symptom or describe how you feel",
    path: ["description"],
  });

export type SymptomInput = z.infer<typeof symptomInputSchema>;

export const assessmentResultSchema = z.object({
  summary: z.string(),
  urgency: z.enum(["low", "moderate", "high"]),
  urgencyReason: z.string(),
  emergency: z.boolean(),
  possibleCauses: z.array(
    z.object({
      name: z.string(),
      likelihood: z.enum(["more likely", "possible", "less likely"]),
      description: z.string(),
      whyItFits: z.string(),
    }),
  ),
  nextSteps: z.array(z.string()),
  selfCare: z.array(z.string()),
  seekCareIf: z.array(z.string()),
});

export type AssessmentResult = z.infer<typeof assessmentResultSchema>;
export type Urgency = AssessmentResult["urgency"];

/** An emergency warning sign always wins over the urgency a model suggested. */
export function applyEmergencyOverride(
  result: AssessmentResult,
  hasEmergencySign: boolean,
): AssessmentResult {
  if (!hasEmergencySign && !result.emergency) return result;
  return { ...result, urgency: "high", emergency: true };
}
