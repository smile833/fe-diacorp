"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  LogIn,
  ShieldCheck,
  ShoppingCart,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Pagination } from "@/components/Pagination";
import { ProductImageModal } from "@/components/ProductImageModal";
import { CategorieRow } from "@/lib/categories";
import { formatFCFA } from "@/lib/format";
import { Produit } from "@/lib/product-image";

const PRODUCTS_PER_PAGE = 6;

export default function ClientPage() {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [categoriesDb, setCategoriesDb] = useState<CategorieRow[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState("");
  const [filtreActif, setFiltreActif] = useState("Tous");
  const [page, setPage] = useState(1);
  const [panier, setPanier] = useState(0);

  const [produitSelectionne, setProduitSelectionne] = useState<Produit | null>(
    null
  );
  const [clientNom, setClientNom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [quantite, setQuantite] = useState(1);
  const [reference, setReference] = useState("");
  const [commandeEnCours, setCommandeEnCours] = useState(false);
  const [commandeErreur, setCommandeErreur] = useState("");
  const [commandeSucces, setCommandeSucces] = useState("");
  const [canManageImages, setCanManageImages] = useState(false);
  const [produitImageModal, setProduitImageModal] = useState<Produit | null>(
    null
  );

  async function chargerProduits() {
    const res = await fetch("/api/produits");
    const data = await res.json();
    if (!res.ok || !Array.isArray(data)) {
      throw new Error(data?.error || "Impossible de charger le catalogue.");
    }
    setProduits(data);
    setErreurChargement("");
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/produits"), fetch("/api/categories")])
      .then(async ([prodRes, catRes]) => {
        const prodData = await prodRes.json();
        if (!prodRes.ok || !Array.isArray(prodData)) {
          throw new Error(
            prodData?.error || "Impossible de charger le catalogue."
          );
        }
        const catData = catRes.ok ? await catRes.json() : null;
        if (active) {
          setProduits(prodData);
          if (Array.isArray(catData?.categories)) {
            setCategoriesDb(catData.categories);
          }
          setErreurChargement("");
        }
      })
      .catch((err) => {
        if (active) {
          setErreurChargement(
            err instanceof Error ? err.message : "Erreur de chargement."
          );
        }
      })
      .finally(() => {
        if (active) setChargement(false);
      });

    fetch("/api/auth/sync")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const role = data?.user?.role?.toUpperCase();
        if (active && (role === "ADMIN" || role === "ELEVEUR")) {
          setCanManageImages(true);
        }
      })
      .catch(() => null);

    return () => {
      active = false;
    };
  }, []);

  function ouvrirModalCommande(produit: Produit) {
    setProduitSelectionne(produit);
    setQuantite(1);
    setReference("");
    setCommandeErreur("");
  }

  async function confirmerCommande(e: React.FormEvent) {
    e.preventDefault();
    if (!produitSelectionne) return;

    setCommandeEnCours(true);
    setCommandeErreur("");

    try {
      const res = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientNom: clientNom.trim() || "Client Boutique",
          telephone: telephone.trim() || null,
          produitId: produitSelectionne.id,
          produitNom: produitSelectionne.nom,
          quantite,
          montant: produitSelectionne.prix * quantite,
          reference: reference.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de la commande.");
      }

      setPanier((p) => p + quantite);
      setCommandeSucces(
        `Commande #${data.commande.id} confirmée : ${quantite} × ${produitSelectionne.nom} (${formatFCFA(data.commande.montant)}).`
      );
      setProduitSelectionne(null);
      await chargerProduits();
    } catch (err) {
      setCommandeErreur(
        err instanceof Error ? err.message : "Erreur réseau."
      );
    } finally {
      setCommandeEnCours(false);
    }
  }

  const categoriesFiltre = [
    { key: "Tous", label: "Tous" },
    ...categoriesDb.map((c) => ({ key: c.nom, label: c.nom })),
  ];

  const produitsAffiches =
    filtreActif === "Tous"
      ? produits
      : produits.filter((p) => p.categorie === filtreActif);

  const totalPages = Math.max(
    1,
    Math.ceil(produitsAffiches.length / PRODUCTS_PER_PAGE)
  );
  const currentPage = Math.min(page, totalPages);
  const produitsPagines = produitsAffiches.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] p-4 font-sans text-white md:p-8">
      {/* Barre de navigation */}
      <nav className="mx-auto mb-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-b border-[#D4AF37]/30 pb-4">
        <BrandLogo size="sm" href="/" />
        <div className="flex items-center gap-4 text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 font-medium text-[#f6e29c]">
            <ShoppingCart className="h-4 w-4 text-[#D4AF37]" />
            Commandes ({panier})
          </span>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 py-1.5 font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20"
          >
            <LogIn className="h-4 w-4" />
            Connexion
          </Link>
          <Link
            href="/admin"
            className="hidden sm:inline-flex items-center gap-1.5 text-neutral-400 transition hover:text-white"
          >
            <ShieldCheck className="h-4 w-4 text-[#D4AF37]" />
            Admin
          </Link>
          {canManageImages && (
            <Link
              href="/admin#produits"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-1.5 text-xs font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20"
            >
              <Camera className="h-3.5 w-3.5" />
              Gérer les images
            </Link>
          )}
        </div>
      </nav>

      {/* En-tête de la boutique */}
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-2 bg-gradient-to-r from-[#D4AF37] to-white bg-clip-text font-display text-4xl text-transparent md:text-5xl">
          Notre Catalogue
        </h1>
        <p className="mb-8 text-lg text-gray-400">
          Découvrez nos volailles de chair, poussins, reproducteurs, œufs, mil
          et services, livrés à Bamako.
        </p>

        {commandeSucces && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-sm text-emerald-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>{commandeSucces}</span>
            </div>
            <button
              type="button"
              onClick={() => setCommandeSucces("")}
              className="text-emerald-200 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Filtres interactifs dynamiques */}
        <div className="mb-10 flex flex-wrap gap-3">
          {categoriesFiltre.map((cat) => {
            const count =
              cat.key === "Tous"
                ? produits.length
                : produits.filter((p) => p.categorie === cat.key).length;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => {
                  setFiltreActif(cat.key);
                  setPage(1);
                }}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-all duration-300 ${
                  filtreActif === cat.key
                    ? "bg-[#D4AF37] text-black shadow-[0_0_15px_rgba(212,175,55,0.4)]"
                    : "border border-[#D4AF37]/50 text-[#D4AF37] hover:bg-[#D4AF37]/10"
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Grille de produits */}
        {chargement ? (
          <div className="flex h-64 items-center justify-center">
            <p className="animate-pulse text-xl text-[#D4AF37]">
              Chargement du catalogue...
            </p>
          </div>
        ) : erreurChargement ? (
          <div className="rounded-2xl border border-[#E63946]/40 bg-[#E63946]/10 p-8 text-center text-[#ffb3b8]">
            {erreurChargement}
          </div>
        ) : produitsAffiches.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/5 py-20 text-center text-gray-500">
            <p className="text-xl">
              Aucun produit disponible dans cette catégorie pour le moment.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {produitsPagines.map((produit) => (
              <div
                key={produit.id}
                className="group rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/60 hover:shadow-[0_10px_30px_rgba(212,175,55,0.1)]"
              >
                <div className="relative mb-4 flex h-44 items-center justify-center overflow-hidden rounded-xl border border-white/5 bg-[#151515] text-gray-400 transition-colors group-hover:border-[#D4AF37]/30">
                  {produit.imageUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={produit.imageUrl}
                        alt={produit.nom}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-full border border-[#D4AF37]/40 bg-black/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#f6e29c] backdrop-blur-sm">
                        {produit.categorie}
                      </span>
                    </>
                  ) : (
                    <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#f6e29c]">
                      {produit.categorie}
                    </span>
                  )}

                  {canManageImages && (
                    <button
                      type="button"
                      onClick={() => setProduitImageModal(produit)}
                      className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/60 bg-black/80 px-3 py-1 text-xs font-medium text-[#f6e29c] backdrop-blur-sm transition hover:bg-[#D4AF37] hover:text-black"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {produit.imageUrl ? "Modifier" : "Ajouter image"}
                    </button>
                  )}
                </div>

                <div className="mb-2 flex items-start justify-between gap-2">
                  <h2 className="text-xl font-bold leading-tight text-white">
                    {produit.nom}
                  </h2>
                  <span className="shrink-0 rounded bg-white/10 px-2 py-1 text-xs text-gray-300">
                    {produit.stock} en stock
                  </span>
                </div>

                <p className="mb-6 text-sm text-gray-400">
                  Unité : {produit.unite}
                </p>

                <div className="flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-2xl font-bold text-[#D4AF37]">
                    {formatFCFA(produit.prix)}
                  </span>
                  <button
                    type="button"
                    onClick={() => ouvrirModalCommande(produit)}
                    disabled={produit.stock === 0}
                    className={`rounded-lg px-5 py-2.5 font-semibold transition-all ${
                      produit.stock === 0
                        ? "cursor-not-allowed bg-gray-700 text-gray-400"
                        : "bg-[#E63946] text-white shadow-lg shadow-red-900/20 hover:bg-red-700"
                    }`}
                  >
                    {produit.stock === 0 ? "Épuisé" : "Commander"}
                  </button>
                </div>
                </div>
              ))}
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
              <Pagination
                currentPage={currentPage}
                totalItems={produitsAffiches.length}
                pageSize={PRODUCTS_PER_PAGE}
                onPageChange={setPage}
                itemLabel="produit(s)"
              />
            </div>
          </>
        )}
      </div>

      {/* Modal de commande */}
      {produitSelectionne && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setProduitSelectionne(null)}
        >
          <div
            className="glass-card-gold w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#f6e29c]">
                  Passer commande
                </h3>
                <p className="text-sm text-neutral-300">
                  {produitSelectionne.nom} — {formatFCFA(produitSelectionne.prix)} /{" "}
                  {produitSelectionne.unite}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProduitSelectionne(null)}
                className="rounded-lg p-1 text-neutral-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {commandeErreur && (
              <div className="mb-4 rounded-xl border border-[#E63946]/50 bg-[#E63946]/15 p-3 text-xs text-[#ffb3b8]">
                {commandeErreur}
              </div>
            )}

            <form onSubmit={confirmerCommande} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                  Votre nom
                </label>
                <input
                  type="text"
                  required
                  value={clientNom}
                  onChange={(e) => setClientNom(e.target.value)}
                  placeholder="Ex: Aminata Traoré"
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    placeholder="+223 70 00 00 00"
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                    Quantité (max {produitSelectionne.stock})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={produitSelectionne.stock}
                    required
                    value={quantite}
                    onChange={(e) =>
                      setQuantite(Math.max(1, Number(e.target.value) || 1))
                    }
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                  Référence Mobile Money (optionnel)
                </label>
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Ex: OM-2026-88412"
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-3">
                <span className="text-sm text-neutral-300">Total à payer</span>
                <span className="text-lg font-bold text-[#f6e29c]">
                  {formatFCFA(produitSelectionne.prix * quantite)}
                </span>
              </div>

              <button
                type="submit"
                disabled={commandeEnCours}
                className="btn-gold-solid w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
              >
                {commandeEnCours
                  ? "Validation en cours..."
                  : "Confirmer la commande"}
              </button>
            </form>
          </div>
        </div>
      )}

      <ProductImageModal
        produit={produitImageModal}
        onClose={() => setProduitImageModal(null)}
        onUploaded={(updated) => {
          setProduits((prev) =>
            prev.map((p) => (p.id === updated.id ? updated : p))
          );
          setCommandeSucces(`Image mise à jour pour ${updated.nom}.`);
        }}
      />
    </div>
  );
}
