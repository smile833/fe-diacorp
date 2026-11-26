"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Receipt,
  TrendingUp,
} from "lucide-react";
import { formatDateFR, formatFCFA } from "@/lib/format";

type StatutCommande = "EN_ATTENTE" | "PAYEE" | "LIVREE";

type LigneCommande = {
  id: string;
  quantite: number;
  prixUnitaire: number;
  produit: { nom: string; unite: string };
};

type Commande = {
  id: string;
  statut: StatutCommande;
  total: number;
  referenceMobileMoney: string | null;
  dateCreation: string;
  client: { nom: string; email: string };
  lignes: LigneCommande[];
};

type DepensesReponse = {
  total: number;
};

const statutTexte: Record<StatutCommande, string> = {
  EN_ATTENTE: "En attente",
  PAYEE: "Payée",
  LIVREE: "Livrée",
};

export default function AdminPage() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [chiffreAffaires, setChiffreAffaires] = useState(0);
  const [depenses, setDepenses] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [chargement, setChargement] = useState(true);
  const [actualisation, setActualisation] = useState(0);
  const [actionEnCours, setActionEnCours] = useState("");
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [description, setDescription] = useState("");
  const [categorie, setCategorie] = useState("ALIMENTATION");
  const [montant, setMontant] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([
      fetch(`/api/commandes?page=${page}`),
      fetch("/api/depenses"),
    ])
      .then(async ([commandesResponse, depensesResponse]) => {
        const [commandesData, depensesData] = await Promise.all([
          commandesResponse.json(),
          depensesResponse.json(),
        ]);
        if (!commandesResponse.ok) {
          throw new Error(commandesData.error ?? "Impossible de charger les commandes.");
        }
        if (!depensesResponse.ok) {
          throw new Error(depensesData.error ?? "Impossible de charger les dépenses.");
        }
        if (!active) return;
        setCommandes(commandesData.commandes);
        setChiffreAffaires(commandesData.chiffreAffaires);
        setTotalPages(commandesData.totalPages);
        setDepenses((depensesData as DepensesReponse).total);
      })
      .catch((error: unknown) => {
        if (active) setErreur(error instanceof Error ? error.message : "Erreur réseau.");
      })
      .finally(() => {
        if (active) setChargement(false);
      });

    return () => {
      active = false;
    };
  }, [page, actualisation]);

  async function validerPaiement(commandeId: string) {
    setActionEnCours(commandeId);
    setErreur("");
    setMessage("");
    try {
      const response = await fetch("/api/commandes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commandeId, statut: "PAYEE" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Le paiement n'a pas pu être validé.");
      setMessage("Paiement confirmé.");
      setChargement(true);
      setActualisation((value) => value + 1);
    } catch (error) {
      setErreur(error instanceof Error ? error.message : "Erreur réseau.");
    } finally {
      setActionEnCours("");
    }
  }

  async function ajouterDepense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionEnCours("depense");
    setErreur("");
    setMessage("");
    try {
      const response = await fetch("/api/depenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          categorie,
          montant: Number(montant),
          ...(date ? { date } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "La dépense n'a pas pu être ajoutée.");
      setDescription("");
      setMontant("");
      setDate("");
      setMessage("Dépense enregistrée.");
      setChargement(true);
      setActualisation((value) => value + 1);
    } catch (error) {
      setErreur(error instanceof Error ? error.message : "Erreur réseau.");
    } finally {
      setActionEnCours("");
    }
  }

  return (
    <main className="min-h-screen px-5 py-8 text-neutral-100 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-9 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#D4AF37]">FE-DIA Corp.</p>
            <h1 className="mt-1 font-display text-3xl font-bold">Tableau de bord</h1>
          </div>
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-neutral-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" />
            Accueil
          </Link>
        </header>

        {erreur && (
          <p role="alert" className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">
            {erreur}
          </p>
        )}
        {message && (
          <p role="status" className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-200">
            {message}
          </p>
        )}

        <section className="mb-9 grid gap-5 md:grid-cols-3" aria-label="Indicateurs financiers">
          <article className="glass-card rounded-2xl p-6">
            <p className="flex items-center gap-2 text-sm text-neutral-400">
              <CircleDollarSign className="h-4 w-4 text-[#D4AF37]" />
              Chiffre d&apos;affaires (commandes payées)
            </p>
            <p className="mt-4 text-3xl font-bold text-[#D4AF37]">{formatFCFA(chiffreAffaires)}</p>
          </article>
          <article className="glass-card rounded-2xl p-6">
            <p className="flex items-center gap-2 text-sm text-neutral-400">
              <Receipt className="h-4 w-4 text-[#E63946]" />
              Dépenses enregistrées
            </p>
            <p className="mt-4 text-3xl font-bold text-[#E63946]">{formatFCFA(depenses)}</p>
          </article>
          <article className="glass-card-gold rounded-2xl p-6">
            <p className="flex items-center gap-2 text-sm text-neutral-300">
              <TrendingUp className="h-4 w-4 text-emerald-400" />
              Bénéfice (CA - dépenses)
            </p>
            <p className="mt-4 text-3xl font-bold text-emerald-300">
              {formatFCFA(chiffreAffaires - depenses)}
            </p>
          </article>
        </section>

        <section className="mb-9 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-5 sm:p-6">
            <div>
              <h2 className="font-display text-xl font-bold">Commandes</h2>
              <p className="mt-1 text-sm text-neutral-500">10 commandes par page</p>
            </div>
            <div className="flex items-center gap-3 text-sm text-neutral-400">
              <span>Page {page} / {totalPages}</span>
              <button
                type="button"
                onClick={() => {
                  setChargement(true);
                  setPage((value) => Math.max(1, value - 1));
                }}
                disabled={page <= 1 || chargement}
                aria-label="Page précédente"
                className="rounded-lg border border-white/10 p-2 hover:border-[#D4AF37]/50 disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setChargement(true);
                  setPage((value) => Math.min(totalPages, value + 1));
                }}
                disabled={page >= totalPages || chargement}
                aria-label="Page suivante"
                className="rounded-lg border border-white/10 p-2 hover:border-[#D4AF37]/50 disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-white/[0.03] text-xs uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-5 py-4">Référence / Date</th>
                  <th className="px-5 py-4">Client</th>
                  <th className="px-5 py-4">Produits</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Statut</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {chargement ? (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-neutral-400">Chargement…</td></tr>
                ) : commandes.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-neutral-400">Aucune commande enregistrée.</td></tr>
                ) : (
                  commandes.map((commande) => (
                    <tr key={commande.id} className="align-top hover:bg-white/[0.025]">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs text-[#f6e29c]">{commande.id}</p>
                        <p className="mt-1 text-xs text-neutral-500">{formatDateFR(commande.dateCreation)}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p>{commande.client.nom}</p>
                        <p className="mt-1 text-xs text-neutral-500">{commande.client.email}</p>
                      </td>
                      <td className="px-5 py-4">
                        {commande.lignes.map((ligne) => (
                          <p key={ligne.id} className="mb-1 last:mb-0">
                            {ligne.produit.nom} <span className="text-neutral-500">× {ligne.quantite}</span>
                          </p>
                        ))}
                        {commande.referenceMobileMoney && (
                          <p className="mt-2 text-xs text-neutral-500">Réf. paiement : {commande.referenceMobileMoney}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-[#D4AF37]">
                        {formatFCFA(commande.total)}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full border px-2.5 py-1 text-xs ${
                          commande.statut === "PAYEE"
                            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                            : commande.statut === "LIVREE"
                              ? "border-sky-400/30 bg-sky-400/10 text-sky-300"
                              : "border-amber-400/30 bg-amber-400/10 text-amber-300"
                        }`}>
                          {statutTexte[commande.statut]}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {commande.statut === "EN_ATTENTE" ? (
                          <button
                            type="button"
                            onClick={() => validerPaiement(commande.id)}
                            disabled={actionEnCours !== "" || !commande.referenceMobileMoney}
                            title={!commande.referenceMobileMoney ? "En attente de la référence Mobile Money" : undefined}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-black hover:bg-[#f3d778] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {actionEnCours === commande.id ? "Validation…" : "Valider paiement"}
                          </button>
                        ) : (
                          <span className="text-xs text-neutral-500">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 sm:p-7">
          <div className="mb-6">
            <h2 className="font-display text-xl font-bold">Ajouter une dépense</h2>
            <p className="mt-1 text-sm text-neutral-500">Les dépenses sont déduites du bénéfice affiché.</p>
          </div>
          <form onSubmit={ajouterDepense} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="text-sm text-neutral-300">
              Description
              <input
                required
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
                placeholder="Ex. Alimentation des volailles"
              />
            </label>
            <label className="text-sm text-neutral-300">
              Catégorie
              <select
                value={categorie}
                onChange={(event) => setCategorie(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-[#151515] px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
              >
                <option value="ALIMENTATION">Alimentation</option>
                <option value="VETERINAIRE">Vétérinaire</option>
                <option value="LOGISTIQUE">Logistique</option>
                <option value="ENERGIE">Énergie</option>
                <option value="PERSONNEL">Personnel</option>
                <option value="AUTRE">Autre</option>
              </select>
            </label>
            <label className="text-sm text-neutral-300">
              Montant (FCFA)
              <input
                required
                type="number"
                min="1"
                step="1"
                value={montant}
                onChange={(event) => setMontant(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
              />
            </label>
            <label className="text-sm text-neutral-300">
              Date (facultative)
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-white outline-none focus:border-[#D4AF37]"
              />
            </label>
            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="submit"
                disabled={actionEnCours !== ""}
                className="rounded-lg bg-[#E63946] px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {actionEnCours === "depense" ? "Enregistrement…" : "Enregistrer la dépense"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
