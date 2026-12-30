import { createFileRoute } from "@tanstack/react-router";

import { AuthPage, readAuthSearch } from "@/components/auth-page";
import { pageMeta } from "@/lib/page-meta";

export const Route = createFileRoute("/login")({
  validateSearch: readAuthSearch,
  head: () => pageMeta("Log in", "Log in to your Healthcare AI+ account."),
  component: Login,
});

function Login() {
  return <AuthPage mode="login" search={Route.useSearch()} />;
}
