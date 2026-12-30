import { createFileRoute } from "@tanstack/react-router";

import { DemoLink, PublicPage, PublicSection } from "@/components/public-shell";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/about")({
  head: () =>
    pageMeta("About", "Why Healthcare AI+ exists, what it does and what it leaves to doctors."),
  component: About,
});

function About() {
  return (
    <PublicPage
      title="Health information should feel calm and clear"
      intro="Healthcare AI+ helps people make sense of symptoms, prepare for visits and keep their records in one place."
    >
      <PublicSection title="What it does">
        <p>
          You describe how you feel and get plain-language information: possible causes, an urgency
          level and next steps. A chat assistant answers follow-up questions. Appointments, reports
          and prescriptions sit alongside, so the full picture is ready when you need it.
        </p>
      </PublicSection>
      <PublicSection title="What it leaves to doctors">
        <p>
          Diagnosis, treatment and prescriptions. The assistant explains and prepares, and tells you
          when it is time to see someone.
        </p>
      </PublicSection>
      <PublicSection title="Where it stands">
        <p>
          This is an early version. Accounts, records and AI guidance work. It is not connected to
          clinics yet, so appointments are a personal planner rather than a confirmed booking.
        </p>
        <DemoLink />
      </PublicSection>
    </PublicPage>
  );
}
