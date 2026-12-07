"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  CalendarRange,
  CircleDollarSign,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import { Pagination } from "@/components/Pagination";
import { formatDateFR, formatFCFA } from "@/lib/format";

interface Commande {
  id: number;
  clientNom: string;
  produitNom: string;
  quantite: number;
  montant: number;
  statut: string;
  reference: string | null;
  createdAt: string;
}

type PeriodeKey = "jour" | "semaine" | "mois" | "tout";

const PERIODES: { key: PeriodeKey; label: string }[] = [
  { key: "jour", label: "Aujourd'hui" },
  { key: "semaine", label: "Cette semaine" },
  { key: "mois", label: "Ce mois" },
  { key: "tout", label: "Tout" },
];

const ORDERS_PER_PAGE = 10;

function toYMD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDateRange(periode: PeriodeKey): { debut?: string; fin?: string } {
  if (periode === "tout") return {};

  const now = new Date();
  const fin = toYMD(now);

  if (periode === "jour") {
    return { debut: fin, fin };
  }

  if (periode === "semaine") {
    const start = new Date(now);
    const dayOfWeek = start.getDay(); // 0 = Dimanche, 1 = Lundi
    const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    start.setDate(start.getDate() - diffToMonday);
    return { debut: toYMD(start), fin };
  }

  // Ce mois
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  return { debut: toYMD(startOfMonth), fin };
}

export default function RapportsVentesPage() {
  const [periode, setPeriode] = useState<PeriodeKey>("mois");
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [page, setPage] = useState(1);

  const range = useMemo(() => getDateRange(periode), [periode]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (range.debut) params.set("debut", range.debut);
    if (range.fin) params.set("fin", range.fin);
    const qs = params.toString();
    const url = qs ? `/api/commandes?${qs}` : "/api/commandes";

    fetch(url)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) {
          throw new Error(data?.error || "Impossible de charger les rapports.");
        }
        if (active) {
          setCommandes(data);
          setErreur("");
        }
      })
      .catch((err) => {
        if (active) {
          setErreur(
            err instanceof Error ? err.message : "Erreur lors du chargement."
          );
        }
      })
      .finally(() => {
        if (active) setChargement(false);
      });

    return () => {
      active = false;
    };
  }, [range]);

  function handlePeriodeChange(next: PeriodeKey) {
    setChargement(true);
    setPage(1);
    setPeriode(next);
  }

  const commandesValides = useMemo(
    () => commandes.filter((c) => c.statut !== "Annulée"),
    [commandes]
  );

  const chiffreAffaires = useMemo(
    () => commandesValides.reduce((sum, c) => sum + c.montant, 0),
    [commandesValides]
  );

  const panierMoyen =
    commandesValides.length > 0
      ? Math.round(chiffreAffaires / commandesValides.length)
      : 0;

  const ventesParProduit = useMemo(() => {
    const map = new Map<
      string,
      { nom: string; quantite: number; commandes: number; montant: number }
    >();
    for (const cmd of commandesValides) {
      const existing = map.get(cmd.produitNom) || {
        nom: cmd.produitNom,
        quantite: 0,
        commandes: 0,
        montant: 0,
      };
      existing.quantite += cmd.quantite;
      existing.commandes += 1;
      existing.montant += cmd.montant;
      map.set(cmd.produitNom, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.montant - a.montant);
  }, [commandesValides]);

  const repartitionStatuts = useMemo(() => {
    const map = new Map<string, { count: number; montant: number }>();
    for (const cmd of commandes) {
      const curr = map.get(cmd.statut) || { count: 0, montant: 0 };
      curr.count += 1;
      curr.montant += cmd.montant;
      map.set(cmd.statut, curr);
    }
    return Array.from(map.entries());
  }, [commandes]);

  const paginatedCommandes = useMemo(() => {
    const start = (page - 1) * ORDERS_PER_PAGE;
    return commandes.slice(start, start + ORDERS_PER_PAGE);
  }, [commandes, page]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-400 transition hover:text-[#f6e29c]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au Tableau de Bord
          </Link>
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-6 w-6 text-[#D4AF37]" />
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Rapports de Ventes
            </h1>
          </div>
          <p className="mt-1 text-sm text-neutral-400">
            Analysez le chiffre d&apos;affaires, le volume de commandes et le
            panier moyen par période.
          </p>
        </div>

        {/* Boutons de filtre de période */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
          {PERIODES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handlePeriodeChange(item.key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                periode === item.key
                  ? "bg-[#D4AF37] text-black shadow-[0_0_15px_rgba(212,175,55,0.35)]"
                  : "text-neutral-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-1.5 text-xs text-[#f6e29c]">
        <CalendarRange className="h-3.5 w-3.5" />
        {range.debut && range.fin
          ? `Période active : du ${range.debut} au ${range.fin}`
          : "Période active : Toutes les dates"}
      </div>

      {erreur && (
        <div className="mb-6 rounded-2xl border border-[#E63946]/40 bg-[#E63946]/15 p-4 text-sm text-[#ffb3b8]">
          {erreur}
        </div>
      )}

      {/* KPIs principaux */}
      <div className="mb-10 grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="glass-card-gold rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-300">
            <span>Chiffre d&apos;Affaires Total</span>
            <CircleDollarSign className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="font-display text-3xl font-bold text-[#D4AF37]">
            {chargement ? "..." : formatFCFA(chiffreAffaires)}
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            Hors commandes annulées ({commandesValides.length} valide(s))
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-400">
            <span>Nombre de Commandes</span>
            <ShoppingBag className="h-4 w-4 text-white" />
          </div>
          <p className="font-display text-3xl font-bold text-white">
            {chargement ? "..." : commandes.length}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Dont {commandes.length - commandesValides.length} annulée(s)
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-400">
            <span>Panier Moyen</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-display text-3xl font-bold text-emerald-400">
            {chargement ? "..." : formatFCFA(panierMoyen)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Moyenne par commande non annulée
          </p>
        </div>
      </div>

      {/* Répartition Produits & Statuts */}
      <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="glass-card overflow-hidden rounded-2xl lg:col-span-2">
          <div className="border-b border-white/10 p-5">
            <h2 className="font-display text-lg font-bold text-white">
              Performance par Produit
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="p-4">Produit</th>
                  <th className="p-4">Commandes</th>
                  <th className="p-4">Qté vendue</th>
                  <th className="p-4 text-right">Chiffre d&apos;Affaires</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {chargement ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-neutral-500">
                      Calcul en cours...
                    </td>
                  </tr>
                ) : ventesParProduit.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-neutral-500">
                      Aucune vente sur cette période.
                    </td>
                  </tr>
                ) : (
                  ventesParProduit.map((row) => (
                    <tr key={row.nom} className="hover:bg-white/[0.03]">
                      <td className="p-4 font-medium text-white">{row.nom}</td>
                      <td className="p-4 text-neutral-300">{row.commandes}</td>
                      <td className="p-4 text-neutral-300">{row.quantite}</td>
                      <td className="p-4 text-right font-bold text-[#D4AF37]">
                        {formatFCFA(row.montant)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="glass-card overflow-hidden rounded-2xl">
          <div className="border-b border-white/10 p-5">
            <h2 className="font-display text-lg font-bold text-white">
              Par Statut
            </h2>
          </div>
          <div className="space-y-3 p-5">
            {chargement ? (
              <p className="text-sm text-neutral-500">Chargement...</p>
            ) : repartitionStatuts.length === 0 ? (
              <p className="text-sm text-neutral-500">
                Aucune commande sur cette période.
              </p>
            ) : (
              repartitionStatuts.map(([statut, info]) => (
                <div
                  key={statut}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{statut}</p>
                    <p className="text-xs text-neutral-400">
                      {info.count} commande(s)
                    </p>
                  </div>
                  <span className="text-sm font-bold text-[#f6e29c]">
                    {formatFCFA(info.montant)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Détail des commandes filtrées avec pagination */}
      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <h2 className="font-display text-lg font-bold text-white">
            Détail des Commandes de la Période
          </h2>
          <span className="text-xs text-neutral-400">
            {commandes.length} commande(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-neutral-400">
              <tr>
                <th className="p-4">ID</th>
                <th className="p-4">Date</th>
                <th className="p-4">Client</th>
                <th className="p-4">Produit</th>
                <th className="p-4">Qté</th>
                <th className="p-4">Montant</th>
                <th className="p-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {chargement ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-neutral-500">
                    Chargement...
                  </td>
                </tr>
              ) : paginatedCommandes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-neutral-500">
                    Aucune commande pour cette période.
                  </td>
                </tr>
              ) : (
                paginatedCommandes.map((cmd) => (
                  <tr key={cmd.id} className="hover:bg-white/[0.03]">
                    <td className="p-4 font-mono text-xs text-neutral-400">
                      #{cmd.id}
                    </td>
                    <td className="p-4 text-xs text-neutral-400">
                      {formatDateFR(cmd.createdAt)}
                    </td>
                    <td className="p-4 font-medium text-white">
                      {cmd.clientNom}
                    </td>
                    <td className="p-4 text-neutral-300">{cmd.produitNom}</td>
                    <td className="p-4">{cmd.quantite}</td>
                    <td className="p-4 font-bold text-[#D4AF37]">
                      {formatFCFA(cmd.montant)}
                    </td>
                    <td className="p-4 text-xs text-neutral-300">
                      {cmd.statut}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={page}
          totalItems={commandes.length}
          pageSize={ORDERS_PER_PAGE}
          onPageChange={setPage}
          itemLabel="commande(s)"
        />
      </section>
    </main>
  );
}
