"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationMeta {
  count: number | null;
  totalPages: number | null;
  hasNext: boolean | null;
  hasPrev: boolean | null;
}

export function extractPaginationMeta(res: {
  count?: number;
  total_pages?: number;
  next_page?: number | string | null;
  previous_page?: number | string | null;
}): PaginationMeta {
  return {
    count: typeof res.count === "number" ? res.count : null,
    totalPages: typeof res.total_pages === "number" ? res.total_pages : null,
    hasNext: res.next_page !== undefined ? Boolean(res.next_page) : null,
    hasPrev: res.previous_page !== undefined ? Boolean(res.previous_page) : null,
  };
}

interface PaginationBarProps {
  currentPage: number;
  totalPages: number | null;
  totalCount?: number | null;
  hasNext: boolean | null;
  hasPrev: boolean | null;
  itemCount: number;
  isLoading: boolean;
  onPageChange: (page: number) => void;
}

export default function PaginationBar({
  currentPage,
  totalPages,
  totalCount,
  hasNext,
  hasPrev,
  itemCount,
  isLoading,
  onPageChange,
}: PaginationBarProps) {
  const pageNumbers = useMemo(() => {
    if (!totalPages || totalPages <= 1) return [];
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(
        1,
        "...",
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      );
    } else {
      pages.push(
        1,
        "...",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "...",
        totalPages,
      );
    }
    return pages;
  }, [totalPages, currentPage]);

  const isPrevDisabled = currentPage <= 1 || hasPrev === false || isLoading;
  const isNextDisabled =
    (totalPages !== null && currentPage >= totalPages) ||
    hasNext === false ||
    (itemCount === 0 && currentPage > 1) ||
    isLoading;

  return (
    <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
      <div className="flex items-center gap-2">
        <span>
          Page{" "}
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {currentPage}
          </span>
          {totalPages ? (
            <>
              {" "}
              of{" "}
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                {totalPages}
              </span>
            </>
          ) : null}
        </span>
        {totalCount !== null && totalCount !== undefined && (
          <span className="text-zinc-400 dark:text-zinc-500">
            ({totalCount} total)
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={isPrevDisabled}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Previous</span>
        </button>

        {pageNumbers.length > 0 && (
          <div className="hidden sm:flex items-center gap-1">
            {pageNumbers.map((p, idx) =>
              typeof p === "number" ? (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  disabled={isLoading}
                  className={`min-w-8 h-8 px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    p === currentPage
                      ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-xs"
                      : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800"
                  }`}
                >
                  {p}
                </button>
              ) : (
                <span key={`dots-${idx}`} className="px-1 text-zinc-400 text-xs">
                  ...
                </span>
              ),
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={isNextDisabled}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
