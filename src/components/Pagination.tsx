"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = "élément(s)",
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems <= pageSize) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  const pages: number[] = [];
  for (let i = 1; i <= totalPages; i += 1) {
    if (
      i === 1 ||
      i === totalPages ||
      (i >= safePage - 1 && i <= safePage + 1)
    ) {
      pages.push(i);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-6 py-4 text-xs">
      <p className="text-neutral-400">
        Affichage <span className="font-semibold text-white">{start}–{end}</span>{" "}
        sur <span className="font-semibold text-[#f6e29c]">{totalItems}</span>{" "}
        {itemLabel}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label="Page précédente"
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-neutral-300 transition hover:border-[#D4AF37]/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Précédent
        </button>

        {pages.map((page, index) => {
          const prev = pages[index - 1];
          const showEllipsis = prev !== undefined && page - prev > 1;
          return (
            <span key={page} className="inline-flex items-center gap-1.5">
              {showEllipsis && (
                <span className="px-1 text-neutral-500">…</span>
              )}
              <button
                type="button"
                onClick={() => onPageChange(page)}
                className={`min-w-[32px] rounded-lg px-2.5 py-1.5 font-semibold transition ${
                  page === safePage
                    ? "bg-[#D4AF37] text-black shadow-[0_0_12px_rgba(212,175,55,0.35)]"
                    : "border border-white/15 bg-white/5 text-neutral-300 hover:border-[#D4AF37]/50 hover:text-white"
                }`}
              >
                {page}
              </button>
            </span>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label="Page suivante"
          className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-neutral-300 transition hover:border-[#D4AF37]/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Suivant
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
