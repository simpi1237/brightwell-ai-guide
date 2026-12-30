import { Link } from "@tanstack/react-router";
import { ArrowRight, Menu } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { lovable } from "@/integrations/lovable-client";

const NAV = [
  { label: "Features", hash: "features" },
  { label: "How it works", hash: "how-it-works" },
  { label: "Why us", hash: "why" },
];

export function PublicHeader() {
  const { data: session } = lovable.auth.useSession();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" aria-label="Healthcare AI+ home" className="rounded-lg">
          <Brand />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Button key={item.hash} variant="ghost" asChild>
              <Link to="/" hash={item.hash}>
                {item.label}
              </Link>
            </Button>
          ))}
          <Button variant="ghost" asChild>
            <Link to="/about">About</Link>
          </Button>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <Button variant="ghost" asChild>
            <Link to="/$space/dashboard" params={{ space: "demo" }}>
              View demo
            </Link>
          </Button>
          {session ? (
            <Button asChild>
              <Link to="/$space/dashboard" params={{ space: "app" }}>
                Open dashboard
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="outline" asChild>
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild>
                <Link to="/signup">Get started</Link>
              </Button>
            </>
          )}
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent aria-describedby={undefined} className="flex flex-col gap-6">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Brand />
            <nav aria-label="Mobile" className="flex flex-col" onClick={() => setOpen(false)}>
              {NAV.map((item) => (
                <Link
                  key={item.hash}
                  to="/"
                  hash={item.hash}
                  className="border-b py-3.5 font-medium"
                >
                  {item.label}
                </Link>
              ))}
              <Link to="/about" className="border-b py-3.5 font-medium">
                About
              </Link>
              <Link
                to="/$space/dashboard"
                params={{ space: "demo" }}
                className="border-b py-3.5 font-medium"
              >
                View demo
              </Link>
              <div className="mt-6 grid gap-2">
                {session ? (
                  <Button asChild>
                    <Link to="/$space/dashboard" params={{ space: "app" }}>
                      Open dashboard
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild>
                      <Link to="/signup">Get started</Link>
                    </Button>
                    <Button variant="outline" asChild>
                      <Link to="/login">Log in</Link>
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

const footerLink = "text-muted-foreground transition-colors hover:text-foreground";

export function PublicFooter() {
  return (
    <footer className="border-t bg-muted">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1fr_auto_auto]">
        <div>
          <Brand />
          <p className="mt-4 max-w-sm text-sm text-muted-foreground">
            Understand symptoms, prepare for visits and keep your records together.
          </p>
        </div>
        <nav aria-label="Product" className="flex flex-col gap-3 text-sm md:w-40">
          <Link to="/about" className={footerLink}>
            About
          </Link>
          <Link to="/" hash="features" className={footerLink}>
            Features
          </Link>
          <Link to="/$space/dashboard" params={{ space: "demo" }} className={footerLink}>
            Demo
          </Link>
        </nav>
        <nav aria-label="Legal" className="flex flex-col gap-3 text-sm md:w-40">
          <Link to="/privacy" className={footerLink}>
            Privacy
          </Link>
          <Link to="/contact" className={footerLink}>
            Contact
          </Link>
          <Link to="/disclaimer" className={footerLink}>
            Disclaimer
          </Link>
        </nav>
      </div>
      <p className="mx-auto max-w-7xl border-t px-5 py-6 text-sm text-muted-foreground sm:px-8">
        Healthcare AI+ gives general health information. It does not diagnose and is not for
        emergencies.
      </p>
    </footer>
  );
}

export function PublicPage({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">
        <div className="wash">
          <div className="mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-24">
            <h1 className="rise-in text-4xl font-bold sm:text-5xl">{title}</h1>
            <p className="rise-in mt-5 max-w-2xl text-lg text-secondary-foreground">{intro}</p>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-20">{children}</div>
      </main>
      <PublicFooter />
    </div>
  );
}

export function PublicSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3 border-t py-8 first:border-t-0 first:pt-0 md:grid-cols-[14rem_1fr] md:gap-10">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="space-y-3 text-secondary-foreground">{children}</div>
    </section>
  );
}

export function DemoLink() {
  return (
    <Link
      to="/$space/dashboard"
      params={{ space: "demo" }}
      className="inline-flex items-center gap-1.5 rounded-md font-semibold text-primary underline-offset-4 hover:underline"
    >
      Look around the demo, no account needed <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}
