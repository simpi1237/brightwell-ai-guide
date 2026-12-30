import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { ServiceError, type Appointment, type AppointmentService } from "../types";
import { check } from "./errors";

const toAppointment = (row: Tables<"appointments">): Appointment => ({
  id: row.id,
  specialty: row.specialty,
  visitType: row.visit_type as Appointment["visitType"],
  startsAt: row.starts_at,
  reason: row.reason,
  status: row.status as Appointment["status"],
  createdAt: row.created_at,
});

function checkSlot(error: { message: string; code?: string } | null, fallback: string) {
  if (error?.code === "23505")
    throw new ServiceError("You already have an appointment at that time. Pick another one.");
  if (error?.message.includes("APPOINTMENT_IN_PAST"))
    throw new ServiceError("That time has already passed. Pick a later one.");
  check(error, fallback);
}

export const cloudAppointments = (userId: string): AppointmentService => ({
  async list() {
    const { data, error } = await supabase
      .from("appointments")
      .select("*")
      .order("starts_at", { ascending: false })
      .order("id");
    check(error, "We couldn't load your appointments.");
    return (data ?? []).map(toAppointment);
  },
  async book(input) {
    const { data, error } = await supabase
      .from("appointments")
      .insert({
        user_id: userId,
        specialty: input.specialty,
        visit_type: input.visitType,
        starts_at: input.startsAt,
        reason: input.reason,
      })
      .select()
      .single();
    checkSlot(error, "We couldn't save this appointment. Please try again.");
    if (!data) throw new ServiceError("We couldn't save this appointment. Please try again.");
    return toAppointment(data);
  },
  async reschedule(id, startsAt) {
    const { error } = await supabase
      .from("appointments")
      .update({ starts_at: startsAt })
      .eq("id", id)
      .eq("status", "scheduled");
    checkSlot(error, "We couldn't move this appointment. Please try again.");
  },
  async cancel(id) {
    const { error } = await supabase
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("id", id);
    check(error, "We couldn't cancel this appointment. Please try again.");
  },
});
