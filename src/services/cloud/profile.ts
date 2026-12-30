import { supabase } from "@/integrations/supabase/client";
import type { HealthEventCategory, ProfileService } from "../types";
import { check } from "./errors";

export const cloudProfile = (userId: string): ProfileService => ({
  async get() {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    check(error, "We couldn't load your profile.");
    if (!data) return null;
    return {
      fullName: data.full_name,
      dateOfBirth: data.date_of_birth,
      gender: data.gender,
      bloodGroup: data.blood_group,
      allergies: data.allergies,
      conditions: data.conditions,
      emergencyName: data.emergency_name,
      emergencyRelation: data.emergency_relation,
      emergencyPhone: data.emergency_phone,
    };
  },
  async save(p) {
    const { error } = await supabase.from("profiles").upsert(
      {
        user_id: userId,
        full_name: p.fullName,
        date_of_birth: p.dateOfBirth,
        gender: p.gender,
        blood_group: p.bloodGroup,
        allergies: p.allergies,
        conditions: p.conditions,
        emergency_name: p.emergencyName,
        emergency_relation: p.emergencyRelation,
        emergency_phone: p.emergencyPhone,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    check(error, "We couldn't save your profile. Please try again.");
  },
  async listEvents() {
    const { data, error } = await supabase
      .from("health_events")
      .select("*")
      .order("event_date", { ascending: false })
      .order("id");
    check(error, "We couldn't load your health history.");
    return (data ?? []).map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category as HealthEventCategory,
      date: e.event_date,
      notes: e.notes,
    }));
  },
  async addEvent(e) {
    const { error } = await supabase.from("health_events").insert({
      user_id: userId,
      title: e.title,
      category: e.category,
      event_date: e.date,
      notes: e.notes,
    });
    check(error, "We couldn't add this entry. Please try again.");
  },
  async removeEvent(id) {
    const { error } = await supabase.from("health_events").delete().eq("id", id);
    check(error, "We couldn't remove this entry. Please try again.");
  },
});
