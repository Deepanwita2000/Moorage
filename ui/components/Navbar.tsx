"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Vault,
  User,
  LogOut,
  KeyRound,
  ChevronDown,
  Palette,
} from "lucide-react";
import { api, UserProfile } from "@/lib/api";
import ThemeSwitcher from "./ThemeSwitcher";

export default function Navbar() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isCancelled = false;
    async function loadNavbarProfile() {
      try {
        const res = await api.getMyProfile();
        if (!isCancelled && res.RES && res.data) {
          setProfile(res.data);
        }
      } catch {
        if (!isCancelled && typeof window !== "undefined") {
          const u = localStorage.getItem("username");
          if (u) {
            setProfile({ username: u, email: "", full_name: "" });
          }
        }
      }
    }
    loadNavbarProfile();
    return () => {
      isCancelled = true;
    };
  }, []);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      setIsProfileOpen(false);
      await api.logout();
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    }

    if (isProfileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isProfileOpen]);

  const displayName =
    profile?.full_name?.trim() || profile?.username?.trim() || "";
  const displayEmail = profile?.email?.trim() || "";
  const initials = displayName
    ? displayName
        .split(/\s+/)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  return (
    <header className="h-16 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors">
      {/* Left: Logo */}
      <Link href="/" className="flex items-center gap-3 group">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-zinc-900 to-zinc-700 text-white dark:from-zinc-100 dark:to-zinc-300 dark:text-zinc-900 flex items-center justify-center shadow-sm ring-1 ring-black/5 dark:ring-white/10 transition-transform group-hover:scale-105">
          <Vault className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-none">
              Moorage
            </span>
          </div>
          <span className="text-[11px] text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">
            Document Hub
          </span>
        </div>
      </Link>

      {/* Right: Theme Switcher + Profile Dropdown */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* <ThemeSwitcher /> */}

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            aria-label="User Profile"
            aria-expanded={isProfileOpen}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-zinc-100/90 hover:bg-zinc-200/80 dark:bg-zinc-900 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 transition-colors border border-zinc-200/90 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-400 dark:focus:ring-zinc-600 cursor-pointer"
          >
            <div className="relative flex items-center justify-center w-7 h-7 rounded-full bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 text-[11px] font-semibold">
              {initials || <User className="w-4 h-4" />}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full" />
            </div>
            {displayName && (
              <span className="hidden md:inline text-xs font-medium max-w-28 truncate">
                {displayName}
              </span>
            )}
            <ChevronDown
              className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
                isProfileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Profile Popup Menu */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl py-1.5 z-50">
              {(displayName || displayEmail) && (
                <Link
                  href="/profile"
                  onClick={() => setIsProfileOpen(false)}
                  className="block px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 mb-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-t-xl transition-colors"
                >
                  {displayName && (
                    <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {displayName}
                    </p>
                  )}
                  {displayEmail && (
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {displayEmail}
                    </p>
                  )}
                </Link>
              )}

              <Link
                href="/profile"
                onClick={() => setIsProfileOpen(false)}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors text-left"
              >
                <User className="w-4 h-4 text-zinc-400" />
                <span>My Profile</span>
              </Link>

              <Link
                href="/access-token"
                onClick={() => setIsProfileOpen(false)}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors text-left"
              >
                <KeyRound className="w-4 h-4 text-zinc-400" />
                <span>Access Token</span>
              </Link>

              <div className="my-1.5 px-4 py-2 border-y border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  <Palette className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Theme</span>
                </span>
                <ThemeSwitcher compact />
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
              >
                <LogOut className="w-4 h-4" />
                <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
