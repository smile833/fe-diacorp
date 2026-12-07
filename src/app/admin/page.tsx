"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Camera,
  Check,
  CircleDollarSign,
  ImagePlus,
  Loader2,
  Package,
  Pencil,
  PlusCircle,
  Receipt,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { Pagination } from "@/components/Pagination";
import { ProductEditModal } from "@/components/ProductEditModal";
import { ReceiptModal } from "@/components/ReceiptModal";
import {
  CategorieRow,
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/categories";
import { formatDateFR, formatFCFA } from "@/lib/format";
import { Produit, uploadProduitImage } from "@/lib/product-image";

const ADMIN_TABLE_PAGE_SIZE = 10;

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
  const [produits, setProduits] = useState<Produit[]>([]);
  const [pendingImages, setPendingImages] = useState<
    Record<number, { file: File; previewUrl: string }>
  >({});
  const [uploadingProduitId, setUploadingProduitId] = useState<number | null>(
    null
  );
  const [produitFeedback, setProduitFeedback] = useState<
    Record<number, { type: "success" | "error"; text: string }>
  >({});
  const [editingProduit, setEditingProduit] = useState<Produit | null>(null);
  const [categories, setCategories] = useState<CategorieRow[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryFeedback, setCategoryFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [editingCategory, setEditingCategory] = useState<{
    id: number;
    nom: string;
  } | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<CategorieRow | null>(
    null
  );
  const [commandeStatutFiltre, setCommandeStatutFiltre] = useState("Tous");
  const [commandePage, setCommandePage] = useState(1);
  const [depenseCategorieFiltre, setDepenseCategorieFiltre] =
    useState("Toutes");
  const [depensePage, setDepensePage] = useState(1);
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
      fetch("/api/produits"),
      fetch("/api/categories"),
    ])
      .then(async ([cmdRes, depRes, meRes, prodRes, catRes]) => {
        const [cmdData, depData, meData, prodData, catData] = await Promise.all([
          cmdRes.json(),
          depRes.json(),
          meRes.json(),
          prodRes.json(),
          catRes.json(),
        ]);

        if (!active) return;

        if (Array.isArray(cmdData)) {
          setCommandes(cmdData);
        }
        if (Array.isArray(prodData)) {
          setProduits(prodData);
        }
        if (Array.isArray(catData?.categories)) {
          setCategories(catData.categories);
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

  function handleSelectProductImage(
    produitId: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setPendingImages((prev) => {
      if (prev[produitId]?.previewUrl) {
        URL.revokeObjectURL(prev[produitId].previewUrl);
      }
      return {
        ...prev,
        [produitId]: { file, previewUrl: URL.createObjectURL(file) },
      };
    });
    setProduitFeedback((prev) => {
      const next = { ...prev };
      delete next[produitId];
      return next;
    });
    e.target.value = "";
  }

  function handleCancelPendingImage(produitId: number) {
    setPendingImages((prev) => {
      if (prev[produitId]?.previewUrl) {
        URL.revokeObjectURL(prev[produitId].previewUrl);
      }
      const next = { ...prev };
      delete next[produitId];
      return next;
    });
  }

  async function handleSaveProductImage(produitId: number) {
    const pending = pendingImages[produitId];
    if (!pending) return;

    setUploadingProduitId(produitId);
    try {
      const updated = await uploadProduitImage(produitId, pending.file);
      setProduits((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      handleCancelPendingImage(produitId);
      setProduitFeedback((prev) => ({
        ...prev,
        [produitId]: { type: "success", text: "Image enregistrée." },
      }));
    } catch (err) {
      setProduitFeedback((prev) => ({
        ...prev,
        [produitId]: {
          type: "error",
          text:
            err instanceof Error
              ? err.message
              : "Erreur lors du téléversement.",
        },
      }));
    } finally {
      setUploadingProduitId(null);
    }
  }

  async function refreshProduitsAndCategories() {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/produits"),
        fetch("/api/categories"),
      ]);
      if (prodRes.ok) {
        const freshProd = await prodRes.json();
        if (Array.isArray(freshProd)) setProduits(freshProd);
      }
      if (catRes.ok) {
        const freshCat = await catRes.json();
        if (Array.isArray(freshCat?.categories)) {
          setCategories(freshCat.categories);
        }
      }
    } catch {
      // Conserve l'état local en cas d'erreur réseau transitoire
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const nom = newCategoryName.trim();
    if (!nom) return;

    setCategorySaving(true);
    setCategoryFeedback(null);
    try {
      const created = await createCategory(nom);
      setCategories((prev) =>
        [...prev, created].sort((a, b) => a.nom.localeCompare(b.nom))
      );
      setNewCategoryName("");
      setCategoryFeedback({
        type: "success",
        text: `Catégorie « ${created.nom} » ajoutée.`,
      });
    } catch (err) {
      setCategoryFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Impossible d'ajouter la catégorie.",
      });
    } finally {
      setCategorySaving(false);
    }
  }

  async function handleSaveCategoryEdit() {
    if (!editingCategory) return;
    const nom = editingCategory.nom.trim();
    if (!nom) return;

    setCategorySaving(true);
    setCategoryFeedback(null);
    try {
      const updated = await updateCategory(editingCategory.id, nom);
      setEditingCategory(null);
      await refreshProduitsAndCategories();
      setCategoryFeedback({
        type: "success",
        text: `Catégorie renommée en « ${updated.nom} ».`,
      });
    } catch (err) {
      setCategoryFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Impossible de modifier la catégorie.",
      });
    } finally {
      setCategorySaving(false);
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deletingCategory) return;
    const target = deletingCategory;

    setCategorySaving(true);
    setCategoryFeedback(null);
    try {
      await deleteCategory(target.id);
      setCategories((prev) => prev.filter((c) => c.id !== target.id));
      setDeletingCategory(null);
      setCategoryFeedback({
        type: "success",
        text: `Catégorie « ${target.nom} » supprimée. Les produits associés ne sont plus filtrés par cette catégorie.`,
      });
    } catch (err) {
      setCategoryFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Impossible de supprimer la catégorie.",
      });
    } finally {
      setCategorySaving(false);
    }
  }

  const chiffreAffaires = commandes
    .filter((cmd) => cmd.statut !== "Annulée")
    .reduce((total, cmd) => total + cmd.montant, 0);

  const beneficeNet = chiffreAffaires - totalDepenses;

  const commandesFiltrees =
    commandeStatutFiltre === "Tous"
      ? commandes
      : commandes.filter((c) => c.statut === commandeStatutFiltre);
  const commandeTotalPages = Math.max(
    1,
    Math.ceil(commandesFiltrees.length / ADMIN_TABLE_PAGE_SIZE)
  );
  const safeCommandePage = Math.min(commandePage, commandeTotalPages);
  const commandesPaginees = commandesFiltrees.slice(
    (safeCommandePage - 1) * ADMIN_TABLE_PAGE_SIZE,
    safeCommandePage * ADMIN_TABLE_PAGE_SIZE
  );

  const depenseCategories = Array.from(
    new Set(depenses.map((d) => d.categorie))
  ).sort((a, b) => a.localeCompare(b));
  const depensesFiltrees =
    depenseCategorieFiltre === "Toutes"
      ? depenses
      : depenses.filter((d) => d.categorie === depenseCategorieFiltre);
  const depenseTotalPages = Math.max(
    1,
    Math.ceil(depensesFiltrees.length / ADMIN_TABLE_PAGE_SIZE)
  );
  const safeDepensePage = Math.min(depensePage, depenseTotalPages);
  const depensesPaginees = depensesFiltrees.slice(
    (safeDepensePage - 1) * ADMIN_TABLE_PAGE_SIZE,
    safeDepensePage * ADMIN_TABLE_PAGE_SIZE
  );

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

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/rapports"
            className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-3 text-sm font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20"
          >
            <BarChart3 className="h-4 w-4" />
            Rapports de ventes
          </Link>
          <a
            href="#categories"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-neutral-200 transition hover:border-[#D4AF37]/50 hover:text-white"
          >
            <Tag className="h-4 w-4 text-[#D4AF37]" />
            Catégories
          </a>
          <a
            href="#produits"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-neutral-200 transition hover:border-[#D4AF37]/50 hover:text-white"
          >
            <Package className="h-4 w-4 text-[#D4AF37]" />
            Produits
          </a>
          <Link
            href="/admin/depenses"
            className="btn-gold-solid inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm"
          >
            <PlusCircle className="h-4 w-4" />
            Espace Éleveur · Ajouter une dépense
          </Link>
        </div>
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Dernières Commandes
            </h2>
            <p className="text-xs text-neutral-400">
              {commandesFiltrees.length} commande(s) affichée(s) sur{" "}
              {commandes.length}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {["Tous", ...STATUTS_COMMANDE].map((statut) => (
              <button
                key={statut}
                type="button"
                onClick={() => {
                  setCommandeStatutFiltre(statut);
                  setCommandePage(1);
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  commandeStatutFiltre === statut
                    ? "bg-[#D4AF37] text-black"
                    : "border border-white/15 bg-white/5 text-neutral-300 hover:border-[#D4AF37]/50 hover:text-white"
                }`}
              >
                {statut}
              </button>
            ))}
          </div>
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
              ) : commandesPaginees.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-neutral-500">
                    Aucune commande pour ce filtre.
                  </td>
                </tr>
              ) : (
                commandesPaginees.map((commande) => (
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
        <Pagination
          currentPage={safeCommandePage}
          totalItems={commandesFiltrees.length}
          pageSize={ADMIN_TABLE_PAGE_SIZE}
          onPageChange={setCommandePage}
          itemLabel="commande(s)"
        />
      </section>

      {/* Gestion des Catégories */}
      <section
        id="categories"
        className="glass-card mb-10 overflow-hidden rounded-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div className="flex items-center gap-2.5">
            <Tag className="h-5 w-5 text-[#D4AF37]" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Gestion des Catégories
              </h2>
              <p className="text-xs text-neutral-400">
                Ajoutez, renommez ou supprimez les catégories affichées dans la
                boutique client.
              </p>
            </div>
          </div>
          <span className="text-xs text-neutral-400">
            {categories.length} catégorie(s)
          </span>
        </div>

        <div className="p-6">
          <form
            onSubmit={handleAddCategory}
            className="mb-5 flex flex-wrap items-center gap-3"
          >
            <input
              type="text"
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Nouvelle catégorie (ex: Alimentation)"
              className="min-w-[240px] flex-1 rounded-xl border border-white/15 bg-black/50 px-4 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
            />
            <button
              type="submit"
              disabled={categorySaving || !newCategoryName.trim()}
              className="btn-gold-solid inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              <PlusCircle className="h-4 w-4" />
              Ajouter
            </button>
          </form>

          {categoryFeedback && (
            <div
              className={`mb-5 rounded-xl border px-4 py-3 text-xs ${
                categoryFeedback.type === "success"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                  : "border-[#E63946]/50 bg-[#E63946]/15 text-[#ffb3b8]"
              }`}
            >
              {categoryFeedback.text}
            </div>
          )}

          {categories.length === 0 ? (
            <p className="text-sm text-neutral-500">
              Aucune catégorie enregistrée.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => {
                const isEditing = editingCategory?.id === cat.id;
                const count =
                  cat.productCount ??
                  produits.filter((p) => p.categorie === cat.nom).length;

                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                  >
                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-2">
                        <input
                          type="text"
                          value={editingCategory.nom}
                          onChange={(e) =>
                            setEditingCategory({
                              id: cat.id,
                              nom: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-[#D4AF37]/50 bg-black/60 px-2.5 py-1.5 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          disabled={categorySaving}
                          onClick={handleSaveCategoryEdit}
                          aria-label="Valider"
                          className="rounded-lg bg-[#D4AF37] p-1.5 text-black hover:bg-[#f6e29c]"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCategory(null)}
                          aria-label="Annuler"
                          className="rounded-lg border border-white/15 p-1.5 text-neutral-300 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {cat.nom}
                          </p>
                          <p className="text-xs text-neutral-400">
                            {count} produit(s)
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingCategory({ id: cat.id, nom: cat.nom })
                            }
                            aria-label={`Modifier ${cat.nom}`}
                            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-neutral-300 transition hover:border-[#D4AF37]/60 hover:text-[#f6e29c]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeletingCategory({ ...cat, productCount: count })
                            }
                            aria-label={`Supprimer ${cat.nom}`}
                            className="rounded-lg border border-[#E63946]/30 bg-[#E63946]/10 p-1.5 text-[#ff8a93] transition hover:bg-[#E63946]/25"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Gestion des Produits */}
      <section
        id="produits"
        className="glass-card mb-10 overflow-hidden rounded-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-[#D4AF37]" />
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Gestion des Produits
              </h2>
              <p className="text-xs text-neutral-400">
                Téléversez une photo produit vers Supabase Storage avec aperçu
                instantané avant sauvegarde.
              </p>
            </div>
          </div>
          <span className="text-xs text-neutral-400">
            {produits.length} produit(s)
          </span>
        </div>

        {chargement ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Chargement des produits...
          </div>
        ) : produits.length === 0 ? (
          <div className="p-8 text-center text-sm text-neutral-500">
            Aucun produit enregistré dans le catalogue.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2 lg:grid-cols-3">
            {produits.map((produit) => {
              const pending = pendingImages[produit.id];
              const displayedUrl = pending?.previewUrl || produit.imageUrl;
              const isUploading = uploadingProduitId === produit.id;
              const feedback = produitFeedback[produit.id];

              return (
                <div
                  key={produit.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-[#D4AF37]/40"
                >
                  <div>
                    <div className="relative mb-3 flex h-40 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#151515]">
                      {displayedUrl ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={displayedUrl}
                            alt={produit.nom}
                            className="h-full w-full object-cover"
                          />
                          {pending ? (
                            <span className="absolute right-2 top-2 rounded-full border border-[#D4AF37]/60 bg-black/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#f6e29c]">
                              Aperçu (non sauvegardé)
                            </span>
                          ) : (
                            <span className="absolute right-2 top-2 rounded-full border border-emerald-400/40 bg-black/75 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                              En ligne
                            </span>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-neutral-500">
                          <ImagePlus className="h-7 w-7 text-[#D4AF37]/50" />
                          <span className="text-xs">Aucune image</span>
                        </div>
                      )}
                    </div>

                    <div className="mb-1 flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-white">{produit.nom}</h3>
                      <span className="shrink-0 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[#f6e29c]">
                        {produit.categorie}
                      </span>
                    </div>
                    <p className="mb-3 text-xs text-neutral-400">
                      {formatFCFA(produit.prix)} / {produit.unite} · Stock :{" "}
                      {produit.stock}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-white/10 pt-3">
                    {feedback && (
                      <p
                        className={`text-xs ${
                          feedback.type === "success"
                            ? "text-emerald-400"
                            : "text-[#ff8a93]"
                        }`}
                      >
                        {feedback.text}
                      </p>
                    )}

                    <div className="flex items-center gap-2">
                      <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-2 text-xs font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20">
                        <Upload className="h-3.5 w-3.5" />
                        {pending
                          ? "Changer l'aperçu"
                          : produit.imageUrl
                            ? "Remplacer l'image"
                            : "Choisir une image"}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploading}
                          onChange={(e) =>
                            handleSelectProductImage(produit.id, e)
                          }
                          className="hidden"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => setEditingProduit(produit)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-neutral-200 transition hover:border-[#D4AF37]/60 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5 text-[#D4AF37]" />
                        Modifier
                      </button>
                    </div>

                    {pending && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => handleSaveProductImage(produit.id)}
                          className="btn-gold-solid inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-60"
                        >
                          {isUploading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Envoi...
                            </>
                          ) : (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Sauvegarder
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isUploading}
                          onClick={() => handleCancelPendingImage(produit.id)}
                          aria-label="Annuler l'aperçu"
                          className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2 text-neutral-300 hover:text-white disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Historique des Dépenses */}
      <section className="glass-card mb-10 overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <Receipt className="h-5 w-5 text-[#D4AF37]" />
              <h2 className="font-display text-xl font-bold text-white">
                Historique des Dépenses
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-neutral-400">
              {depensesFiltrees.length} dépense(s) affichée(s) sur{" "}
              {depenses.length}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={depenseCategorieFiltre}
              onChange={(e) => {
                setDepenseCategorieFiltre(e.target.value);
                setDepensePage(1);
              }}
              aria-label="Filtrer les dépenses par catégorie"
              className="rounded-lg border border-white/15 bg-[#151515] px-3 py-1.5 text-xs text-white outline-none focus:border-[#D4AF37]"
            >
              <option value="Toutes">Toutes les catégories</option>
              {depenseCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <Link
              href="/admin/depenses"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-1.5 text-xs font-medium text-[#f6e29c] hover:bg-[#D4AF37]/20"
            >
              <Camera className="h-3.5 w-3.5" />
              Nouvelle dépense avec photo
            </Link>
          </div>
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
              ) : depensesPaginees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-neutral-500">
                    Aucune dépense enregistrée pour ce filtre.
                  </td>
                </tr>
              ) : (
                depensesPaginees.map((depense) => (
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
        <Pagination
          currentPage={safeDepensePage}
          totalItems={depensesFiltrees.length}
          pageSize={ADMIN_TABLE_PAGE_SIZE}
          onPageChange={setDepensePage}
          itemLabel="dépense(s)"
        />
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

      {editingProduit && (
        <ProductEditModal
          key={editingProduit.id}
          produit={editingProduit}
          categories={categories.map((c) => c.nom)}
          onClose={() => setEditingProduit(null)}
          onSaved={async (updated) => {
            setProduits((prev) =>
              prev.map((p) => (p.id === updated.id ? updated : p))
            );
            setProduitFeedback((prev) => ({
              ...prev,
              [updated.id]: {
                type: "success",
                text: "Produit mis à jour.",
              },
            }));
            await refreshProduitsAndCategories();
          }}
        />
      )}

      {deletingCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setDeletingCategory(null)}
        >
          <div
            className="glass-card-gold w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start gap-3 border-b border-white/10 pb-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E63946]/40 bg-[#E63946]/15 text-[#ff8a93]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Supprimer la catégorie « {deletingCategory.nom} » ?
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                  Attention : si vous supprimez cette catégorie, les produits
                  associés (
                  <strong className="text-[#f6e29c]">
                    {deletingCategory.productCount ?? 0} produit(s)
                  </strong>
                  ) ne seront plus filtrés correctement dans la boutique client.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={categorySaving}
                onClick={() => setDeletingCategory(null)}
                className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-medium text-neutral-300 hover:text-white"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={categorySaving}
                onClick={handleConfirmDeleteCategory}
                className="flex-1 rounded-xl bg-[#E63946] py-2.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {categorySaving ? "Suppression..." : "Confirmer la suppression"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
