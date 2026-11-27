"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/client";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect") || "";
  const errorParam = searchParams.get("error") || "";

  const [mode, setMode] = useState<"login" | "register">("login");
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(() => {
    if (errorParam === "acces_refuse") {
      return "Accès refusé : cette zone est réservée aux rôles ADMIN ou ELEVEUR.";
    }
    if (errorParam === "supabase_config") {
      return "Configuration Supabase manquante : renseignez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY dans .env.";
    }
    return "";
  });
  const [successMsg, setSuccessMsg] = useState("");

  async function syncProfile(params: {
    email: string;
    nom?: string;
    supabaseId?: string;
  }) {
    const res = await fetch("/api/auth/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Impossible de synchroniser le profil.");
    }
    return data.utilisateur as { role: string; email: string; nom: string };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim().toLowerCase();

      if (mode === "login") {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) {
          throw new Error(
            error.message === "Invalid login credentials"
              ? "Email ou mot de passe incorrect."
              : error.message
          );
        }

        const profile = await syncProfile({
          email: normalizedEmail,
          supabaseId: data.user?.id,
        });

        const isStaff = ["ADMIN", "ELEVEUR"].includes(
          profile.role.toUpperCase()
        );
        const target =
          redirectParam && redirectParam.startsWith("/")
            ? isStaff || !redirectParam.startsWith("/admin")
              ? redirectParam
              : "/client"
            : isStaff
              ? profile.role === "ELEVEUR"
                ? "/admin/depenses"
                : "/admin"
              : "/client";

        router.push(target);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { nom: nom.trim() || normalizedEmail.split("@")[0] },
          },
        });
        if (error) {
          throw new Error(error.message);
        }

        const profile = await syncProfile({
          email: normalizedEmail,
          nom: nom.trim(),
          supabaseId: data.user?.id,
        });

        if (data.session) {
          const isStaff = ["ADMIN", "ELEVEUR"].includes(
            profile.role.toUpperCase()
          );
          setSuccessMsg(
            profile.role === "ADMIN"
              ? "Compte créé avec succès ! Vous êtes le premier utilisateur : rôle ADMIN attribué automatiquement."
              : "Compte créé avec succès ! Redirection en cours..."
          );
          router.push(isStaff ? "/admin" : "/client");
          router.refresh();
        } else {
          setSuccessMsg(
            profile.role === "ADMIN"
              ? "Compte créé (rôle ADMIN attribué). Vérifiez votre boîte mail pour confirmer votre adresse avant de vous connecter."
              : "Compte créé ! Vérifiez votre boîte mail pour confirmer votre adresse puis connectez-vous."
          );
          setMode("login");
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue lors de l'authentification."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0a0a0a] text-neutral-100 flex flex-col justify-between px-4 py-8 sm:px-6">
      {/* Arrière-plan futuriste */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(212,175,55,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,175,55,0.08) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed -top-32 left-1/3 h-96 w-96 rounded-full bg-[#D4AF37]/15 blur-[130px]"
      />
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-0 right-1/4 h-80 w-80 rounded-full bg-[#E63946]/10 blur-[120px]"
      />

      {/* Barre haute */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo size="sm" href="/" />
        <Link
          href="/client"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-[#D4AF37]/60 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour Boutique
        </Link>
      </div>

      {/* Carte principale */}
      <main className="relative z-10 mx-auto my-10 w-full max-w-md">
        <div className="glass-card-gold rounded-3xl p-7 sm:p-9">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37]">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              {mode === "login" ? "Connexion FE-DIA" : "Créer un compte"}
            </h1>
            <p className="mt-1.5 text-sm text-neutral-400">
              {mode === "login"
                ? "Accédez à votre espace Client, Éleveur ou Administrateur."
                : "Inscrivez-vous. Le premier utilisateur devient automatiquement ADMIN."}
            </p>
          </div>

          {/* Onglets Connexion / Inscription */}
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/40 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg("");
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                mode === "login"
                  ? "bg-[#D4AF37] text-black shadow"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <LogIn className="h-4 w-4" />
              Connexion
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setErrorMsg("");
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium transition ${
                mode === "register"
                  ? "bg-[#D4AF37] text-black shadow"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <UserPlus className="h-4 w-4" />
              Inscription
            </button>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#E63946]/50 bg-[#E63946]/15 p-3.5 text-xs text-[#ffb3b8]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E63946]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3.5 text-xs text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label
                  htmlFor="nom"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
                >
                  Nom complet
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                  <input
                    id="nom"
                    type="text"
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex: Moussa Diarra"
                    className="w-full rounded-xl border border-white/15 bg-black/50 py-3 pl-10 pr-4 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-[#D4AF37]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
              >
                Adresse Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@fediacorp.ml"
                  className="w-full rounded-xl border border-white/15 bg-black/50 py-3 pl-10 pr-4 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
              >
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-black/50 py-3 pl-10 pr-4 text-sm text-white placeholder-neutral-500 outline-none transition focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-gold-solid mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Traitement en cours..."
                : mode === "login"
                  ? "Se connecter"
                  : "Créer mon compte"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-neutral-500">
            Accès protégé par Supabase Auth &amp; Contrôle de Rôle (ADMIN /
            ELEVEUR / CLIENT)
          </p>
        </div>
      </main>

      <footer className="relative z-10 text-center text-xs text-neutral-600">
        FE-DIA Corp. — Aviculture &amp; Mil Premium, Bamako
      </footer>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-[#D4AF37]">
          Chargement...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
