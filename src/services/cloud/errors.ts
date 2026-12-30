import { ServiceError } from "../types";

interface BackendError {
  message: string;
  code?: string;
}

/** Turns a backend failure into a message a patient can act on. */
export function check(error: BackendError | null, message: string): void {
  if (!error) return;
  console.error(message, error);
  throw new ServiceError(message);
}
