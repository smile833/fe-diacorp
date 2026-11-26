"use client";

import Link from "next/link";
import { motion } from "framer-motion";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  href?: string;
}

export function BrandLogo({ size = "md", href = "/" }: BrandLogoProps) {
  const sizes = {
    sm: { box: "h-9 w-9", text: "text-lg", sub: "text-[9px]" },
    md: { box: "h-11 w-11", text: "text-xl sm:text-2xl", sub: "text-[10px]" },
    lg: { box: "h-14 w-14", text: "text-3xl sm:text-4xl", sub: "text-xs" },
  }[size];

  const content = (
    <div className="inline-flex items-center gap-3 group">
      <motion.div
        whileHover={{ rotate: 4, scale: 1.05 }}
        transition={{ type: "spring", stiffness: 320, damping: 20 }}
        className={`${sizes.box} relative flex items-center justify-center rounded-xl border border-[#D4AF37]/60 bg-gradient-to-br from-[#D4AF37]/25 via-[#141414] to-[#0a0a0a] shadow-[0_0_25px_rgba(212,175,55,0.22)]`}
      >
        <svg
          viewBox="0 0 40 40"
          className="h-6 w-6 text-[#D4AF37]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Hexagone futuriste */}
          <path
            d="M20 3L35 11.5V28.5L20 37L5 28.5V11.5L20 3Z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          {/* Épi de mil & crête stylisée */}
          <path
            d="M20 9V31M14 15L20 11L26 15M14 21L20 17L26 21M16 26L20 23L24 26"
            stroke="#f6e29c"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="11" r="2.2" fill="#E63946" />
        </svg>
      </motion.div>

      <div className="flex flex-col">
        <span
          className={`font-display font-bold tracking-wide text-white group-hover:text-[#f6e29c] transition-colors ${sizes.text}`}
        >
          FE-DIA <span className="text-[#D4AF37]">Corp.</span>
        </span>
        <span
          className={`uppercase tracking-[0.26em] text-neutral-400 font-medium ${sizes.sub}`}
        >
          Aviculture &amp; Mil d&apos;Excellence
        </span>
      </div>
    </div>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
