import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";

import { Brand } from "@/components/brand";
import { Loaded } from "@/components/health-ui";
import { ProfileForm } from "@/components/profile-form";
import { Button } from "@/components/ui/button";
import { useHealth, useHealthAction } from "@/hooks/use-health";
import { pageMeta } from "@/lib/page-meta";
import { ServicesProvider } from "@/services/context";
import type { Profile } from "@/services/types";

export const Route = createFileRoute("/welcome")({
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/login" });
  },
  head: () => pageMeta("Set up your profile", "Create your patient profile.", { index: false }),
  component: Welcome,
});

function Welcome() {
  const { session } = Route.useRouteContext();
  if (!session) return null;
  return (
    <ServicesProvider space="app" userId={session.user.id}>
      <main className="wash min-h-screen px-5 py-8 sm:py-12">
        <div className="rise-in mx-auto max-w-2xl">
          <Brand />
          <div className="mt-8 rounded-3xl bg-card p-6 shadow-float sm:p-10">
            <h1 className="text-4xl font-bold">Set up your patient profile</h1>
            <p className="mt-3 mb-8 text-muted-foreground">
              Only your name is required. Allergies and conditions help tailor the guidance you get.
            </p>
            <Setup suggestedName={session.user.name ?? ""} />
          </div>
        </div>
      </main>
    </ServicesProvider>
  );
}

function Setup({ suggestedName }: { suggestedName: string }) {
  const navigate = useNavigate();
  const query = useHealth("profile");
  const save = useHealthAction((s, profile: Profile) => s.profile.save(profile), {
    refresh: ["profile"],
    success: "Your profile is ready",
  });
  return (
    <Loaded query={query}>
      {(profile) => (
        <ProfileForm
          initial={profile ?? { ...EMPTY_PROFILE, fullName: suggestedName }}
          submitLabel="Save and open dashboard"
          saving={save.isPending}
          onSave={(value) =>
            save.mutate(value, {
              onSuccess: () => void navigate({ to: "/$space/dashboard", params: { space: "app" } }),
            })
          }
          secondary={
            <Button size="lg" variant="ghost" asChild>
              <Link to="/$space/dashboard" params={{ space: "app" }}>
                Do this later
              </Link>
            </Button>
          }
        />
      )}
    </Loaded>
  );
}

const EMPTY_PROFILE: Profile = {
  fullName: "",
  dateOfBirth: null,
  gender: null,
  bloodGroup: null,
  allergies: [],
  conditions: [],
  emergencyName: null,
  emergencyRelation: null,
  emergencyPhone: null,
};
