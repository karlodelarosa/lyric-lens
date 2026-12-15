import {
  ChristmasSky,
  ChristmasSnow,
  ChristmasStocking,
  useChristmasTheme,
} from "../ChristmasTheme";
import { MobileNavigation } from "./MobileNavigation";
import { navigationGroups, liveNav, secondaryNavigation } from "./navigation";
import { useMobileViewport } from "../../lib/useMobileViewport";
import { Outlet, Link, useLocation, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@frontend/contexts/AuthContext";
import { useOrganization } from "@frontend/contexts/OrganizationContext";
import { useTheme } from "../../contexts/ThemeContext";
import {
  Play,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Eye,
  User,
  LogOut,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { cn } from "../../lib/utils";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "../ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Tooltip, TooltipTrigger, TooltipContent } from "../ui/tooltip";
import { OfflineBanner } from "../OfflineBanner";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function RootLayout() {
  const location = useLocation();
  const christmas = useChristmasTheme();
  const isLive = location.pathname.startsWith("/live");
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const {
    organizations,
    activeOrganization,
    activeOrganizationId,
    setActiveOrganizationId,
  } = useOrganization();
  const { theme, setTheme } = useTheme();
  const shell = useRef<HTMLDivElement>(null);
  useMobileViewport(shell);
  const displayName = user?.displayName ?? "User";
  const initials = getInitials(displayName);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches,
  );
  const [showCollapseHint, setShowCollapseHint] = useState(false);

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  const sidebarTitle =
    (activeOrganization?.showOrgNameInSidebar ?? true) &&
    activeOrganization?.name
      ? activeOrganization.name
      : "Lyric Lens";

  useEffect(() => {
    if (location.pathname.startsWith("/live")) {
      setIsSidebarCollapsed(true);
      setShowCollapseHint(true);
      const timeout = window.setTimeout(() => setShowCollapseHint(false), 2400);
      return () => window.clearTimeout(timeout);
    }
    return undefined;
  }, [location.pathname]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("welcome") !== "1" && params.get("postLogin") !== "1")
      return;
    if (params.get("welcome") === "1")
      toast.success(`Welcome, ${params.get("user") ?? "User"}!`);
    const defaultMobileLanding =
      params.get("postLogin") === "1" &&
      location.pathname === "/" &&
      window.matchMedia("(max-width:767px)").matches;
    params.delete("postLogin");
    params.delete("welcome");
    params.delete("user");
    const nextSearch = params.toString();
    navigate(
      {
        pathname: defaultMobileLanding ? "/songs" : location.pathname,
        search: nextSearch ? `?${nextSearch}` : "",
        hash: location.hash,
      },
      { replace: true },
    );
  }, [location.pathname, location.search, location.hash, navigate]);

  const renderLink = (item: (typeof secondaryNavigation)[number]) => {
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        to={item.href}
        aria-label={item.name}
        aria-current={isActive(item.href) ? "page" : undefined}
        title={isSidebarCollapsed ? item.name : undefined}
        className={cn(
          "flex min-h-9 items-center rounded-lg px-3 py-2 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isSidebarCollapsed ? "justify-center" : "gap-2.5",
          isActive(item.href)
            ? "bg-primary text-primary-foreground shadow-sm"
            : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
        )}
      >
        <Icon className="size-4 shrink-0" />
        {!isSidebarCollapsed && <span>{item.name}</span>}
      </Link>
    );
  };

  return (
    <div
      ref={shell}
      data-christmas={christmas.active ? "true" : undefined}
      data-seasonal-motion={christmas.hidden || isLive ? "off" : "on"}
      className="app-shell flex h-dvh min-w-0 flex-col overflow-hidden bg-background"
    >
      <OfflineBanner />
      <MobileNavigation />
      <div className="flex min-h-0 min-w-0 flex-1">
        <aside
          className={cn(
            "christmas-sidebar relative hidden shrink-0 flex-col border-r bg-card/50 backdrop-blur-sm transition-[width] duration-200 md:flex",
            isSidebarCollapsed ? "w-16" : "w-56",
          )}
        >
          <div
            className={cn(
              "flex shrink-0 items-center border-b",
              isSidebarCollapsed ? "gap-0.5 p-2" : "gap-2 p-3",
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div
                className={cn(
                  "flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground",
                  isSidebarCollapsed ? "size-5" : "size-8",
                )}
              >
                {activeOrganization?.logoUrl ? (
                  <img
                    src={activeOrganization.logoUrl}
                    alt={`${activeOrganization.name} logo`}
                    className="size-full object-contain"
                  />
                ) : (
                  <Eye className={isSidebarCollapsed ? "size-3.5" : "size-5"} />
                )}
              </div>
              {!isSidebarCollapsed && (
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold leading-tight">
                    {sidebarTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Worship Platform
                  </p>
                </div>
              )}
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "relative shrink-0",
                    isSidebarCollapsed ? "size-6" : "size-7",
                  )}
                  aria-label={
                    isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
                  }
                  aria-expanded={!isSidebarCollapsed}
                  onClick={() => {
                    setIsSidebarCollapsed((prev) => !prev);
                    setShowCollapseHint(false);
                  }}
                >
                  {showCollapseHint && (
                    <span
                      aria-hidden="true"
                      className="absolute -inset-1 rounded-full border border-primary/40 motion-safe:animate-ping"
                    />
                  )}
                  {isSidebarCollapsed ? (
                    <PanelLeftOpen className="size-4" />
                  ) : (
                    <PanelLeftClose className="size-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              </TooltipContent>
            </Tooltip>
          </div>
          <nav
            aria-label="Primary navigation"
            className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2 py-3"
          >
            {navigationGroups.map((group, index) => (
              <div
                key={group.label}
                className={cn(index > 0 && "mt-3 border-t pt-3")}
              >
                <p
                  className={cn(
                    "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
                    isSidebarCollapsed && "sr-only",
                  )}
                >
                  {group.label}
                </p>
                <div className="space-y-0.5">{group.items.map(renderLink)}</div>
              </div>
            ))}
            <div className="mt-3 border-t pt-3">
              <p
                className={cn(
                  "px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
                  isSidebarCollapsed && "sr-only",
                )}
              >
                Present
              </p>
              <Link
                to={liveNav.href}
                aria-label="Open Live Mode"
                title={isSidebarCollapsed ? "Open Live Mode" : undefined}
                aria-current={isActive(liveNav.href) ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center rounded-xl bg-primary px-3 py-2 text-[13px] font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isSidebarCollapsed ? "justify-center" : "gap-2",
                  isActive(liveNav.href) &&
                    "ring-2 ring-primary/40 ring-offset-2 ring-offset-background",
                )}
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-white/20">
                  <Play className="size-3.5 fill-current" />
                </span>
                {!isSidebarCollapsed && <span>Open Live Mode</span>}
              </Link>
            </div>
            <div className="mt-auto pt-4">
              <div className="space-y-0.5 border-t pt-3">
                {secondaryNavigation.map(renderLink)}
              </div>
            </div>
          </nav>
          {organizations.length > 1 && !isSidebarCollapsed && (
            <div className="shrink-0 px-3 pb-2">
              <Select
                value={activeOrganizationId ?? undefined}
                onValueChange={setActiveOrganizationId}
              >
                <SelectTrigger
                  aria-label="Organization"
                  className="h-8 w-full text-xs"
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
            </div>
          )}
          <div
            className={cn(
              "relative flex shrink-0 gap-2 border-t p-2",
              isSidebarCollapsed ? "flex-col items-center" : "items-center",
            )}
          >
            {christmas.active && <ChristmasStocking />}
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Account"
                className={cn(
                  "flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border px-2 py-1.5 text-xs font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isSidebarCollapsed && "w-full justify-center",
                )}
              >
                <Avatar className="size-6 shrink-0">
                  <AvatarFallback className="text-[10px]">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                {!isSidebarCollapsed && (
                  <span className="truncate">{displayName}</span>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align={isSidebarCollapsed ? "center" : "start"}
                side="top"
                className="w-44"
              >
                <DropdownMenuLabel>Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate("/profile")}>
                  <User className="size-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => logout()}
                >
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9 shrink-0"
                  aria-label={
                    theme === "dark"
                      ? "Switch to light mode"
                      : "Switch to dark mode"
                  }
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                >
                  {theme === "dark" ? (
                    <Sun className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"}
              </TooltipContent>
            </Tooltip>
          </div>
        </aside>
        <main
          className={cn(
            "christmas-main relative isolate min-h-0 min-w-0 flex-1 overflow-auto",
            !location.pathname.startsWith("/live") &&
              "lg:mx-auto lg:max-w-[1500px]",
          )}
        >
          {christmas.active && !isLive && <ChristmasSnow />}
          {christmas.active && !isLive && <ChristmasSky />}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
