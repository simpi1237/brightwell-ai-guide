import { ManageAccountButton, SignOutButton } from "@lovable.dev/lovable-auth-js";
import { Link, useRouter } from "@tanstack/react-router";
import {
  CalendarCheck,
  ChevronsUpDown,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircleHeart,
  Settings,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/brand";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useHealth } from "@/hooks/use-health";
import { lovable } from "@/integrations/lovable-client";
import { useServices } from "@/services/context";

const NAV = [
  { to: "/$space/dashboard", label: "Dashboard", short: "Home", icon: LayoutDashboard },
  { to: "/$space/symptoms", label: "Symptom checker", short: "Symptoms", icon: Stethoscope },
  {
    to: "/$space/assistant",
    label: "Health assistant",
    short: "Assistant",
    icon: MessageCircleHeart,
  },
  { to: "/$space/appointments", label: "Appointments", short: "Visits", icon: CalendarCheck },
  { to: "/$space/records", label: "Medical records", short: "Records", icon: FileText },
  { to: "/$space/profile", label: "Health profile", short: "Profile", icon: UserRound },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { space } = useServices();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:pl-68">
      <a
        href="#content"
        className="sr-only z-50 rounded-xl bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r bg-sidebar p-4 lg:flex">
        <SidebarBody />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur-lg lg:hidden">
        <Link to="/$space/dashboard" params={{ space }} aria-label="Dashboard">
          <Brand />
        </Link>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="flex w-72 flex-col bg-sidebar p-4"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SidebarBody onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>

      {space === "demo" && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-lilac px-4 py-2.5 text-center text-sm text-lilac-ink">
          <FlaskConical className="size-4" aria-hidden="true" />
          <span>Demo with a fictional patient. Nothing you enter is saved.</span>
          <Link to="/signup" className="font-semibold underline underline-offset-4">
            Create an account
          </Link>
        </div>
      )}

      <main id="content" className="mx-auto max-w-6xl px-4 pt-7 pb-28 sm:px-8 sm:pt-10 lg:pb-16">
        {children}
      </main>

      <nav
        aria-label="Quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
      >
        {NAV.slice(0, 5).map((item) => (
          <Link
            key={item.to}
            to={item.to}
            params={{ space }}
            className="flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground"
            activeProps={{ className: "text-primary", "aria-current": "page" }}
          >
            <item.icon className="size-5" aria-hidden="true" />
            {item.short}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  const { space } = useServices();
  return (
    <>
      <Link to="/" className="mb-7 w-fit rounded-lg px-2 pt-2" aria-label="Healthcare AI+ home">
        <Brand />
      </Link>
      <nav aria-label="Main" className="flex flex-1 flex-col gap-1" onClick={onNavigate}>
        {NAV.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            params={{ space }}
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            activeProps={{
              className: "bg-accent text-primary font-semibold",
              "aria-current": "page",
            }}
          >
            <item.icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="border-t pt-4">
        <ProfileMenu />
        {space === "app" ? (
          <SignOut />
        ) : (
          <Button
            variant="ghost"
            className="mt-1 w-full justify-start text-muted-foreground"
            asChild
          >
            <Link to="/">
              <LogOut /> Leave demo
            </Link>
          </Button>
        )}
      </div>
    </>
  );
}

function SignOut() {
  const router = useRouter();
  return (
    <SignOutButton
      client={lovable.auth}
      callbackURL="/"
      onError={(error) => toast.error(error.message)}
      onSignedOut={() => {
        void router.invalidate();
      }}
    >
      <Button variant="ghost" className="mt-1 w-full justify-start text-muted-foreground">
        <LogOut /> Sign out
      </Button>
    </SignOutButton>
  );
}

function ProfileMenu() {
  const { space } = useServices();
  const { data: session } = lovable.auth.useSession();
  const { data: profile } = useHealth("profile");
  const user = space === "app" ? session?.user : undefined;
  const name = profile?.fullName || user?.name || user?.email || "Your profile";
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-hidden"
        >
          <Avatar className="size-9">
            {user?.image && <AvatarImage src={user.image} alt="" />}
            <AvatarFallback className="bg-lilac text-sm font-semibold text-lilac-ink">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{name}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {space === "demo" ? "Fictional patient" : (user?.email ?? "Patient")}
            </span>
          </span>
          <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60 rounded-xl">
        <DropdownMenuLabel className="truncate">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/$space/profile" params={{ space }}>
            <UserRound /> Health profile
          </Link>
        </DropdownMenuItem>
        {space === "app" && (
          <ManageAccountButton
            client={lovable.auth}
            locale="en"
            onError={(error) => toast.error(error.message)}
            render={(props) => (
              <DropdownMenuItem asChild>
                <button type="button" {...props} className="w-full">
                  <Settings /> Manage account
                </button>
              </DropdownMenuItem>
            )}
          />
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
