import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  FileText,
  HeartPulse,
  LockKeyhole,
  MessageCircleHeart,
  Quote,
  ShieldAlert,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import heroHeart from "@/assets/hero-heart.jpg";
import patientHome from "@/assets/patient-home.jpg";
import { PulseLine } from "@/components/brand";
import { UrgencyBadge } from "@/components/health-ui";
import { DemoLink, PublicFooter, PublicHeader } from "@/components/public-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const TITLE = "Healthcare AI+ – Smart Healthcare Assistant";
const DESCRIPTION =
  "Personalized health insights, smart symptom analysis, and seamless healthcare management in one place.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <>
      <PublicHeader />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Why />
        <Testimonials />
        <ClosingCall />
      </main>
      <PublicFooter />
    </>
  );
}

function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      <img
        src={heroHeart}
        alt=""
        width={1536}
        height={1024}
        fetchPriority="high"
        className="mx-auto -mb-10 w-full max-w-xl object-cover md:absolute md:inset-y-0 md:right-0 md:-z-10 md:mb-0 md:h-full md:w-[72%] md:max-w-none md:object-[70%_center]"
      />
      <div className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 md:py-28 lg:py-36">
        <div className="rise-in max-w-xl">
          <h1 className="text-5xl leading-[1.02] font-bold sm:text-6xl lg:text-7xl">
            Your Health. Smarter with AI.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-secondary-foreground">{DESCRIPTION}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/signup">
                Get Started <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link to="/" hash="features">
                Explore Features
              </Link>
            </Button>
          </div>
          <p className="mt-6">
            <DemoLink />
          </p>
        </div>
      </div>
      <PulseLine active className="absolute inset-x-0 bottom-0 -z-10 hidden opacity-70 md:block" />
    </section>
  );
}

interface Feature {
  id: string;
  icon: LucideIcon;
  title: string;
  text: string;
  tone: string;
  to: "/$space/symptoms" | "/$space/assistant" | "/$space/appointments" | "/$space/records";
  preview: () => React.JSX.Element;
}

const FEATURES: Feature[] = [
  {
    id: "symptoms",
    icon: Stethoscope,
    title: "Symptom checker",
    text: "Describe how you feel and see possible causes, how urgent it is and what to do next.",
    tone: "bg-aqua text-aqua-ink",
    to: "/$space/symptoms",
    preview: SymptomPreview,
  },
  {
    id: "assistant",
    icon: MessageCircleHeart,
    title: "Health assistant",
    text: "Ask health questions in your own words and pick up any past conversation.",
    tone: "bg-lilac text-lilac-ink",
    to: "/$space/assistant",
    preview: ChatPreview,
  },
  {
    id: "appointments",
    icon: CalendarCheck,
    title: "Appointments",
    text: "Plan visits by specialty, date and time. Move or cancel them in two taps.",
    tone: "bg-sky text-sky-ink",
    to: "/$space/appointments",
    preview: AppointmentPreview,
  },
  {
    id: "records",
    icon: FileText,
    title: "Medical records",
    text: "Keep reports, lab results and prescriptions together and private to you.",
    tone: "bg-aqua text-aqua-ink",
    to: "/$space/records",
    preview: RecordsPreview,
  },
];

function Features() {
  const [active, setActive] = useState("symptoms");
  const feature = FEATURES.find((f) => f.id === active) ?? FEATURES[0];
  if (!feature) return null;
  const Preview = feature.preview;

  return (
    <section id="features" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="max-w-2xl text-4xl font-bold sm:text-5xl">
          Everything between “I feel off” and “I’m sorted”
        </h2>
        <div className="mt-12 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {FEATURES.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={f.id === active}
                onClick={() => setActive(f.id)}
                className={cn(
                  "group flex cursor-pointer items-start gap-4 rounded-2xl border p-5 text-left transition-all duration-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden",
                  f.id === active
                    ? "border-primary/40 bg-card shadow-float"
                    : "bg-muted/50 hover:-translate-y-0.5 hover:bg-card hover:shadow-card",
                )}
              >
                <span
                  className={cn(
                    "rounded-xl p-2.5 transition-transform group-hover:scale-105",
                    f.tone,
                  )}
                >
                  <f.icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="font-display text-lg font-semibold">{f.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">{f.text}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="wash relative flex min-h-[26rem] flex-col items-center justify-center overflow-hidden rounded-3xl p-5 sm:p-10">
            <div key={feature.id} className="rise-in w-full max-w-md">
              <Preview />
            </div>
            <Link
              to={feature.to}
              params={{ space: "demo" }}
              className="mt-8 inline-flex items-center gap-1.5 rounded-md font-semibold text-primary underline-offset-4 hover:underline"
            >
              Try {feature.title.toLowerCase()} in the demo
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const previewCard = "rounded-2xl bg-card p-5 shadow-float";

function SymptomPreview() {
  return (
    <div className={previewCard}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-display font-semibold">Headache, fatigue</p>
        <UrgencyBadge urgency="low" />
      </div>
      <p className="mt-1 text-sm text-muted-foreground">1–3 days, severity 3 of 10</p>
      <ul className="mt-4 divide-y text-sm">
        {[
          ["Tension-type headache", "More likely"],
          ["Eye strain", "Possible"],
          ["Mild dehydration", "Less likely"],
        ].map(([name, likelihood]) => (
          <li key={name} className="flex justify-between gap-4 py-3">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground">{likelihood}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Sample result, not a diagnosis</p>
    </div>
  );
}

function ChatPreview() {
  return (
    <div className={cn(previewCard, "space-y-4 text-sm")}>
      <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-primary-foreground">
        What should I ask at my blood pressure visit?
      </p>
      <div className="max-w-[92%] space-y-2">
        <p>Good questions to bring:</p>
        <ul className="list-disc space-y-1 pl-5 text-secondary-foreground">
          <li>What is my target range?</li>
          <li>How often should I measure at home?</li>
          <li>Which changes would help most?</li>
        </ul>
      </div>
      <p className="text-xs text-muted-foreground">Sample conversation</p>
    </div>
  );
}

function AppointmentPreview() {
  return (
    <div className={previewCard}>
      <p className="font-display font-semibold">Cardiology, Thursday</p>
      <p className="mt-1 text-sm text-muted-foreground">Pick a time</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-medium">
        {["9:00", "9:30", "10:00", "10:30", "11:00", "11:30"].map((time) => (
          <span
            key={time}
            className={cn(
              "rounded-xl border py-2.5",
              time === "10:30" && "border-primary bg-primary text-primary-foreground",
              time === "9:30" && "text-muted-foreground line-through opacity-60",
            )}
          >
            {time}
          </span>
        ))}
      </div>
    </div>
  );
}

function RecordsPreview() {
  return (
    <div className={cn(previewCard, "divide-y")}>
      {[
        ["Cholesterol and blood sugar panel", "Lab report"],
        ["Chest X-ray", "Imaging"],
        ["Yearly check-up summary", "Visit summary"],
      ].map(([title, kind]) => (
        <div key={title} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
          <FileText className="size-8 rounded-lg bg-sky p-1.5 text-sky-ink" aria-hidden="true" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground">{kind}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

const STEPS = [
  {
    title: "Create your profile",
    text: "Add your age, allergies and conditions once. Guidance takes them into account.",
  },
  {
    title: "Tell us what’s going on",
    text: "Pick symptoms or ask a question. You get clear information and an urgency level.",
  },
  {
    title: "Take the next step",
    text: "Plan a visit, save the report and look back at everything in one timeline.",
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y bg-muted py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="text-4xl font-bold sm:text-5xl">How it works</h2>
        <PulseLine active className="mt-8 hidden md:block" />
        <ol className="mt-10 grid gap-10 md:mt-4 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <span className="flex size-11 items-center justify-center rounded-full bg-primary font-display text-lg font-bold text-primary-foreground">
                {i + 1}
              </span>
              <h3 className="mt-5 text-2xl font-semibold">{step.title}</h3>
              <p className="mt-2 max-w-sm text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const REASONS = [
  {
    icon: ShieldAlert,
    title: "Emergencies come first",
    text: "Warning signs like chest pain trigger an immediate prompt to call for help.",
  },
  {
    icon: LockKeyhole,
    title: "Your records stay yours",
    text: "Every entry and file is locked to your account. No other patient can open it.",
  },
  {
    icon: UserRound,
    title: "Honest about its limits",
    text: "It explains and prepares. Diagnosis and treatment stay with your doctor.",
  },
];

function Why() {
  return (
    <section id="why" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-20">
        <img
          src={patientHome}
          alt="A woman at her kitchen table reading her phone, looking relaxed"
          width={1448}
          height={1086}
          loading="lazy"
          className="aspect-[4/3] w-full rounded-3xl object-cover shadow-float"
        />
        <div>
          <h2 className="text-4xl font-bold sm:text-5xl">Why Healthcare AI+</h2>
          <dl className="mt-8 divide-y">
            {REASONS.map((reason) => (
              <div key={reason.title} className="flex gap-4 py-6">
                <reason.icon
                  className="mt-1 size-6 shrink-0 text-primary"
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-display text-xl font-semibold">{reason.title}</dt>
                  <dd className="mt-1 text-muted-foreground">{reason.text}</dd>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

const QUOTES = [
  {
    text: "I stopped searching my symptoms at 2 a.m. I get a calm answer and know if it can wait until morning.",
    who: "Parent of two",
    tone: "bg-aqua",
  },
  {
    text: "My lab results used to live in four different places. Now I open one page before each visit.",
    who: "Living with high blood pressure",
    tone: "bg-sky",
  },
  {
    text: "The list of questions for my doctor made a ten-minute appointment count.",
    who: "Caring for a parent",
    tone: "bg-lilac",
  },
];

function Testimonials() {
  return (
    <section className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="text-4xl font-bold sm:text-5xl">Moments we’re building for</h2>
        <p className="mt-3 text-muted-foreground">
          Sample quotes that show the idea. They are not from real patients.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {QUOTES.map((quote) => (
            <figure
              key={quote.who}
              className={cn(
                "flex flex-col justify-between rounded-3xl p-7 transition-transform duration-300 hover:-translate-y-1",
                quote.tone,
              )}
            >
              <div>
                <Quote className="size-6 text-primary" aria-hidden="true" />
                <blockquote className="mt-4 text-lg">{quote.text}</blockquote>
              </div>
              <figcaption className="mt-8 text-sm font-semibold">{quote.who}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClosingCall() {
  return (
    <section className="px-5 pb-20 sm:px-8 sm:pb-28">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-6 py-16 text-primary-foreground sm:px-14">
        <HeartPulse
          className="absolute -right-10 -bottom-16 size-80 opacity-10"
          strokeWidth={1}
          aria-hidden="true"
        />
        <h2 className="max-w-xl text-4xl font-bold sm:text-5xl">Start with how you feel today</h2>
        <div className="relative mt-8 flex flex-wrap gap-3">
          <Button size="lg" variant="secondary" asChild>
            <Link to="/signup">Create your account</Link>
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="hover:bg-primary-foreground/15 hover:text-primary-foreground"
            asChild
          >
            <Link to="/$space/dashboard" params={{ space: "demo" }}>
              View the demo
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
