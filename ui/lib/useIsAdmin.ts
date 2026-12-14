"use client";

import { useSyncExternalStore } from "react";
import { getIsAdmin, subscribeAuthChange } from "./api";

export function useIsAdmin(): boolean {
  return useSyncExternalStore(
    subscribeAuthChange,
    getIsAdmin,
    () => false,
  );
}
