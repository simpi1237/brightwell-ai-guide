import { createFileRoute, Link } from "@tanstack/react-router";

import { PublicPage, PublicSection } from "@/components/public-shell";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageMeta("Privacy", "What Healthcare AI+ stores, who can see it and what the AI receives."),
  component: Privacy,
});

function Privacy() {
  return (
    <PublicPage
      title="Privacy"
      intro="What we store, who can see it, and what the AI receives, in plain words."
    >
      <PublicSection title="What we store">
        <p>
          Your profile, health history, appointments, prescriptions, uploaded reports, symptom
          assessments and conversations. We store what you enter and nothing from other apps.
        </p>
      </PublicSection>
      <PublicSection title="Who can see it">
        <p>
          Each entry and file is tied to your account, and the database refuses requests from any
          other patient. Reports have no public link.
        </p>
      </PublicSection>
      <PublicSection title="What the AI receives">
        <p>
          When you check symptoms or chat, your text goes to an AI service together with your age,
          gender, allergies and conditions. Your name, emergency contact and uploaded reports are
          not sent.
        </p>
      </PublicSection>
      <PublicSection title="The demo">
        <p>
          The demo uses a fictional patient. What you type there stays in your browser tab and
          disappears when you reload.
        </p>
      </PublicSection>
      <PublicSection title="Removing data">
        <p>
          You can delete reports, prescriptions, history entries and conversations yourself. To
          remove everything,{" "}
          <Link to="/contact" className="font-semibold text-primary underline underline-offset-4">
            contact us
          </Link>
          .
        </p>
      </PublicSection>
    </PublicPage>
  );
}
