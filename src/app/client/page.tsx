"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Bird, CircleCheck, ShoppingBag, Wheat, X } from "lucide-react";
import { formatFCFA } from "@/lib/format";

type Produit = {
  id: string;
  nom: string;
  description: string;
  categorie: "POULET" | "MIL";
  prix: number;
  unite: "UNITE" | "SAC_100KG" | "KG";
  stockDisponible: number;
};

type Commande = {
  id: string;
  total: number;
};

type Filtre = "TOUS" | "POULET" | "MIL";

const nomsUnites: Record<Produit["unite"], string> = {
  UNITE: "unité",
  SAC_100KG: "sac de 100 kg",
  KG: "kg",
};

export default function ClientPage() {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [filtre, setFiltre] = useState<Filtre>("TOUS");
  const [produitChoisi, setProduitChoisi] = useState<Produit | null>(null);
  const [quantite, setQuantite] = useState(1);
  const [nomClient, setNomClient] = useState("");
  const [emailClient, setEmailClient] = useState("");
  const [commande, setCommande] = useState<Commande | null>(null);
  const [reference, setReference] = useState("");
  const [referenceEnregistree, setReferenceEnregistree] = useState(false);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [chargementCatalogue, setChargementCatalogue] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/produits", { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Impossible de charger le catalogue.");
        setProduits(data.produits);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setErreur(error instanceof Error ? error.message : "Erreur réseau.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setChargementCatalogue(false);
      });

    return () => controller.abort();
  }, []);

  const produitsFiltres = useMemo(
    () => produits.filter((produit) => filtre === "TOUS" || produit.categorie === filtre),
    [filtre, produits]
  );

  async function commander(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!produitChoisi) return;

    setChargement(true);
    setErreur("");
    try {
      const response = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomClient,
          emailClient,
          produitId: produitChoisi.id,
          quantite,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "La commande n'a pas pu être créée.");
      setCommande(data.commande);
      setProduits((current) =>
        current.map((produit) =>
          produit.id === produitChoisi.id
            ? { ...produit, stockDisponible: produit.stockDisponible - quantite }
            : produit
        )
      );
    } catch (error) {
      setErreur(error instanceof Error ? error.message : "Erreur réseau.");
    } finally {
      setChargement(false);
    }
  }

  async function enregistrerReference(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commande) return;

    setChargement(true);
    setErreur("");
    try {
      const response = await fetch("/api/commandes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commandeId: commande.id,
          referenceMobileMoney: reference,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "La référence n'a pas pu être enregistrée.");
      setReferenceEnregistree(true);
    } catch (error) {
      setErreur(error instanceof Error ? error.message : "Erreur réseau.");
    } finally {
      setChargement(false);
    }
  }

  function fermerModale() {
    setProduitChoisi(null);
    setCommande(null);
    setReference("");
    setReferenceEnregistree(false);
    setErreur("");
  }

  return (
    <main className="min-h-screen px-5 py-8 text-neutral-100 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-12 flex items-center justify-between border-b border-white/10 pb-5">
          <Link href="/" className="font-display text-2xl font-bold text-[#D4AF37]">
            FE-DIA Corp.
          </Link>
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-neutral-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Accueil
          </Link>
        </header>

        <section className="mb-9">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">
            Boutique FE-DIA
          </p>
          <h1 className="font-display text-4xl font-bold sm:text-5xl">Notre catalogue</h1>
          <p className="mt-3 max-w-2xl text-neutral-400">
            Poulets sélectionnés et mil de qualité, disponibles à Bamako.
          </p>
        </section>

        <div className="mb-8 flex flex-wrap gap-3" aria-label="Filtrer les produits">
          {(["TOUS", "POULET", "MIL"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFiltre(option)}
              className={`rounded-full border px-5 py-2 text-sm transition ${
                filtre === option
                  ? "border-[#D4AF37] bg-[#D4AF37] font-semibold text-black"
                  : "border-white/15 text-neutral-300 hover:border-[#D4AF37]/60"
              }`}
            >
              {option === "TOUS" ? "Tous les produits" : option === "POULET" ? "Poulets" : "Mil"}
            </button>
          ))}
        </div>

        {erreur && !produitChoisi && (
          <p role="alert" className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">
            {erreur}
          </p>
        )}

        {chargementCatalogue ? (
          <p className="py-16 text-center text-neutral-400">Chargement du catalogue…</p>
        ) : produitsFiltres.length === 0 ? (
          <p className="py-16 text-center text-neutral-400">Aucun produit disponible dans cette catégorie.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {produitsFiltres.map((produit) => (
              <article key={produit.id} className="glass-card rounded-2xl p-6">
                <div className="mb-5 flex h-36 items-center justify-center rounded-xl bg-black/30 text-[#D4AF37]">
                  {produit.categorie === "POULET" ? (
                    <Bird className="h-14 w-14" strokeWidth={1.2} />
                  ) : (
                    <Wheat className="h-14 w-14" strokeWidth={1.2} />
                  )}
                </div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
                  {produit.categorie === "POULET" ? "Élevage avicole" : "Céréales"}
                </p>
                <h2 className="mt-2 text-xl font-bold">{produit.nom}</h2>
                <p className="mt-2 min-h-10 text-sm text-neutral-400">{produit.description}</p>
                <div className="mt-5 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-xl font-bold text-[#D4AF37]">{formatFCFA(produit.prix)}</p>
                    <p className="mt-1 text-xs text-neutral-500">par {nomsUnites[produit.unite]}</p>
                  </div>
                  <button
                    type="button"
                    disabled={produit.stockDisponible <= 0}
                    onClick={() => {
                      setProduitChoisi(produit);
                      setQuantite(1);
                      setErreur("");
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#E63946] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {produit.stockDisponible > 0 ? "Commander" : "Épuisé"}
                  </button>
                </div>
                <p className="mt-4 text-xs text-neutral-500">Stock : {produit.stockDisponible} {nomsUnites[produit.unite]}</p>
              </article>
            ))}
          </div>
        )}
      </div>

      {produitChoisi && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !chargement) fermerModale();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="commande-titre"
            className="my-auto w-full max-w-lg rounded-2xl border border-white/10 bg-[#151515] p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-sm text-[#D4AF37]">{produitChoisi.nom}</p>
                <h2 id="commande-titre" className="mt-1 font-display text-2xl font-bold">
                  {commande ? "Paiement Mobile Money" : "Finaliser la commande"}
                </h2>
              </div>
              <button
                type="button"
                onClick={fermerModale}
                disabled={chargement}
                aria-label="Fermer"
                className="rounded-lg p-2 text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {commande ? (
              <div>
                <div className="mb-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <p className="flex items-center gap-2 font-semibold text-emerald-300">
                    <CircleCheck className="h-5 w-5" />
                    Commande enregistrée
                  </p>
                  <p className="mt-2 text-sm text-neutral-300">
                    Référence : <span className="font-mono text-white">{commande.id}</span>
                  </p>
                  <p className="mt-1 text-sm text-neutral-300">
                    Total : <span className="font-semibold text-[#D4AF37]">{formatFCFA(commande.total)}</span>
                  </p>
                </div>

                <div className="mb-5 rounded-xl border border-[#D4AF37]/25 bg-[#D4AF37]/5 p-4">
                  <p className="text-sm font-semibold">Numéro de paiement Mobile Money</p>
                  <p className="mt-2 font-mono text-lg text-[#f6e29c]">
                    {process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER?.trim() || "À configurer"}
                  </p>
                  {!process.env.NEXT_PUBLIC_MOBILE_MONEY_NUMBER?.trim() && (
                    <p className="mt-2 text-xs text-amber-200">
                      Ajoutez NEXT_PUBLIC_MOBILE_MONEY_NUMBER dans votre fichier .env.local.
                    </p>
                  )}
                </div>

                {referenceEnregistree ? (
                  <p className="rounded-xl bg-white/5 p-4 text-sm text-emerald-200">
                    Référence de transaction enregistrée. Le paiement sera confirmé par l&apos;administrateur.
                  </p>
                ) : (
                  <form onSubmit={enregistrerReference} className="space-y-4">
                    <label className="block text-sm font-medium" htmlFor="reference">
                      Référence de transaction
                    </label>
                    <input
                      id="reference"
                      required
                      minLength={4}
                      value={reference}
                      onChange={(event) => setReference(event.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#D4AF37]"
                      placeholder="Ex. numéro de transaction"
                    />
                    {erreur && <p role="alert" className="text-sm text-red-300">{erreur}</p>}
                    <button
                      type="submit"
                      disabled={chargement}
                      className="w-full rounded-lg bg-[#D4AF37] px-4 py-3 font-semibold text-black disabled:opacity-50"
                    >
                      {chargement ? "Enregistrement…" : "Envoyer la référence"}
                    </button>
                  </form>
                )}
              </div>
            ) : (
              <form onSubmit={commander} className="space-y-4">
                <label className="block text-sm font-medium" htmlFor="nom-client">Nom complet</label>
                <input
                  id="nom-client"
                  required
                  autoComplete="name"
                  value={nomClient}
                  onChange={(event) => setNomClient(event.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#D4AF37]"
                />
                <label className="block text-sm font-medium" htmlFor="email-client">Adresse e-mail</label>
                <input
                  id="email-client"
                  type="email"
                  required
                  autoComplete="email"
                  value={emailClient}
                  onChange={(event) => setEmailClient(event.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#D4AF37]"
                />
                <label className="block text-sm font-medium" htmlFor="quantite">Quantité ({nomsUnites[produitChoisi.unite]})</label>
                <input
                  id="quantite"
                  type="number"
                  min="0.01"
                  step="any"
                  max={produitChoisi.stockDisponible}
                  required
                  value={quantite}
                  onChange={(event) => setQuantite(Number(event.target.value))}
                  className="w-full rounded-lg border border-white/15 bg-black/30 px-4 py-3 text-white outline-none focus:border-[#D4AF37]"
                />
                <p className="text-sm text-neutral-400">
                  Total estimé : <span className="font-semibold text-[#D4AF37]">{formatFCFA(Math.round(quantite * produitChoisi.prix))}</span>
                </p>
                {erreur && <p role="alert" className="text-sm text-red-300">{erreur}</p>}
                <button
                  type="submit"
                  disabled={chargement || quantite <= 0 || quantite > produitChoisi.stockDisponible}
                  className="w-full rounded-lg bg-[#E63946] px-4 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                >
                  {chargement ? "Création…" : "Confirmer la commande"}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
