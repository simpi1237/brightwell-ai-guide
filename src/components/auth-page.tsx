import { Link, useRouter } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";

import heroHeart from "@/assets/hero-heart.jpg";
import { Brand } from "@/components/brand";
import { Field, invalid } from "@/components/health-ui";
import { DemoLink } from "@/components/public-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lovable } from "@/integrations/lovable-client";
import { authService } from "@/services/auth";

const COPY = {
  login: {
    page: "/login",
    title: "Welcome back",
    text: "Log in to see your records, visits and conversations.",
    google: "Sign in with Google",
    switchText: "New here?",
    switchLink: "Create an account",
    switchTo: "/signup",
  },
  signup: {
    page: "/signup",
    title: "Create your account",
    text: "It takes a minute. Next, you’ll set up your patient profile.",
    google: "Sign up with Google",
    switchText: "Already have an account?",
    switchLink: "Log in",
    switchTo: "/login",
  },
} as const;

export interface AuthSearch {
  error?: string;
  error_description?: string;
}

export function readAuthSearch(search: Record<string, unknown>): AuthSearch {
  const error = search["error"];
  const description = search["error_description"];
  return {
    ...(typeof error === "string" ? { error } : {}),
    ...(typeof description === "string" ? { error_description: description } : {}),
  };
}

export function AuthPage({ mode, search }: { mode: keyof typeof COPY; search: AuthSearch }) {
  const copy = COPY[mode];
  const router = useRouter();
  const { data: session } = lovable.auth.useSession();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [pending, setPending] = useState<"google" | "email" | null>(null);
  const [failure, setFailure] = useState<string | undefined>(
    search.error
      ? (search.error_description ?? "Nothing was changed. You can try again below.")
      : undefined,
  );

  async function finish(
    attempt: ReturnType<typeof authService.withGoogle>,
    kind: "google" | "email",
  ) {
    setFailure(undefined);
    setPending(kind);
    try {
      const result = await attempt;
      if (result.error) setFailure(result.error.message);
      else void router.invalidate();
    } catch {
      setFailure("The secure sign-in page didn't open. Please try again.");
    } finally {
      setPending(null);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = z.string().trim().email().safeParse(email);
    if (!parsed.success) {
      setEmailError(email.trim() ? "Enter a valid email address" : "Enter your email address");
      return;
    }
    setEmailError(undefined);
    void finish(authService.withEmail(copy.page, parsed.data), "email");
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="flex flex-col px-5 py-7 sm:px-12">
        <Link to="/" aria-label="Healthcare AI+ home" className="w-fit rounded-lg">
          <Brand />
        </Link>
        <div className="rise-in mx-auto my-auto w-full max-w-sm py-12">
          {session ? (
            <>
              <h1 className="text-4xl font-bold">You’re logged in</h1>
              <p className="mt-3 text-muted-foreground">
                Continue as {session.user.name ?? session.user.email ?? "yourself"}.
              </p>
              <Button size="lg" className="mt-8 w-full" asChild>
                <Link to="/$space/dashboard" params={{ space: "app" }}>
                  Open dashboard <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <h1 className="text-4xl font-bold">{copy.title}</h1>
              <p className="mt-3 text-muted-foreground">{copy.text}</p>
              {failure && (
                <div role="alert" className="mt-6 rounded-xl bg-high p-4 text-sm text-high-ink">
                  <p className="font-semibold">Sign-in didn’t complete</p>
                  <p className="mt-1">{failure}</p>
                </div>
              )}
              <Button
                type="button"
                onClick={() => void finish(authService.withGoogle(copy.page), "google")}
                aria-busy={pending === "google"}
                variant="outline"
                className="mt-8 h-11 w-full gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 [font-family:'Google_Sans',Figtree,sans-serif] text-sm font-medium text-[#1F1F1F] shadow-none hover:bg-[#F8FAFD] hover:text-[#1F1F1F]"
              >
                <GoogleLogo />
                {pending === "google" ? "Opening Google…" : copy.google}
              </Button>
              <div className="my-6 flex items-center gap-3 text-sm text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or
                <span className="h-px flex-1 bg-border" />
              </div>
              <form onSubmit={submit} noValidate className="space-y-4">
                <Field id="email" label="Email" error={emailError}>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    {...invalid("email", emailError)}
                  />
                </Field>
                <Button type="submit" className="h-11 w-full" aria-busy={pending === "email"}>
                  <Mail /> {pending === "email" ? "Opening secure page…" : "Continue with email"}
                </Button>
              </form>
              <p className="mt-4 flex gap-2 text-sm text-muted-foreground">
                <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                You enter your password on the secure page that opens next.
              </p>
              <p className="mt-8 text-sm">
                {copy.switchText}{" "}
                <Link
                  to={copy.switchTo}
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  {copy.switchLink}
                </Link>
              </p>
            </>
          )}
        </div>
        <p className="text-sm">
          <DemoLink />
        </p>
      </main>
      <aside className="wash relative hidden overflow-hidden lg:block">
        <img
          src={heroHeart}
          alt=""
          className="absolute inset-0 size-full object-cover object-[68%_center] mix-blend-multiply"
        />
        <p className="absolute inset-x-12 bottom-12 font-display text-3xl font-semibold tracking-tight">
          Your Health. Smarter with AI.
        </p>
      </aside>
    </div>
  );
}

function GoogleLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="!size-[18px]"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
