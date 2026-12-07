"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  Camera,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  Shield,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/client";

interface AdminNavProps {
  nom: string;
  email: string;
  role: string;
}

export function AdminNav({ nom, email, role }: AdminNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore if env vars missing; still redirect to login
    }
    router.push("/login");
    router.refresh();
  }

  const links = [
    {
      href: "/admin",
      label: "Tableau de Bord",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      href: "/admin/rapports",
      label: "Rapports",
      icon: BarChart3,
      exact: false,
    },
    {
      href: "/admin/depenses",
      label: "Espace Éleveur · Dépenses",
      icon: Camera,
      exact: false,
    },
    {
      href: "/client",
      label: "Boutique",
      icon: ShoppingBag,
      exact: false,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0a]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" href="/" />
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${
              role === "ADMIN"
                ? "border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#f6e29c]"
                : "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
            }`}
          >
            <Shield className="h-3 w-3" />
            {role}
          </span>
        </div>

        <nav className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1">
          {links.map((link) => {
            const active = link.exact
              ? pathname === link.href
              : pathname.startsWith(link.href);
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? "border border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#f6e29c]"
                    : "text-neutral-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden md:block text-right">
            <p className="text-xs font-semibold text-white">{nom}</p>
            <p className="text-[11px] text-neutral-400">{email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E63946]/40 bg-[#E63946]/10 px-3.5 py-1.5 text-xs font-medium text-[#ff9aa2] transition hover:bg-[#E63946]/25 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? "..." : "Déconnexion"}
          </button>
        </div>
      </div>
    </header>
  );
}
