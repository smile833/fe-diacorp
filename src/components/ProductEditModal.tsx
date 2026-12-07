"use client";

import { useState } from "react";
import { Check, Loader2, Pencil, X } from "lucide-react";
import { Produit, updateProduit } from "@/lib/product-image";

const BASE_CATEGORIES = [
  "Chair",
  "Poussin",
  "Reproducteur",
  "Œuf",
  "Mil",
  "Service",
];

interface ProductEditModalProps {
  produit: Produit;
  categories?: string[];
  onClose: () => void;
  onSaved: (updated: Produit) => Promise<void> | void;
}

export function ProductEditModal({
  produit,
  categories: availableCategories,
  onClose,
  onSaved,
}: ProductEditModalProps) {
  const [nom, setNom] = useState(produit.nom);
  const [categorie, setCategorie] = useState(produit.categorie);
  const [prix, setPrix] = useState(String(produit.prix));
  const [unite, setUnite] = useState(produit.unite);
  const [stock, setStock] = useState(String(produit.stock));
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const sourceCategories =
    availableCategories && availableCategories.length > 0
      ? availableCategories
      : BASE_CATEGORIES;
  const categories = sourceCategories.includes(produit.categorie)
    ? sourceCategories
    : [produit.categorie, ...sourceCategories];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    const parsedPrix = Math.round(Number(prix));
    const parsedStock = Math.round(Number(stock));

    if (!nom.trim() || !categorie.trim() || !unite.trim()) {
      setErrorMsg("Nom, catégorie et unité sont obligatoires.");
      return;
    }
    if (!Number.isSafeInteger(parsedPrix) || parsedPrix <= 0) {
      setErrorMsg("Le prix doit être un nombre positif (en FCFA).");
      return;
    }
    if (!Number.isSafeInteger(parsedStock) || parsedStock < 0) {
      setErrorMsg("Le stock doit être un entier positif ou nul.");
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProduit(produit.id, {
        nom: nom.trim(),
        categorie: categorie.trim(),
        prix: parsedPrix,
        unite: unite.trim(),
        stock: parsedStock,
      });
      await onSaved(updated);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur lors de la sauvegarde."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-card-gold w-full max-w-md rounded-3xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#f6e29c]">
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#f6e29c]">
                Modifier le produit
              </h3>
              <p className="text-xs text-neutral-400">#{produit.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="rounded-lg p-1 text-neutral-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-[#E63946]/50 bg-[#E63946]/15 p-3 text-xs text-[#ffb3b8]">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
              Nom
            </label>
            <input
              type="text"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                Catégorie
              </label>
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#151515] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                Unité
              </label>
              <input
                type="text"
                required
                value={unite}
                onChange={(e) => setUnite(e.target.value)}
                placeholder="Ex: Unité, Kg, Alvéole"
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                Prix (FCFA)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                required
                value={prix}
                onChange={(e) => setPrix(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs uppercase tracking-wider text-neutral-300">
                Stock
              </label>
              <input
                type="number"
                min={0}
                step={1}
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-medium text-neutral-300 transition hover:text-white disabled:opacity-60"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-gold-solid inline-flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Sauvegarder
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
