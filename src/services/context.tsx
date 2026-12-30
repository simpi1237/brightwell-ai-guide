import { createContext, useContext, useMemo, type ReactNode } from "react";

import { createCloudServices } from "./cloud";
import { createDemoServices } from "./demo";
import type { HealthServices } from "./types";

export type Space = "app" | "demo";

interface ServicesValue {
  services: HealthServices;
  space: Space;
  /** First part of every query key, so one account's cache is never read by another. */
  scope: string;
}

const ServicesContext = createContext<ServicesValue | null>(null);

export function ServicesProvider({
  space,
  userId,
  children,
}: {
  space: Space;
  userId: string | null;
  children: ReactNode;
}) {
  const value = useMemo<ServicesValue>(() => {
    if (space === "app" && userId)
      return { space, scope: `user:${userId}`, services: createCloudServices(userId) };
    return { space: "demo", scope: "demo", services: createDemoServices() };
  }, [space, userId]);
  return <ServicesContext value={value}>{children}</ServicesContext>;
}

export function useServices(): ServicesValue {
  const value = useContext(ServicesContext);
  if (!value) throw new Error("useServices must be used inside ServicesProvider");
  return value;
}
