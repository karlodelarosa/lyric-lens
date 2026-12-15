import { getSnowCapPlacement } from "../../lib/christmasTheme";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "@frontend/contexts/AuthContext";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { useTheme } from "../../contexts/ThemeContext";
import { navigationGroups, secondaryNavigation, liveNav } from "./navigation";
import {
  ArrowLeft,
  Eye,
  UserRound,
  Sun,
  Moon,
  LogOut,
  Play,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "../ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

export function MobileNavigation() {
  const location = useLocation();
  const { pathname } = location;
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const {
    organizations,
    activeOrganization,
    activeOrganizationId,
    setActiveOrganizationId,
  } = useOrganization();
  const creatingSong = /^\/songs\/new\/?$/.test(pathname);
  const editor = creatingSong || /^\/songs\/[^/]+\/edit\/?$/.test(pathname);
  const returnTo =
    typeof location.state?.returnTo === "string" &&
    /^\/songs(?:\?|$)/.test(location.state.returnTo)
      ? location.state.returnTo
      : "/songs";
  const brand =
    (activeOrganization?.showOrgNameInSidebar ?? true) &&
    activeOrganization?.name
      ? activeOrganization.name
      : "Lyric Lens";
  const current = [
    ...navigationGroups.flatMap((group) => group.items),
    ...secondaryNavigation,
    { ...liveNav, name: "Live" },
    { href: "/profile", name: "Profile" },
  ].find((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  );
  const title = editor
    ? creatingSong
      ? "Add Song"
      : "Edit Song"
    : (current?.name ?? "Lyric Lens");
  const active = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <header
      className="mobile-app-header flex shrink-0 items-center gap-2 border-b bg-background px-4 pb-2 pt-2 md:hidden"
      style={{ paddingTop: "max(8px,env(safe-area-inset-top))" }}
    >
      {editor ? (
        <>
          <Link
            data-snow-cap={getSnowCapPlacement()}
            to={returnTo}
            aria-label="Back to Song Library"
            className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-accent"
          >
            <ArrowLeft className="size-5" />
          </Link>
          <p className="min-w-0 flex-1 truncate text-lg font-bold">{title}</p>
        </>
      ) : (
        <>
          <Link
            data-snow-cap={getSnowCapPlacement()}
            to="/songs"
            className="flex min-w-0 items-center gap-2"
            aria-label="Lyric Lens song library"
          >
            {activeOrganization?.logoUrl ? (
              <img
                src={activeOrganization.logoUrl}
                alt=""
                className="size-7 shrink-0 object-contain"
              />
            ) : (
              <Eye className="size-7 shrink-0 text-primary" />
            )}
            <span className="max-w-36 truncate text-base font-bold">
              {brand}
            </span>
          </Link>
          <span className="mx-1 h-5 border-l" />
          <p className="min-w-0 flex-1 truncate text-sm font-semibold">
            {title}
          </p>
        </>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          aria-label="Open navigation menu"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <UserRound className="size-5" />
        </SheetTrigger>
        <SheetContent
          side="right"
          className="mobile-viewport-drawer flex h-[var(--app-viewport-height,100dvh)] w-[min(320px,calc(100vw-24px))] flex-col gap-0 overflow-y-auto p-0 [&>button]:size-11"
          style={{
            paddingTop: "env(safe-area-inset-top)",
            paddingBottom: "env(safe-area-inset-bottom)",
          }}
        >
          <SheetHeader className="border-b p-4 pr-14">
            <SheetTitle className="text-base">{brand}</SheetTitle>
            <SheetDescription className="truncate text-xs">
              {user?.displayName ?? "Account"}
            </SheetDescription>
          </SheetHeader>
          <nav aria-label="Mobile navigation" className="flex-1 space-y-3 p-3">
            {navigationGroups.map((group) => (
              <div key={group.label}>
                <p className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </p>
                {group.items.map((item) => (
                  <Link
                    data-snow-cap={getSnowCapPlacement()}
                    key={item.href}
                    to={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active(item.href) ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium",
                      active(item.href)
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-accent",
                    )}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {item.name}
                  </Link>
                ))}
              </div>
            ))}
            <Link
              data-snow-cap={getSnowCapPlacement()}
              to={liveNav.href}
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-lg bg-primary/10 px-3 text-sm font-semibold text-primary"
            >
              <Play className="size-4" />
              Open Live Mode
            </Link>
            <div className="border-t pt-2">
              {secondaryNavigation.map((item) => (
                <Link
                  data-snow-cap={getSnowCapPlacement()}
                  key={item.href}
                  to={item.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-accent"
                >
                  <item.icon className="size-4" />
                  {item.name}
                </Link>
              ))}
            </div>
          </nav>
          <div className="space-y-2 border-t p-3">
            {organizations.length > 1 && (
              <Select
                value={activeOrganizationId ?? undefined}
                onValueChange={setActiveOrganizationId}
              >
                <SelectTrigger
                  aria-label="Organization"
                  className="h-11 w-full text-base"
                >
                  <SelectValue placeholder="Organization" />
                </SelectTrigger>
                <SelectContent>
                  {organizations.map((org) => (
                    <SelectItem key={org.id} value={org.id}>
                      {org.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Link
              data-snow-cap={getSnowCapPlacement()}
              to="/profile"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-accent"
            >
              <UserRound className="size-4" />
              Profile
            </Link>
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              {theme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </Button>
            <Button
              variant="ghost"
              className="min-h-11 w-full justify-start text-destructive"
              onClick={() => void logout()}
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
