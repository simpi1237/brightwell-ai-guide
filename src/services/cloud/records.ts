import { supabase } from "@/integrations/supabase/client";
import { ServiceError, type RecordCategory, type RecordService } from "../types";
import { check } from "./errors";

const BUCKET = "medical-reports";

async function filePath(id: string): Promise<string> {
  const { data, error } = await supabase
    .from("medical_records")
    .select("file_path")
    .eq("id", id)
    .maybeSingle();
  check(error, "We couldn't find this report.");
  if (!data) throw new ServiceError("We couldn't find this report.");
  return data.file_path;
}

export const cloudRecords = (userId: string): RecordService => ({
  async list() {
    const { data, error } = await supabase
      .from("medical_records")
      .select("*")
      .order("record_date", { ascending: false })
      .order("id");
    check(error, "We couldn't load your reports.");
    return (data ?? []).map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category as RecordCategory,
      recordDate: r.record_date,
      provider: r.provider,
      fileName: r.file_name,
      fileSize: r.file_size,
      createdAt: r.created_at,
    }));
  },
  async upload(file, details) {
    const extension =
      file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const stored = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { contentType: file.type });
    check(stored.error, "We couldn't upload this file. Please try again.");
    const { error } = await supabase.from("medical_records").insert({
      user_id: userId,
      title: details.title,
      category: details.category,
      record_date: details.recordDate,
      provider: details.provider,
      file_path: path,
      file_name: file.name.slice(-255),
      file_size: file.size,
    });
    if (error) await supabase.storage.from(BUCKET).remove([path]);
    check(error, "We couldn't save this report. Please try again.");
  },
  async openFile(id) {
    const { data, error } = await supabase.storage.from(BUCKET).download(await filePath(id));
    check(error, "We couldn't open this report. Please try again.");
    if (!data) throw new ServiceError("We couldn't open this report. Please try again.");
    return data;
  },
  async remove(id) {
    const removed = await supabase.storage.from(BUCKET).remove([await filePath(id)]);
    check(removed.error, "We couldn't delete this report. Please try again.");
    const { error } = await supabase.from("medical_records").delete().eq("id", id);
    check(error, "We couldn't delete this report. Please try again.");
  },
  async listPrescriptions() {
    const { data, error } = await supabase
      .from("prescriptions")
      .select("*")
      .order("start_date", { ascending: false })
      .order("id");
    check(error, "We couldn't load your prescriptions.");
    return (data ?? []).map((p) => ({
      id: p.id,
      medication: p.medication,
      dosage: p.dosage,
      frequency: p.frequency,
      prescriber: p.prescriber,
      startDate: p.start_date,
      endDate: p.end_date,
      createdAt: p.created_at,
    }));
  },
  async addPrescription(p) {
    const { error } = await supabase.from("prescriptions").insert({
      user_id: userId,
      medication: p.medication,
      dosage: p.dosage,
      frequency: p.frequency,
      prescriber: p.prescriber,
      start_date: p.startDate,
      end_date: p.endDate,
    });
    check(error, "We couldn't add this prescription. Please try again.");
  },
  async removePrescription(id) {
    const { error } = await supabase.from("prescriptions").delete().eq("id", id);
    check(error, "We couldn't remove this prescription. Please try again.");
  },
});
