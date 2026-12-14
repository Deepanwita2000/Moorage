"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderGit2, Settings, KeyRound, UserPlus } from "lucide-react";
import { useIsAdmin } from "@/lib/useIsAdmin";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Repositories",
    icon: FolderGit2,
    match: (path: string) =>
      path === "/" || path.startsWith("/repositories"),
  },
  {
    href: "/access-token",
    label: "Access Token",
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
    label: "Profile Settings",
    icon: Settings,
    match: (path: string) => path.startsWith("/profile"),
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const isAdmin = useIsAdmin();
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="hidden md:flex w-64 border-r border-zinc-200/80 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xs p-4 flex-col justify-between shrink-0 min-h-[calc(100vh-4rem)] transition-colors">
      <div className="space-y-6">
        <div>
          <p className="px-3 mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Workspace
          </p>
          <nav className="space-y-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.match(pathname);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-xl transition-all ${
                    isActive
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-xs"
                      : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/80 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-900"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? "text-white dark:text-zinc-900"
                        : "text-zinc-400 dark:text-zinc-500"
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </aside>
  );
}
