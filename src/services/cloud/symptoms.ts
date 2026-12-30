import { supabase } from "@/integrations/supabase/client";
import { assessmentResultSchema, symptomInputSchema, type Urgency } from "@/lib/assessment";
import { analyzeSymptoms } from "@/lib/symptoms.functions";
import { ServiceError, type Assessment, type SymptomService } from "../types";
import { check } from "./errors";

export const cloudSymptoms = (): SymptomService => ({
  async list() {
    const { data, error } = await supabase
      .from("symptom_assessments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    check(error, "We couldn't load your assessments.");
    return (data ?? []).flatMap((row): Assessment[] => {
      const input = symptomInputSchema.safeParse(row.input);
      const result = assessmentResultSchema.safeParse(row.result);
      if (!input.success || !result.success) return [];
      return [
        {
          id: row.id,
          input: input.data,
          result: result.data,
          urgency: row.urgency as Urgency,
          source: "ai",
          createdAt: row.created_at,
        },
      ];
    });
  },
  async analyze(input) {
    const outcome = await analyzeSymptoms({ data: input });
    if ("error" in outcome) throw new ServiceError(outcome.error);
    return { ...outcome, source: "ai" };
  },
});
