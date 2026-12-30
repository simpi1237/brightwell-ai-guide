/** Fictional patient used only at /demo. Nothing here is ever shown to a signed-in account. */
import { addDays, format, setHours, setMinutes, subDays } from "date-fns";

import type { AssessmentResult, SymptomInput } from "@/lib/assessment";
import type {
  Appointment,
  Assessment,
  ChatMessage,
  ChatThread,
  HealthEvent,
  MedicalRecord,
  Prescription,
  Profile,
} from "../types";

const day = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd");
const ago = (days: number) => subDays(new Date(), days).toISOString();

function visitAt(offset: number, hour: number, minute = 0) {
  let date = addDays(new Date(), offset);
  if (date.getDay() === 0) date = addDays(date, 1);
  if (date.getDay() === 6) date = addDays(date, 2);
  const at = setMinutes(setHours(date, hour), minute);
  at.setSeconds(0, 0);
  return at.toISOString();
}

export const SAMPLE_RESULT: AssessmentResult = {
  summary:
    "A tension-type headache with tired eyes is common after long screen days and short sleep.",
  urgency: "low",
  urgencyReason: "Symptoms are mild, short-lived and come with no warning signs.",
  emergency: false,
  possibleCauses: [
    {
      name: "Tension-type headache",
      likelihood: "more likely",
      description: "A dull, band-like ache often linked to stress, posture or poor sleep.",
      whyItFits: "The ache is on both sides and builds through the day.",
    },
    {
      name: "Eye strain",
      likelihood: "possible",
      description: "Tired, dry eyes after hours of close-up work.",
      whyItFits: "It gets worse after screen time and eases with rest.",
    },
    {
      name: "Mild dehydration",
      likelihood: "less likely",
      description: "Not drinking enough can bring on a headache and low energy.",
      whyItFits: "Fatigue is present, but there is no dizziness or thirst.",
    },
  ],
  nextSteps: [
    "Rest your eyes for 20 seconds every 20 minutes of screen time.",
    "Drink water regularly and keep a consistent bedtime this week.",
    "Book a general practice visit if headaches come back most days.",
  ],
  selfCare: ["A warm compress on the neck", "Gentle neck and shoulder stretches"],
  seekCareIf: [
    "The headache is sudden and the worst you have had",
    "You notice weakness, confusion or trouble speaking",
    "It comes with a stiff neck and fever",
  ],
};

function assessment(
  id: string,
  daysAgo: number,
  input: Pick<SymptomInput, "symptoms" | "severity" | "duration">,
  result: Partial<AssessmentResult> = {},
): Assessment {
  const merged = { ...SAMPLE_RESULT, ...result };
  return {
    id,
    input: { ...input, description: "", ageGroup: "Adult (18–64)", details: "" },
    urgency: merged.urgency,
    result: merged,
    source: "sample",
    createdAt: ago(daysAgo),
  };
}

export interface DemoState {
  profile: Profile;
  events: HealthEvent[];
  appointments: Appointment[];
  prescriptions: Prescription[];
  records: MedicalRecord[];
  files: Map<string, Blob>;
  assessments: Assessment[];
  threads: ChatThread[];
  messages: Map<string, ChatMessage[]>;
}

export function createSampleState(): DemoState {
  return {
    profile: {
      fullName: "Amara Bennett",
      dateOfBirth: "1973-04-18",
      gender: "Female",
      bloodGroup: "O+",
      allergies: ["Penicillin", "Peanuts"],
      conditions: ["Mild asthma", "High blood pressure"],
      emergencyName: "Daniel Bennett",
      emergencyRelation: "Spouse",
      emergencyPhone: "+1 555 0142",
    },
    events: [
      {
        id: "e1",
        title: "Flu vaccination",
        category: "vaccination",
        date: day(-68),
        notes: "Left arm, no reaction.",
      },
      {
        id: "e2",
        title: "High blood pressure diagnosed",
        category: "diagnosis",
        date: "2021-09-14",
        notes: "Managed with daily medication and walking.",
      },
      { id: "e3", title: "Appendix removed", category: "surgery", date: "2008-02-27", notes: null },
    ],
    appointments: [
      {
        id: "a1",
        specialty: "Cardiology",
        visitType: "in_person",
        startsAt: visitAt(4, 10, 30),
        reason: "Blood pressure follow-up",
        status: "scheduled",
        createdAt: ago(3),
      },
      {
        id: "a2",
        specialty: "Eye care",
        visitType: "video",
        startsAt: visitAt(13, 14),
        reason: "Tired eyes after screen work",
        status: "scheduled",
        createdAt: ago(1),
      },
      {
        id: "a3",
        specialty: "General practice",
        visitType: "in_person",
        startsAt: visitAt(-35, 9, 30),
        reason: "Yearly check-up",
        status: "scheduled",
        createdAt: ago(50),
      },
      {
        id: "a4",
        specialty: "Dermatology",
        visitType: "video",
        startsAt: visitAt(-61, 15),
        reason: null,
        status: "cancelled",
        createdAt: ago(70),
      },
    ],
    prescriptions: [
      {
        id: "p1",
        medication: "Lisinopril",
        dosage: "10 mg",
        frequency: "Once a day, morning",
        prescriber: "Dr. Priya Nair",
        startDate: day(-120),
        endDate: null,
        createdAt: ago(20),
      },
      {
        id: "p2",
        medication: "Salbutamol inhaler",
        dosage: "100 mcg",
        frequency: "When needed",
        prescriber: "Dr. Priya Nair",
        startDate: day(-300),
        endDate: null,
        createdAt: ago(300),
      },
      {
        id: "p3",
        medication: "Cetirizine",
        dosage: "10 mg",
        frequency: "Once a day",
        prescriber: "Dr. Tomás Rivera",
        startDate: day(-90),
        endDate: day(-60),
        createdAt: ago(90),
      },
    ],
    records: [
      {
        id: "r1",
        title: "Cholesterol and blood sugar panel",
        category: "lab",
        recordDate: day(-9),
        provider: "Northgate Diagnostics",
        fileName: "lipid-glucose-panel.pdf",
        fileSize: 1240,
        createdAt: ago(8),
      },
      {
        id: "r2",
        title: "Chest X-ray",
        category: "imaging",
        recordDate: day(-34),
        provider: "Riverside Imaging",
        fileName: "chest-xray-report.pdf",
        fileSize: 1180,
        createdAt: ago(33),
      },
      {
        id: "r3",
        title: "Yearly check-up summary",
        category: "visit",
        recordDate: day(-35),
        provider: "Riverside Family Practice",
        fileName: "check-up-summary.pdf",
        fileSize: 1310,
        createdAt: ago(35),
      },
      {
        id: "r4",
        title: "Complete blood count",
        category: "lab",
        recordDate: day(-210),
        provider: "Northgate Diagnostics",
        fileName: "complete-blood-count.pdf",
        fileSize: 1205,
        createdAt: ago(209),
      },
    ],
    files: new Map(),
    assessments: [
      assessment("s1", 2, { symptoms: ["Headache", "Fatigue"], severity: 3, duration: "1–3 days" }),
      assessment(
        "s2",
        11,
        { symptoms: ["Cough", "Sore throat"], severity: 5, duration: "4–7 days" },
        {
          summary: "A lingering cough with a sore throat often follows a viral cold.",
          urgency: "moderate",
          urgencyReason: "Asthma makes a cough lasting several days worth checking.",
          possibleCauses: [
            {
              name: "Viral cold",
              likelihood: "more likely",
              description:
                "An infection of the nose and throat that usually clears in 7 to 10 days.",
              whyItFits: "Cough and sore throat started together.",
            },
            {
              name: "Asthma flare",
              likelihood: "possible",
              description: "Airways become irritated and narrow, often after a cold.",
              whyItFits: "Asthma is listed in the health profile.",
            },
          ],
          nextSteps: [
            "See a clinician within a few days if the cough is not improving.",
            "Keep your reliever inhaler close and follow your asthma plan.",
          ],
          selfCare: ["Warm drinks and rest", "Avoid smoke and strong scents"],
          seekCareIf: ["Breathing becomes difficult", "Your inhaler does not help"],
        },
      ),
      assessment("s3", 24, { symptoms: ["Back pain"], severity: 6, duration: "1–4 weeks" }),
      assessment("s4", 41, { symptoms: ["Dizziness"], severity: 4, duration: "Less than a day" }),
      assessment("s5", 58, { symptoms: ["Headache"], severity: 5, duration: "1–3 days" }),
    ],
    threads: [
      { id: "t1", title: "What do my blood pressure numbers mean?", updatedAt: ago(1) },
      { id: "t2", title: "Better sleep with asthma", updatedAt: ago(6) },
    ],
    messages: new Map([
      [
        "t1",
        [
          {
            id: "m1",
            role: "user",
            content: "What do my blood pressure numbers mean?",
            createdAt: ago(1),
          },
          {
            id: "m2",
            role: "assistant",
            content:
              "*Sample conversation, written by hand for this demo.*\n\nThe **top number** (systolic) is the pressure when your heart beats. The **bottom number** (diastolic) is the pressure between beats.\n\nOne reading can be off. A pattern over several days tells your clinician much more, so it helps to measure at the same time each day.",
            createdAt: ago(1),
          },
        ],
      ],
      [
        "t2",
        [
          {
            id: "m3",
            role: "user",
            content: "How can I sleep better with asthma?",
            createdAt: ago(6),
          },
          {
            id: "m4",
            role: "assistant",
            content:
              "*Sample conversation, written by hand for this demo.*\n\n- Keep dust low: wash bedding weekly in hot water.\n- Raise your head slightly if you cough at night.\n- Waking up breathless more than twice a month is worth raising with your clinician.",
            createdAt: ago(6),
          },
        ],
      ],
    ]),
  };
}
