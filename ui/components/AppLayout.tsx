"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderGit2, KeyRound, Settings, UserPlus } from "lucide-react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import ThemeSwitcher from "./ThemeSwitcher";
import { useIsAdmin } from "@/lib/useIsAdmin";

const MOBILE_NAV_ITEMS = [
  {
    href: "/",
    label: "Repositories",
    icon: FolderGit2,
    match: (path: string) =>
      path === "/" || path.startsWith("/repositories"),
  },
  {
    href: "/access-token",
    label: "Tokens",
    icon: KeyRound,
    match: (path: string) => path.startsWith("/access-token"),
  },
  {
    href: "/add-new-user",
    label: "Users",
    icon: UserPlus,
    adminOnly: true,
    match: (path: string) => path.startsWith("/add-new-user"),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: Settings,
    match: (path: string) => path.startsWith("/profile"),
  },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  const isAuthPage = pathname === "/login";
  const visibleMobileNavItems = MOBILE_NAV_ITEMS.filter(
    (item) => !item.adminOnly || isAdmin,
  );

  if (isAuthPage) {
    return (
      <main className="relative flex-1 flex flex-col min-h-screen">
        <div className="fixed top-4 right-4 z-40">
          <ThemeSwitcher />
        </div>
        {children}
      </main>
    );
  }

  return (
    <>
      <Navbar />

      {/* Mobile Navigation Strip */}
      <nav className="md:hidden border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/80 dark:bg-zinc-950/80 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
        {visibleMobileNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.match(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Main Content Area with Sidebar */}
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto bg-slate-50/80 dark:bg-zinc-950 transition-colors">
          {children}
        </main>
      </div>
    </>
  );
}
