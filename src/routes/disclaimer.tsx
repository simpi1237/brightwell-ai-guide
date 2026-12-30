import { createFileRoute } from "@tanstack/react-router";

import { EmergencyBanner } from "@/components/health-ui";
import { PublicPage, PublicSection } from "@/components/public-shell";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/disclaimer")({
  head: () =>
    pageMeta(
      "Medical disclaimer",
      "Healthcare AI+ gives general information, not a medical diagnosis.",
    ),
  component: DisclaimerPage,
});

function DisclaimerPage() {
  return (
    <PublicPage
      title="Medical disclaimer"
      intro="Healthcare AI+ gives general health information. It is not a doctor and does not diagnose."
    >
      <div className="mb-12">
        <EmergencyBanner kind="medical" />
      </div>
      <PublicSection title="Information only">
        <p>
          Possible causes, urgency levels and answers are general information. They are not a
          diagnosis, a prescription or a treatment plan.
        </p>
      </PublicSection>
      <PublicSection title="AI can be wrong">
        <p>
          The assistant can miss things or make mistakes. Check anything important with a qualified
          clinician before acting on it.
        </p>
      </PublicSection>
      <PublicSection title="Don’t delay care">
        <p>
          Never ignore or postpone professional advice because of something you read here. Don’t
          start or stop a medicine without your clinician.
        </p>
      </PublicSection>
    </PublicPage>
  );
}
