/**
 * The contract between screens and any backend.
 * `cloud/` implements it for real accounts, `demo/` for sample data.
 * A Spring Boot backend would be a third folder implementing the same interfaces.
 */
import type { AssessmentResult, SymptomInput, Urgency } from "@/lib/assessment";

export type ServiceMode = "live" | "demo";

export interface Profile {
  fullName: string;
  dateOfBirth: string | null;
  gender: string | null;
  bloodGroup: string | null;
  allergies: string[];
  conditions: string[];
  emergencyName: string | null;
  emergencyRelation: string | null;
  emergencyPhone: string | null;
}

export type HealthEventCategory = "diagnosis" | "surgery" | "vaccination" | "injury" | "other";

export interface HealthEvent {
  id: string;
  title: string;
  category: HealthEventCategory;
  date: string;
  notes: string | null;
}

export type VisitType = "in_person" | "video";

export interface Appointment {
  id: string;
  specialty: string;
  visitType: VisitType;
  startsAt: string;
  reason: string | null;
  status: "scheduled" | "cancelled";
  createdAt: string;
}

export interface Prescription {
  id: string;
  medication: string;
  dosage: string;
  frequency: string;
  prescriber: string | null;
  startDate: string;
  endDate: string | null;
  createdAt: string;
}

export type RecordCategory = "lab" | "imaging" | "visit" | "prescription" | "other";

export interface MedicalRecord {
  id: string;
  title: string;
  category: RecordCategory;
  recordDate: string;
  provider: string | null;
  fileName: string;
  fileSize: number;
  createdAt: string;
}

export interface Assessment {
  id: string;
  input: SymptomInput;
  urgency: Urgency;
  result: AssessmentResult;
  /** "sample" results are prewritten and must be labelled as such on screen. */
  source: "ai" | "sample";
  createdAt: string;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface ProfileService {
  get(): Promise<Profile | null>;
  save(profile: Profile): Promise<void>;
  listEvents(): Promise<HealthEvent[]>;
  addEvent(event: Omit<HealthEvent, "id">): Promise<void>;
  removeEvent(id: string): Promise<void>;
}

export interface AppointmentService {
  list(): Promise<Appointment[]>;
  book(
    input: Pick<Appointment, "specialty" | "visitType" | "startsAt" | "reason">,
  ): Promise<Appointment>;
  reschedule(id: string, startsAt: string): Promise<void>;
  cancel(id: string): Promise<void>;
}

export interface RecordService {
  list(): Promise<MedicalRecord[]>;
  upload(
    file: File,
    details: Pick<MedicalRecord, "title" | "category" | "recordDate" | "provider">,
  ): Promise<void>;
  /** Returns the file itself, so no shareable link to a patient's report is ever created. */
  openFile(id: string): Promise<Blob>;
  remove(id: string): Promise<void>;
  listPrescriptions(): Promise<Prescription[]>;
  addPrescription(input: Omit<Prescription, "id" | "createdAt">): Promise<void>;
  removePrescription(id: string): Promise<void>;
}

export interface SymptomService {
  list(): Promise<Assessment[]>;
  analyze(input: SymptomInput): Promise<Assessment>;
}

export interface ChatService {
  listThreads(): Promise<ChatThread[]>;
  createThread(): Promise<ChatThread>;
  deleteThread(id: string): Promise<void>;
  listMessages(threadId: string): Promise<ChatMessage[]>;
  clearMessages(threadId: string): Promise<void>;
  /** Streams the reply through onText (the full text so far) and resolves once it is saved. */
  send(threadId: string, text: string, onText: (text: string) => void): Promise<void>;
}

export interface HealthServices {
  mode: ServiceMode;
  profile: ProfileService;
  appointments: AppointmentService;
  records: RecordService;
  symptoms: SymptomService;
  chat: ChatService;
}

/** An error whose message is safe and useful to show to the patient. */
export class ServiceError extends Error {}
