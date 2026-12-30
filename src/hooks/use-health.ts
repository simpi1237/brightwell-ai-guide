import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useServices } from "@/services/context";
import {
  ServiceError,
  type Appointment,
  type Assessment,
  type ChatThread,
  type HealthEvent,
  type HealthServices,
  type MedicalRecord,
  type Prescription,
  type Profile,
} from "@/services/types";

interface HealthData {
  profile: Profile | null;
  events: HealthEvent[];
  appointments: Appointment[];
  records: MedicalRecord[];
  prescriptions: Prescription[];
  assessments: Assessment[];
  threads: ChatThread[];
}

type Resource = keyof HealthData;

const readers: { [R in Resource]: (s: HealthServices) => Promise<HealthData[R]> } = {
  profile: (s) => s.profile.get(),
  events: (s) => s.profile.listEvents(),
  appointments: (s) => s.appointments.list(),
  records: (s) => s.records.list(),
  prescriptions: (s) => s.records.listPrescriptions(),
  assessments: (s) => s.symptoms.list(),
  threads: (s) => s.chat.listThreads(),
};

/** Reads one kind of health data through whichever backend this space uses. */
export function useHealth<R extends Resource>(resource: R) {
  const { services, scope } = useServices();
  return useQuery<HealthData[R]>({
    queryKey: [scope, resource],
    queryFn: () => readers[resource](services),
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
