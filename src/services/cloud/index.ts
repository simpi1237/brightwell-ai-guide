import type { HealthServices } from "../types";
import { cloudAppointments } from "./appointments";
import { cloudChat } from "./chat";
import { cloudProfile } from "./profile";
import { cloudRecords } from "./records";
import { cloudSymptoms } from "./symptoms";

export const createCloudServices = (userId: string): HealthServices => ({
  mode: "live",
  profile: cloudProfile(userId),
  appointments: cloudAppointments(userId),
  records: cloudRecords(userId),
  symptoms: cloudSymptoms(),
  chat: cloudChat(userId),
});
