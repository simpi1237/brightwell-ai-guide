import { createFileRoute } from "@tanstack/react-router";

import { AuthPage, readAuthSearch } from "@/components/auth-page";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/signup")({
  validateSearch: readAuthSearch,
  head: () =>
    pageMeta("Create your account", "Create a Healthcare AI+ account and patient profile."),
  component: Signup,
});

function Signup() {
  return <AuthPage mode="signup" search={Route.useSearch()} />;
}
