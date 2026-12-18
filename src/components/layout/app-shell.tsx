"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Bell,
  CirclePlus,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Undo2,
  UserRound,
  Wrench,
  X,
} from "lucide-react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { logoutAction, previewDemoAction, returnToAccountAction } from "@/app/actions/auth";
import type { Role } from "@/lib/domain";

const demoRoles = [
  { role: "STUDENT" as const, label: "Student", icon: GraduationCap },
  { role: "ADMIN" as const, label: "Administrator", icon: ShieldCheck },
  { role: "MAINTENANCE" as const, label: "Maintenance", icon: Wrench },
];

const pageTitles: Record<string, string> = {
  "/student": "My reports",
  "/admin": "Issue queue",
  "/staff": "Work queue",
  "/dashboard": "Workspace",
  "/profile": "My profile",
  "/map": "Campus map",
  "/lost-found": "Lost & found",
  "/report": "Report an issue",
  "/notifications": "Notifications",
};

function pageTitle(pathname: string) {
  if (pathname.startsWith("/issues/")) return "Issue detail";
  return pageTitles[pathname] ?? "CampusPulse AI";
}

const navByRole: Record<Role, { href: string; label: string; icon: typeof Compass }[]> = {
  STUDENT: [
    { href: "/student", label: "My reports", icon: LayoutDashboard },
    { href: "/report", label: "Report an issue", icon: CirclePlus },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/map", label: "Campus map", icon: MapPinned },
    { href: "/lost-found", label: "Lost & found", icon: Compass },
  ],
  ADMIN: [
    { href: "/admin", label: "Issue queue", icon: LayoutDashboard },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/map", label: "Campus map", icon: MapPinned },
    { href: "/lost-found", label: "Lost & found", icon: Compass },
  ],
  MAINTENANCE: [
    { href: "/staff", label: "Work queue", icon: LayoutDashboard },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/map", label: "Campus map", icon: MapPinned },
  ],
};

export function AppShell({
  user,
  unreadCount = 0,
  demoEnabled = false,
  demoSession = false,
  canReturnToAccount = false,
  children,
}: {
  user: { name: string; email: string; role: Role; departmentName?: string | null };
  unreadCount?: number;
  demoEnabled?: boolean;
  demoSession?: boolean;
  canReturnToAccount?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("");

  function renderSidebar(mini: boolean) {
    return (
      <div className="relative flex h-full flex-col overflow-hidden bg-evergreen text-rail">
        <span className="absolute inset-x-0 top-0 h-0.5 bg-pulse" aria-hidden />
        <div
          className={`flex h-16 shrink-0 items-center border-b border-paper/10 ${
            mini ? "justify-center px-2" : "justify-between px-5"
          }`}
        >
          <Brand compact={mini} />
          <button
            type="button"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded text-rail-muted transition-colors duration-150 hover:bg-paper/10 hover:text-rail lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Main navigation">
          {!mini ? (
            <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-rail-muted">
              Workspace
            </p>
          ) : null}
          {navByRole[user.role].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                aria-label={mini ? item.label : undefined}
                title={mini ? item.label : undefined}
                className={`relative mb-1 flex min-h-11 items-center gap-3 rounded-[4px] px-3 text-[14px] transition-colors duration-150 ${
                  active ? "bg-paper/10 text-rail" : "text-rail-muted hover:bg-paper/5 hover:text-rail"
                } ${mini ? "justify-center px-0" : ""}`}
              >
                {active ? (
                  <span className="absolute bottom-1.5 left-0 top-1.5 w-0.5 bg-pulse" aria-hidden />
                ) : null}
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {mini ? null : item.label}
              </Link>
            );
          })}

          <div className={mini ? "my-4 flex justify-center" : "my-5 px-3"}>
            <span className="block h-px w-8 bg-paper/15" aria-hidden />
          </div>
          {!mini ? (
            <p className="px-3 pb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-rail-muted">
              Account
            </p>
          ) : null}
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            aria-current={pathname === "/profile" ? "page" : undefined}
            aria-label={mini ? "My profile" : undefined}
            title={mini ? "My profile" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-[4px] px-3 text-[14px] transition-colors duration-150 ${
              pathname === "/profile"
                ? "bg-paper/10 text-rail"
                : "text-rail-muted hover:bg-paper/5 hover:text-rail"
            } ${mini ? "justify-center px-0" : ""}`}
          >
            <UserRound className="h-4 w-4 shrink-0" aria-hidden />
            {mini ? null : "My profile"}
          </Link>

          {(demoEnabled || canReturnToAccount) && (
            <>
              {!mini ? (
                <p className="px-3 pb-2 pt-8 font-mono text-[10px] uppercase tracking-[0.18em] text-rail-muted">
                  Demo preview
                </p>
              ) : null}
              {canReturnToAccount ? (
                <form action={returnToAccountAction}>
                  <button
                    type="submit"
                    aria-label={mini ? "Back to my account" : undefined}
                    title={mini ? "Back to my account" : undefined}
                    className={`mb-1 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[4px] px-3 text-left text-[13px] text-rail-accent transition-colors duration-150 hover:bg-paper/5 hover:text-rail ${
                      mini ? "justify-center px-0" : ""
                    }`}
                  >
                    <Undo2 className="h-4 w-4 shrink-0" aria-hidden />
                    {mini ? null : "Back to my account"}
                  </button>
                </form>
              ) : null}
              {demoEnabled
                ? demoRoles.map((role) => {
                    const Icon = role.icon;
                    const active = demoSession && role.role === user.role;
                    return (
                      <form key={role.role} action={previewDemoAction}>
                        <input type="hidden" name="role" value={role.role} />
                        <button
                          type="submit"
                          aria-label={mini ? `Preview as ${role.label}` : undefined}
                          title={mini ? `Preview as ${role.label}` : undefined}
                          className={`mb-1 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[4px] px-3 text-left text-[13px] transition-colors duration-150 ${
                            active ? "bg-pulse/15 text-rail-accent" : "text-rail-muted hover:bg-paper/5 hover:text-rail"
                          } ${mini ? "justify-center px-0" : ""}`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden />
                          {mini ? null : role.label}
                        </button>
                      </form>
                    );
                  })
                : null}
            </>
          )}
        </nav>

        <div className="shrink-0 border-t border-paper/10 p-4">
          <div className={`flex items-center gap-3 ${mini ? "justify-center" : ""}`}>
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rail-muted/30 bg-paper/10 font-mono text-[11px] font-semibold text-rail-accent"
              title={demoSession ? "Demo session" : undefined}
            >
              {initials}
            </span>
            {mini ? null : (
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-rail">{user.name}</span>
                <span className="block truncate font-mono text-[10px] text-rail-muted">{user.email}</span>
                {demoSession ? (
                  <span className="mt-1 inline-flex rounded-[3px] border border-pulse/50 bg-pulse/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-rail-accent">
                    Demo session
                  </span>
                ) : null}
              </span>
            )}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label={mini ? "Sign out" : undefined}
              title={mini ? "Sign out" : undefined}
              className={`mt-3 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[4px] px-2 text-[13px] text-rail-muted transition-colors duration-150 hover:bg-paper/5 hover:text-rail ${
                mini ? "justify-center" : ""
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden />
              {mini ? null : "Sign out"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden transition-[width] duration-150 ease-out lg:block ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {renderSidebar(collapsed)}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-scrim/70"
            onClick={() => setOpen(false)}
            aria-label="Close navigation overlay"
          />
          <aside className="absolute inset-y-0 left-0 w-[272px] shadow-xl">{renderSidebar(false)}</aside>
        </div>
      ) : null}

      <div className={`transition-[padding] duration-150 ease-out ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-ivory/95 px-4 backdrop-blur-sm sm:px-6">
          <button
            type="button"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-[4px] border border-line bg-paper text-forest transition-colors duration-150 hover:bg-sage/40 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="hidden h-11 w-11 cursor-pointer items-center justify-center rounded-[4px] text-moss transition-colors duration-150 hover:bg-sage/50 hover:text-forest lg:flex"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
          >
            {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-moss">
              Workspace <span className="px-1 text-line">/</span> {pageTitle(pathname)}
            </p>
            <p className="truncate text-sm font-semibold text-forest">{pageTitle(pathname)}</p>
          </div>
          <ThemeToggle />
          <span className="hidden items-center gap-2 rounded-full border border-line bg-paper px-3 py-1 sm:inline-flex">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-pulse" aria-hidden />
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
              Live database
            </span>
          </span>
          <Link
            href="/notifications"
            aria-label={
              unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
            }
            className="relative flex h-11 w-11 items-center justify-center rounded-[4px] text-moss transition-colors duration-150 hover:bg-sage/50 hover:text-forest"
          >
            <Bell className="h-5 w-5" aria-hidden />
            {unreadCount > 0 ? (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pulse px-1 font-mono text-[9px] font-bold text-evergreen">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-sage/50 font-mono text-[11px] font-semibold text-forest">
            {initials}
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
