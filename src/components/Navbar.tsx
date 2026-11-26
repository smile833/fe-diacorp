"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, ShoppingBag, Home } from "lucide-react";
import { BrandLogo } from "./BrandLogo";

interface NavbarProps {
  rightSlot?: React.ReactNode;
}

export function Navbar({ rightSlot }: NavbarProps) {
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Accueil", icon: Home },
    { href: "/client", label: "Espace Client", icon: ShoppingBag },
    { href: "/admin", label: "Espace Admin", icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0a]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandLogo size="sm" href="/" />

        <nav className="hidden md:flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] p-1">
          {navLinks.map((link) => {
            const isActive =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium tracking-wide transition-all ${
                  isActive
                    ? "border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#f6e29c] shadow-[0_0_16px_rgba(212,175,55,0.2)]"
                    : "text-neutral-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="flex md:hidden items-center gap-1.5">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-label={link.label}
                  className={`flex items-center justify-center rounded-lg p-2 text-xs transition ${
                    isActive
                      ? "border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#f6e29c]"
                      : "border border-white/10 bg-white/5 text-neutral-300"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </Link>
              );
            })}
          </div>
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
