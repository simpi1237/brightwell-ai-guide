import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useServices } from "@/services/context";
import { ServiceError, type HealthServices } from "@/services/types";

const readers = {
  profile: (s: HealthServices) => s.profile.get(),
  events: (s: HealthServices) => s.profile.listEvents(),
  appointments: (s: HealthServices) => s.appointments.list(),
  records: (s: HealthServices) => s.records.list(),
  prescriptions: (s: HealthServices) => s.records.listPrescriptions(),
  assessments: (s: HealthServices) => s.symptoms.list(),
  threads: (s: HealthServices) => s.chat.listThreads(),
};

type Resource = keyof typeof readers;

/** Reads one kind of health data through whichever backend this space uses. */
export function useHealth<R extends Resource>(resource: R) {
  const { services, scope } = useServices();
  return useQuery({
    queryKey: [scope, resource],
    queryFn: () => readers[resource](services) as ReturnType<(typeof readers)[R]>,
    staleTime: 30_000,
    retry: 1,
  });
}

export function useMessages(threadId: string) {
  const { services, scope } = useServices();
  return useQuery({
    queryKey: [scope, "messages", threadId],
    queryFn: () => services.chat.listMessages(threadId),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  });
}

export const errorText = (error: unknown) =>
  error instanceof ServiceError ? error.message : "Something went wrong. Please try again.";

/** Runs a change, refreshes what it touched, and tells the patient how it went. */
export function useHealthAction<Input, Output>(
  action: (services: HealthServices, input: Input) => Promise<Output>,
  options: { refresh: Resource[]; success?: string },
) {
  const { services, scope } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Input) => action(services, input),
    onSuccess: async () => {
      await Promise.all(
        options.refresh.map((r) => queryClient.invalidateQueries({ queryKey: [scope, r] })),
      );
      if (options.success) toast.success(options.success);
    },
    onError: (error) => toast.error(errorText(error)),
  });
}
