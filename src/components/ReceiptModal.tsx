"use client";

import { ExternalLink, X } from "lucide-react";

interface ReceiptModalProps {
  url: string | null;
  title?: string;
  onClose: () => void;
}

export function ReceiptModal({ url, title, onClose }: ReceiptModalProps) {
  if (!url) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-card-gold relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl p-4 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#f6e29c]">
              Justificatif de dépense
            </h3>
            {title && <p className="text-xs text-neutral-400">{title}</p>}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-medium text-[#f6e29c] hover:bg-[#D4AF37]/20"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Ouvrir
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-neutral-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex max-h-[70vh] items-center justify-center overflow-auto rounded-xl bg-black/60 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={title || "Reçu de dépense"}
            className="max-h-[66vh] w-auto rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}
