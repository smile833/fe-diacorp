"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Camera,
  CircleDollarSign,
  PlusCircle,
  Receipt,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { ReceiptModal } from "@/components/ReceiptModal";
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

interface Depense {
  id: number;
  description: string;
  categorie: string;
  montant: number;
  recuUrl: string | null;
  auteurEmail: string | null;
  date: string;
}

interface UtilisateurRow {
  id: string;
  email: string;
  nom: string;
  role: string;
  createdAt: string;
}

const STATUTS_COMMANDE = [
  "En attente",
  "Payée (MoMo)",
  "En préparation",
  "Livrée",
  "Annulée",
];

export default function AdminPage() {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [totalDepenses, setTotalDepenses] = useState(0);
  const [utilisateurs, setUtilisateurs] = useState<UtilisateurRow[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<string>("");
  const [chargement, setChargement] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | string | null>(null);
  const [recuModal, setRecuModal] = useState<{
    url: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/commandes"),
      fetch("/api/depenses"),
      fetch("/api/auth/sync"),
    ])
      .then(async ([cmdRes, depRes, meRes]) => {
        const [cmdData, depData, meData] = await Promise.all([
          cmdRes.json(),
          depRes.json(),
          meRes.json(),
        ]);

        if (!active) return;

        if (Array.isArray(cmdData)) {
          setCommandes(cmdData);
        }
        if (depData && Array.isArray(depData.depenses)) {
          setDepenses(depData.depenses);
          setTotalDepenses(
            typeof depData.total === "number"
              ? depData.total
              : depData.depenses.reduce(
                  (acc: number, d: Depense) => acc + d.montant,
                  0
                )
          );
        }

        const role = meData?.user?.role || "";
        setCurrentUserRole(role);

        if (role === "ADMIN") {
          const usersRes = await fetch("/api/utilisateurs");
          if (usersRes.ok && active) {
            const usersData = await usersRes.json();
            if (Array.isArray(usersData.utilisateurs)) {
              setUtilisateurs(usersData.utilisateurs);
            }
          }
        }
      })
      .catch((err) => {
        console.error("Erreur chargement dashboard:", err);
      })
      .finally(() => {
        if (active) setChargement(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleStatutChange(id: number, statut: string) {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/commandes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, statut }),
      });
      if (res.ok) {
        setCommandes((prev) =>
          prev.map((c) => (c.id === id ? { ...c, statut } : c))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleRoleChange(userId: string, role: string) {
    setUpdatingId(userId);
    try {
      const res = await fetch("/api/utilisateurs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId, role }),
      });
      if (res.ok) {
        setUtilisateurs((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, role } : u))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  }

  const chiffreAffaires = commandes
    .filter((cmd) => cmd.statut !== "Annulée")
    .reduce((total, cmd) => total + cmd.montant, 0);

  const beneficeNet = chiffreAffaires - totalDepenses;

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* En-tête */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E63946] animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              Centre de Pilotage
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Tableau de Bord Admin
          </h1>
        </div>

        <Link
          href="/admin/depenses"
          className="btn-gold-solid inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
        >
          <PlusCircle className="h-4 w-4" />
          Espace Éleveur · Ajouter une dépense
        </Link>
      </div>

      {/* Indicateurs KPI */}
      <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-card rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-400">
            <span>Chiffre d&apos;Affaires</span>
            <CircleDollarSign className="h-4 w-4 text-[#D4AF37]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#D4AF37] sm:text-3xl">
            {formatFCFA(chiffreAffaires)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Hors commandes annulées
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-400">
            <span>Total Dépenses</span>
            <TrendingDown className="h-4 w-4 text-[#E63946]" />
          </div>
          <p className="font-display text-2xl font-bold text-[#E63946] sm:text-3xl">
            {formatFCFA(totalDepenses)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {depenses.length} dépense(s) enregistrée(s)
          </p>
        </div>

        <div className="glass-card-gold rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-300">
            <span>Bénéfice Net</span>
            <TrendingUp
              className={`h-4 w-4 ${
                beneficeNet >= 0 ? "text-emerald-400" : "text-[#E63946]"
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl font-bold sm:text-3xl ${
              beneficeNet >= 0 ? "text-emerald-400" : "text-[#E63946]"
            }`}
          >
            {formatFCFA(beneficeNet)}
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            CA ({formatFCFA(chiffreAffaires)}) − Dépenses
          </p>
        </div>

        <div className="glass-card rounded-2xl p-6">
          <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-neutral-400">
            <span>Nombre de Commandes</span>
            <ShoppingBag className="h-4 w-4 text-white" />
          </div>
          <p className="font-display text-2xl font-bold text-white sm:text-3xl">
            {commandes.length}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Commandes clients totales
          </p>
        </div>
      </div>

      {/* Tableau des commandes */}
      <section className="glass-card mb-10 overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 p-6">
          <h2 className="font-display text-xl font-bold text-white">
            Dernières Commandes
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
                <th className="p-4">Client</th>
                <th className="p-4">Produit</th>
                <th className="p-4">Qté</th>
                <th className="p-4">Montant</th>
                <th className="p-4">Réf. MoMo</th>
                <th className="p-4">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {chargement ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-neutral-500">
                    Chargement des commandes...
                  </td>
                </tr>
              ) : commandes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-neutral-500">
                    Aucune commande enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                commandes.map((commande) => (
                  <tr
                    key={commande.id}
                    className="transition hover:bg-white/[0.03]"
                  >
                    <td className="p-4 font-mono text-xs text-neutral-400">
                      #{commande.id}
                    </td>
                    <td className="p-4 font-medium text-white">
                      {commande.clientNom}
                    </td>
                    <td className="p-4 text-neutral-300">
                      {commande.produitNom}
                    </td>
                    <td className="p-4">{commande.quantite}</td>
                    <td className="p-4 font-bold text-[#D4AF37]">
                      {formatFCFA(commande.montant)}
                    </td>
                    <td className="p-4 font-mono text-xs text-neutral-400">
                      {commande.reference || "—"}
                    </td>
                    <td className="p-4">
                      <select
                        value={commande.statut}
                        disabled={updatingId === commande.id}
                        onChange={(e) =>
                          handleStatutChange(commande.id, e.target.value)
                        }
                        className="rounded-lg border border-white/15 bg-[#151515] px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#D4AF37]"
                      >
                        {STATUTS_COMMANDE.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Historique des Dépenses */}
      <section className="glass-card mb-10 overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div className="flex items-center gap-2.5">
            <Receipt className="h-5 w-5 text-[#D4AF37]" />
            <h2 className="font-display text-xl font-bold text-white">
              Historique des Dépenses
            </h2>
          </div>
          <Link
            href="/admin/depenses"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-1.5 text-xs font-medium text-[#f6e29c] hover:bg-[#D4AF37]/20"
          >
            <Camera className="h-3.5 w-3.5" />
            Nouvelle dépense avec photo
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-neutral-400">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Catégorie</th>
                <th className="p-4">Description</th>
                <th className="p-4">Auteur</th>
                <th className="p-4">Montant</th>
                <th className="p-4 text-right">Justificatif</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {chargement ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-500">
                    Chargement des dépenses...
                  </td>
                </tr>
              ) : depenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-500">
                    Aucune dépense enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                depenses.map((depense) => (
                  <tr
                    key={depense.id}
                    className="transition hover:bg-white/[0.03]"
                  >
                    <td className="p-4 text-xs text-neutral-400">
                      {formatDateFR(depense.date)}
                    </td>
                    <td className="p-4">
                      <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-0.5 text-xs font-medium text-[#f6e29c]">
                        {depense.categorie}
                      </span>
                    </td>
                    <td className="p-4 font-medium text-white">
                      {depense.description}
                    </td>
                    <td className="p-4 text-xs text-neutral-400">
                      {depense.auteurEmail || "—"}
                    </td>
                    <td className="p-4 font-bold text-[#E63946]">
                      -{formatFCFA(depense.montant)}
                    </td>
                    <td className="p-4 text-right">
                      {depense.recuUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRecuModal({
                              url: depense.recuUrl!,
                              title: `${depense.categorie} — ${depense.description}`,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20"
                        >
                          📸 Voir le reçu
                        </button>
                      ) : (
                        <span className="text-xs text-neutral-500">
                          Aucun reçu
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Gestion des Rôles (ADMIN uniquement) */}
      {currentUserRole === "ADMIN" && utilisateurs.length > 0 && (
        <section className="glass-card overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2.5 border-b border-white/10 p-6">
            <Users className="h-5 w-5 text-[#D4AF37]" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Gestion des Rôles Utilisateurs
              </h2>
              <p className="text-xs text-neutral-400">
                Attribuez manuellement le rôle ADMIN, ELEVEUR ou CLIENT.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.04] text-xs uppercase tracking-wider text-neutral-400">
                <tr>
                  <th className="p-4">Nom</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Rôle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {utilisateurs.map((u) => (
                  <tr key={u.id} className="transition hover:bg-white/[0.03]">
                    <td className="p-4 font-medium text-white">{u.nom}</td>
                    <td className="p-4 text-neutral-400">{u.email}</td>
                    <td className="p-4">
                      <select
                        value={u.role}
                        disabled={updatingId === u.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="rounded-lg border border-white/15 bg-[#151515] px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-[#D4AF37]"
                      >
                        <option value="CLIENT">CLIENT</option>
                        <option value="ELEVEUR">ELEVEUR</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <ReceiptModal
        url={recuModal?.url ?? null}
        title={recuModal?.title}
        onClose={() => setRecuModal(null)}
      />
    </main>
  );
}
