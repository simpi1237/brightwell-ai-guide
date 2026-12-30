import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/$space/")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/$space/dashboard", params });
  },
});
