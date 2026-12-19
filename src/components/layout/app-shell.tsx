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
  UserRound,
  Wrench,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { demoLoginAction, logoutAction } from "@/app/actions/auth";
import type { Role } from "@/lib/domain";

const demoRoles = [{ role: "STUDENT" as const, label: "Student", icon: GraduationCap }];

const pageTitles: Record<string, string> = {
  "/student": "My reports",
  "/admin": "Issue queue",
  "/admin/maintenance-workers": "Maintenance workers",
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
    { href: "/admin/maintenance-workers", label: "Maintenance workers", icon: Wrench },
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

const activeItem =
  "bg-rail/10 text-rail shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]";
const idleItem = "text-rail-muted hover:bg-rail/5 hover:text-rail";

export function AppShell({
  user,
  unreadCount = 0,
  children,
}: {
  user: { name: string; email: string; role: Role; departmentName?: string | null };
  unreadCount?: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const initials = user.name
    .split(" ")
    .map((part) => part[0])
    .join("");

  function renderSidebar(mini: boolean, scope: string) {
    return (
      <div className="relative flex h-full flex-col overflow-hidden bg-evergreen text-rail">
        <div
          className={`flex h-16 shrink-0 items-center border-b border-rail/10 ${
            mini ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <Brand compact={mini} />
          <button
            type="button"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-rail-muted transition-colors duration-150 hover:bg-rail/10 hover:text-rail lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {!mini ? (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-rail-muted/80">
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
                className={`relative isolate mb-1 flex min-h-11 items-center gap-3 rounded-full px-3 text-[14px] transition-colors duration-150 ${
                  active ? "text-rail" : idleItem
                } ${mini ? "justify-center px-0" : ""}`}
              >
                {active ? (
                  <motion.span
                    layoutId={`nav-active-${scope}`}
                    className="absolute inset-0 -z-10 rounded-full bg-rail/10 shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]"
                    transition={{ type: "spring", stiffness: 480, damping: 38 }}
                    aria-hidden
                  />
                ) : null}
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {mini ? null : item.label}
                {active && !mini ? (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-rail" aria-hidden />
                ) : null}
              </Link>
            );
          })}

          <div className={mini ? "my-4 flex justify-center" : "my-4 px-3"}>
            <span className="block h-px w-8 bg-rail/15" aria-hidden />
          </div>
          {!mini ? (
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-rail-muted/80">
              Account
            </p>
          ) : null}
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            aria-current={pathname === "/profile" ? "page" : undefined}
            aria-label={mini ? "My profile" : undefined}
            title={mini ? "My profile" : undefined}
            className={`relative isolate mb-1 flex min-h-11 items-center gap-3 rounded-full px-3 text-[14px] transition-colors duration-150 ${
              pathname === "/profile" ? "text-rail" : idleItem
            } ${mini ? "justify-center px-0" : ""}`}
          >
            {pathname === "/profile" ? (
              <motion.span
                layoutId={`nav-active-${scope}`}
                className="absolute inset-0 -z-10 rounded-full bg-rail/10 shadow-[inset_0_0_0_1px_rgba(255,255,255,.06)]"
                transition={{ type: "spring", stiffness: 480, damping: 38 }}
                aria-hidden
              />
            ) : null}
            <UserRound className="h-4 w-4 shrink-0" aria-hidden />
            {mini ? null : "My profile"}
            {pathname === "/profile" && !mini ? (
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-rail" aria-hidden />
            ) : null}
          </Link>

          {user.role !== "MAINTENANCE" ? (
            <>
              {!mini ? (
                <p className="px-3 pb-2 pt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-rail-muted/80">
                  Switch demo role
                </p>
              ) : null}
              {demoRoles.map((role) => {
                const Icon = role.icon;
                const active = role.role === user.role;
                return (
                  <form key={role.role} action={demoLoginAction}>
                    <input type="hidden" name="role" value={role.role} />
                    <button
                      type="submit"
                      aria-label={mini ? `Sign in as ${role.label}` : undefined}
                      title={mini ? `Sign in as ${role.label}` : undefined}
                      className={`mb-1 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-left text-[13px] font-medium transition-colors duration-150 ${
                        active ? activeItem : idleItem
                      } ${mini ? "justify-center px-0" : ""}`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />
                      {mini ? null : role.label}
                      {active && !mini ? (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-rail" aria-hidden />
                      ) : null}
                    </button>
                  </form>
                );
              })}
            </>
          ) : null}
        </nav>

        <div className="shrink-0 border-t border-rail/10 p-3">
          <div className={`flex items-center gap-3 ${mini ? "justify-center px-0" : "px-1"}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rail/10 font-mono text-[11px] font-semibold text-rail ring-1 ring-white/10">
              {initials}
            </span>
            {mini ? null : (
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-semibold text-rail">{user.name}</span>
                <span className="block truncate text-[10px] text-rail-muted">{user.email}</span>
              </span>
            )}
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label={mini ? "Sign out" : undefined}
              title={mini ? "Sign out" : undefined}
              className={`mt-2 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-full px-3 text-[13px] text-rail-muted transition-colors duration-150 hover:bg-rail/5 hover:text-rail ${
                mini ? "justify-center px-0" : ""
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
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-3 left-3 z-40 hidden overflow-hidden rounded-[26px] shadow-[0_28px_60px_-26px_rgba(0,0,0,.55)] ring-1 ring-white/10 transition-[width] duration-200 ease-out lg:block ${
          collapsed ? "w-[72px]" : "w-[248px]"
        }`}
      >
        {renderSidebar(collapsed, "desktop")}
      </aside>

      <AnimatePresence>
        {open ? (
          <motion.div
            key="mobile-nav"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 lg:hidden"
          >
            <button
              type="button"
              className="absolute inset-0 bg-scrim/60 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-label="Close navigation overlay"
            />
            <motion.aside
              initial={{ x: -28 }}
              animate={{ x: 0 }}
              exit={{ x: -28 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-3 left-3 w-[264px] overflow-hidden rounded-[26px] shadow-[0_28px_60px_-20px_rgba(0,0,0,.6)]"
            >
              {renderSidebar(false, "mobile")}
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div
        className={`min-h-screen transition-[padding] duration-200 ease-out ${
          collapsed ? "lg:pl-[100px]" : "lg:pl-[276px]"
        }`}
      >
        <header className="sticky top-3 z-30 mx-3 mt-3 flex h-14 items-center gap-2 rounded-full border border-line bg-paper/70 px-3 shadow-[var(--cp-shadow)] backdrop-blur-xl sm:mx-5 lg:mx-6">
          <button
            type="button"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-line bg-paper/60 text-forest transition-colors duration-150 hover:bg-paper lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="hidden h-10 w-10 cursor-pointer items-center justify-center rounded-full text-moss transition-colors duration-150 hover:bg-sage/60 hover:text-forest lg:flex"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
          >
            {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
          </button>
          <div className="min-w-0 flex-1 px-1">
            <p className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-moss sm:block">
              Workspace <span className="px-1 text-line">/</span> {pageTitle(pathname)}
            </p>
            <p className="truncate text-sm font-semibold text-forest">{pageTitle(pathname)}</p>
          </div>
          <ThemeToggle />
          <span className="hidden items-center gap-2 rounded-full border border-line bg-paper/50 px-3 py-1.5 sm:inline-flex">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-forest" aria-hidden />
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-soft">
              Live database
            </span>
          </span>
          <Link
            href="/notifications"
            aria-label={
              unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
            }
            className="relative flex h-11 w-11 items-center justify-center rounded-full text-moss transition-colors duration-150 hover:bg-sage/60 hover:text-forest"
          >
            <Bell className="h-5 w-5" aria-hidden />
            {unreadCount > 0 ? (
              <span key={unreadCount} className="cp-pop absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-pulse px-1 font-mono text-[9px] font-bold text-paper">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : null}
          </Link>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest font-mono text-[11px] font-semibold text-paper">
            {initials}
          </span>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-12 pt-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
