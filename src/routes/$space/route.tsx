import { createFileRoute, notFound, Outlet, redirect } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { ServicesProvider } from "@/services/context";

/** /app/* is the signed-in product, /demo/* the same screens with sample data. */
export const Route = createFileRoute("/$space")({
  beforeLoad: ({ params, context }) => {
    if (params.space !== "app" && params.space !== "demo") throw notFound();
    if (params.space === "app" && !context.session) throw redirect({ to: "/login" });
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex" }] }),
  component: SpaceLayout,
});

function SpaceLayout() {
  const { space } = Route.useParams();
  const { session } = Route.useRouteContext();
  return (
    <ServicesProvider
      space={space === "app" ? "app" : "demo"}
      userId={space === "app" ? (session?.user.id ?? null) : null}
    >
      <AppShell>
        <Outlet />
      </AppShell>
    </ServicesProvider>
  );
}
