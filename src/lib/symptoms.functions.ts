import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  applyEmergencyOverride,
  assessmentResultSchema,
  symptomInputSchema,
} from "@/lib/assessment";
import { detectEmergency } from "@/lib/emergency";
import { aiErrorMessage, patientContext, runSymptomAnalysis } from "./ai.server";

export const analyzeSymptoms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => symptomInputSchema.parse(data))
  .handler(async ({ data, context }) => {
    try {
      const profile = await patientContext(context.supabase, context.userId);
      const raw = await runSymptomAnalysis(data, profile);
      const result = applyEmergencyOverride(
        assessmentResultSchema.parse(JSON.parse(raw)),
        detectEmergency(...data.symptoms, data.description, data.details) !== null,
      );
      const { data: row, error } = await context.supabase
        .from("symptom_assessments")
        .insert({
          user_id: context.userId,
          symptoms: data.symptoms,
          input: data,
          urgency: result.urgency,
          result,
        })
        .select("id, created_at")
        .single();
      if (error) {
        console.error("Saving assessment failed", error.message);
        return { error: "Your result couldn't be saved. Please try again." };
      }
      return {
        id: row.id,
        input: data,
        urgency: result.urgency,
        result,
        createdAt: row.created_at,
      };
    } catch (error) {
      console.error("Symptom analysis failed", error);
      return { error: aiErrorMessage(error) };
    }
  });
