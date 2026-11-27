"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bird,
  LogIn,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Smartphone,
  Wheat,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a0a] text-neutral-100">
      {/* Lignes géométriques futuristes en arrière-plan */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(212,175,55,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.08) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "radial-gradient(ellipse at center, black 35%, transparent 80%)",
        }}
      />

      {/* Orbes lumineux */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#D4AF37]/15 blur-[130px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-10 right-1/5 h-80 w-80 rounded-full bg-[#E63946]/10 blur-[120px]"
      />

      {/* En-tête */}
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <BrandLogo size="md" href="/" />

        <div className="flex items-center gap-3">
          <Link
            href="/client"
            className="btn-gold hidden sm:inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium"
          >
            <ShoppingBag className="h-4 w-4" />
            Espace Client
          </Link>
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-2.5 text-sm font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20"
          >
            <LogIn className="h-4 w-4" />
            Connexion
          </Link>
          <Link
            href="/admin"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-neutral-200 backdrop-blur-md transition hover:border-[#D4AF37]/60 hover:text-white"
          >
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            Espace Admin
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto max-w-7xl px-6 pb-24 pt-10 lg:pt-16">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <motion.div
              initial="hidden"
              animate="visible"
              custom={0}
              variants={fadeUp}
              className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-1.5 text-xs font-medium tracking-widest uppercase text-[#f6e29c]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              Plateforme Agro-Tech Premium • 2026
            </motion.div>

            <motion.h1
              initial="hidden"
              animate="visible"
              custom={0.1}
              variants={fadeUp}
              className="font-display text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-6xl lg:text-7xl"
            >
              L&apos;Excellence du{" "}
              <span className="bg-gradient-to-r from-[#f6e29c] via-[#D4AF37] to-[#b5891b] bg-clip-text text-transparent">
                Poulet Fermier
              </span>{" "}
              &amp; du{" "}
              <span className="bg-gradient-to-r from-[#f6e29c] via-[#D4AF37] to-[#b5891b] bg-clip-text text-transparent">
                Mil Sélectionné
              </span>
            </motion.h1>

            <motion.p
              initial="hidden"
              animate="visible"
              custom={0.2}
              variants={fadeUp}
              className="mt-6 max-w-2xl text-base leading-relaxed text-neutral-300 sm:text-lg"
            >
              Bienvenue chez <strong className="text-white">FE-DIA Corp.</strong>
              . Commandez nos volailles élevées sous haute biosécurité et nos
              lots de mil purifiés en quelques clics avec paiement Mobile Money,
              ou pilotez l&apos;exploitation depuis le centre de contrôle
              administrateur.
            </motion.p>

            {/* Boutons principaux */}
            <motion.div
              initial="hidden"
              animate="visible"
              custom={0.3}
              variants={fadeUp}
              className="mt-10 flex flex-wrap items-center gap-4"
            >
              <Link
                href="/client"
                className="btn-gold-solid inline-flex items-center gap-3 rounded-2xl px-7 py-4 text-base shadow-[0_0_35px_rgba(212,175,55,0.3)]"
              >
                <ShoppingBag className="h-5 w-5" />
                Accéder à l&apos;Espace Client
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/admin"
                className="btn-gold inline-flex items-center gap-3 rounded-2xl px-7 py-4 text-base font-medium"
              >
                <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
                Ouvrir l&apos;Espace Admin
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            {/* Indicateurs de confiance */}
            <motion.div
              initial="hidden"
              animate="visible"
              custom={0.4}
              variants={fadeUp}
              className="mt-12 grid grid-cols-3 gap-4 border-t border-white/10 pt-8 max-w-xl"
            >
              <div>
                <p className="font-display text-2xl font-bold text-[#f6e29c]">
                  100%
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Traçabilité Ferme &amp; Récolte
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-white">
                  Sac / Kg
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Conditionnement Mil Flexible
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-[#E63946]">
                  Live
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  Alertes Stock &amp; Mortalité
                </p>
              </div>
            </motion.div>
          </div>

          {/* Carte futuriste droite */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.2 }}
            className="lg:col-span-5"
          >
            <div className="glass-card-gold relative rounded-3xl p-6 sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
                  Écosystème FE-DIA
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E63946]/40 bg-[#E63946]/15 px-3 py-1 text-[11px] font-medium text-[#ff9aa2]">
                  <span className="h-2 w-2 rounded-full bg-[#E63946] animate-pulse" />
                  Système Actif
                </span>
              </div>

              <div className="space-y-4">
                <div className="glass-card rounded-2xl p-4 transition hover:border-[#D4AF37]/40">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#f6e29c]">
                      <Bird className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        Pôle Aviculture Premium
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                        Poulets de chair royaux, fermiers bio et fumés avec
                        suivi sanitaire et contrôle de mortalité en temps réel.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-4 transition hover:border-[#D4AF37]/40">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#f6e29c]">
                      <Wheat className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        Pôle Céréales &amp; Mil Purifié
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                        Mil rouge Souna, mil blanc décortiqué et farine fine.
                        Conversion dynamique Sac ↔ Kilogrammes intégrée.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-4 transition hover:border-[#D4AF37]/40">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#f6e29c]">
                      <Smartphone className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        Checkout Mobile Money Instantané
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                        Réglez par Orange Money, Wave ou MTN MoMo et validez
                        votre référence de transaction directement en ligne.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-neutral-400">
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-[#D4AF37]" />
                  Qualité Certifiée FE-DIA Corp.
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#f6e29c]">
                  <BarChart3 className="h-4 w-4 text-[#D4AF37]" />
                  Pilotage Supabase + Prisma
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
