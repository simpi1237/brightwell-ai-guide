import { lovable } from "@/integrations/lovable-client";

export const HOME_AFTER_SIGN_IN = "/app/dashboard";
export const HOME_AFTER_SIGN_UP = "/welcome";

type AuthPage = "/login" | "/signup";

/** Call these directly inside a click or submit handler, before any await, so the browser allows the window. */
export const authService = {
  withGoogle: (page: AuthPage) =>
    lovable.auth.signIn({
      callbackURL: HOME_AFTER_SIGN_IN,
      newUserCallbackURL: HOME_AFTER_SIGN_UP,
      errorCallbackURL: page,
      loginMethod: "google",
      locale: "en",
    }),
  withEmail: (page: AuthPage, email: string) =>
    lovable.auth.signIn({
      callbackURL: HOME_AFTER_SIGN_IN,
      newUserCallbackURL: HOME_AFTER_SIGN_UP,
      errorCallbackURL: page,
      loginMethod: "email",
      loginHint: email,
      locale: "en",
    }),
};
