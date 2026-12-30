import { applyEmergencyOverride } from "@/lib/assessment";
import { detectEmergency } from "@/lib/emergency";
import { ServiceError, type ChatMessage, type HealthServices } from "../types";
import { createSampleState, SAMPLE_RESULT, type DemoState } from "./sample-data";
import { samplePdf } from "./sample-pdf";

/** Changes live in this browser tab only and reset on reload. */
let state: DemoState | undefined;
const db = () => (state ??= createSampleState());

const pause = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();
const id = () => crypto.randomUUID();

const DEMO_REPLY = `**This is a scripted demo reply, not AI.** The demo never sends your message anywhere.

With a free account, the assistant answers your own question here, for example:

- what a symptom can mean and when to get it checked
- how to prepare for an appointment
- everyday habits that support a condition you live with

It gives general information and can't replace a doctor.`;

const DEMO_EMERGENCY_REPLY = `**What you describe can be an emergency. Contact your local emergency services now.** Don't wait for a reply here.

*This is a scripted demo reply, not AI.*`;

export const createDemoServices = (): HealthServices => ({
  mode: "demo",
  profile: {
    async get() {
      await pause();
      return structuredClone(db().profile);
    },
    async save(profile) {
      await pause();
      db().profile = structuredClone(profile);
    },
    async listEvents() {
      await pause();
      return [...db().events].sort((a, b) => b.date.localeCompare(a.date));
    },
    async addEvent(event) {
      db().events.push({ ...event, id: id() });
    },
    async removeEvent(eventId) {
      db().events = db().events.filter((e) => e.id !== eventId);
    },
  },
  appointments: {
    async list() {
      await pause();
      return structuredClone(db().appointments);
    },
    async book(input) {
      await pause(500);
      const appointment = { ...input, id: id(), status: "scheduled" as const, createdAt: now() };
      db().appointments.push(appointment);
      return appointment;
    },
    async reschedule(appointmentId, startsAt) {
      await pause();
      db().appointments = db().appointments.map((a) =>
        a.id === appointmentId ? { ...a, startsAt } : a,
      );
    },
    async cancel(appointmentId) {
      await pause();
      db().appointments = db().appointments.map((a) =>
        a.id === appointmentId ? { ...a, status: "cancelled" } : a,
      );
    },
  },
  records: {
    async list() {
      await pause();
      return [...db().records].sort((a, b) => b.recordDate.localeCompare(a.recordDate));
    },
    async upload(file, details) {
      await pause(500);
      const recordId = id();
      db().files.set(recordId, file);
      db().records.push({
        ...details,
        id: recordId,
        fileName: file.name,
        fileSize: file.size,
        createdAt: now(),
      });
    },
    async openFile(recordId) {
      const file = db().files.get(recordId);
      if (file) return file;
      const record = db().records.find((r) => r.id === recordId);
      if (!record) throw new ServiceError("We couldn't find this report.");
      return samplePdf(record.title, [
        `Patient: ${db().profile.fullName}`,
        `Date: ${record.recordDate}`,
        `Provider: ${record.provider ?? "Not given"}`,
        "",
        "Summary: values within the expected range for this sample.",
        "Follow-up: discuss at the next routine visit.",
      ]);
    },
    async remove(recordId) {
      db().records = db().records.filter((r) => r.id !== recordId);
    },
    async listPrescriptions() {
      await pause();
      return [...db().prescriptions].sort((a, b) => b.startDate.localeCompare(a.startDate));
    },
    async addPrescription(input) {
      db().prescriptions.push({ ...input, id: id(), createdAt: now() });
    },
    async removePrescription(prescriptionId) {
      db().prescriptions = db().prescriptions.filter((p) => p.id !== prescriptionId);
    },
  },
  symptoms: {
    async list() {
      await pause();
      return [...db().assessments].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async analyze(input) {
      await pause(1800);
      // The result is always the same prewritten sample. Only the emergency rules read the input.
      const emergency =
        detectEmergency(...input.symptoms, input.description, input.details) !== null;
      const result = applyEmergencyOverride(
        emergency
          ? {
              ...SAMPLE_RESULT,
              summary: "One or more warning signs you entered can be an emergency.",
              urgencyReason: "Warning signs like these need immediate medical care.",
              possibleCauses: [],
              nextSteps: ["Contact your local emergency services now.", "Do not drive yourself."],
              selfCare: [],
              seekCareIf: [],
            }
          : SAMPLE_RESULT,
        emergency,
      );
      const assessment = {
        id: id(),
        input,
        result,
        urgency: result.urgency,
        source: "sample" as const,
        createdAt: now(),
      };
      db().assessments.push(assessment);
      return assessment;
    },
  },
  chat: {
    async listThreads() {
      return [...db().threads].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async createThread() {
      const thread = { id: id(), title: "New conversation", updatedAt: now() };
      db().threads.push(thread);
      db().messages.set(thread.id, []);
      return thread;
    },
    async deleteThread(threadId) {
      db().threads = db().threads.filter((t) => t.id !== threadId);
      db().messages.delete(threadId);
    },
    async listMessages(threadId) {
      return [...(db().messages.get(threadId) ?? [])];
    },
    async clearMessages(threadId) {
      db().messages.set(threadId, []);
    },
    async send(threadId, text, onText) {
      const messages = db().messages.get(threadId) ?? [];
      const add = (role: ChatMessage["role"], content: string) =>
        messages.push({ id: id(), role, content, createdAt: now() });
      add("user", text);
      db().messages.set(threadId, messages);
      db().threads = db().threads.map((t) =>
        t.id === threadId
          ? { ...t, updatedAt: now(), title: messages.length === 1 ? text.slice(0, 80) : t.title }
          : t,
      );
      const reply = detectEmergency(text) ? DEMO_EMERGENCY_REPLY : DEMO_REPLY;
      await pause(700);
      const words = reply.split(/(?<=\s)/);
      for (let i = 2; i < words.length; i += 3) {
        onText(words.slice(0, i).join(""));
        await pause(35);
      }
      add("assistant", reply);
    },
  },
});
