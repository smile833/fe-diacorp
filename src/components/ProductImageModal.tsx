"use client";

import { useEffect, useState } from "react";
import { Check, ImagePlus, Loader2, Upload, X } from "lucide-react";
import { Produit, uploadProduitImage } from "@/lib/product-image";

interface ProductImageModalProps {
  produit: Produit | null;
  onClose: () => void;
  onUploaded: (updated: Produit) => void;
}

export function ProductImageModal({
  produit,
  onClose,
  onUploaded,
}: ProductImageModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!produit) return null;

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
    setErrorMsg("");
  }

  async function handleSave() {
    if (!produit || !selectedFile) return;
    setUploading(true);
    setErrorMsg("");
    try {
      const updated = await uploadProduitImage(produit.id, selectedFile);
      onUploaded(updated);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur lors de l'envoi."
      );
    } finally {
      setUploading(false);
    }
  }

  const displayedImage = previewUrl || produit.imageUrl || null;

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
          <div>
            <h3 className="font-display text-xl font-bold text-[#f6e29c]">
              Image du produit
            </h3>
            <p className="text-sm text-neutral-300">{produit.nom}</p>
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

        <div className="relative mb-4 flex h-48 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#151515]">
          {displayedImage ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayedImage}
                alt={produit.nom}
                className="h-full w-full object-cover"
              />
              {previewUrl && (
                <span className="absolute right-2.5 top-2.5 rounded-full border border-[#D4AF37]/60 bg-black/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#f6e29c]">
                  Aperçu avant sauvegarde
                </span>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 text-neutral-500">
              <ImagePlus className="h-8 w-8 text-[#D4AF37]/60" />
              <span className="text-xs">Aucune image enregistrée</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-[#E63946]/50 bg-[#E63946]/15 p-3 text-xs text-[#ffb3b8]">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-4 py-2.5 text-sm font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20">
            <Upload className="h-4 w-4" />
            {selectedFile ? "Choisir une autre image" : "Sélectionner une image"}
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {selectedFile && (
            <button
              type="button"
              onClick={handleSave}
              disabled={uploading}
              className="btn-gold-solid flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Enregistrer l&apos;image
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
