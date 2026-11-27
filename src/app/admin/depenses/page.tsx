"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  FileText,
  Receipt,
  Trash2,
  Upload,
} from "lucide-react";
import { ReceiptModal } from "@/components/ReceiptModal";
import { formatDateFR, formatFCFA } from "@/lib/format";

interface Depense {
  id: number;
  description: string;
  categorie: string;
  montant: number;
  recuUrl: string | null;
  auteurEmail: string | null;
  date: string;
}

const CATEGORIES_DEPENSE = [
  "Aliment",
  "Vaccins & Soins",
  "Litière",
  "Poussins / Cheptel",
  "Énergie & Eau",
  "Transport",
  "Main d'œuvre",
  "Autre",
];

export default function DepensesEleveurPage() {
  const [depenses, setDepenses] = useState<Depense[]>([]);
  const [totalDepenses, setTotalDepenses] = useState(0);
  const [chargement, setChargement] = useState(true);

  const [categorie, setCategorie] = useState("Aliment");
  const [description, setDescription] = useState("");
  const [montant, setMontant] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fichierRecu, setFichierRecu] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [recuModal, setRecuModal] = useState<{
    url: string;
    title: string;
  } | null>(null);

  async function refreshDepenses() {
    const res = await fetch("/api/depenses");
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Erreur de chargement des dépenses.");
    }
    setDepenses(Array.isArray(data.depenses) ? data.depenses : []);
    setTotalDepenses(typeof data.total === "number" ? data.total : 0);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/depenses")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Erreur de chargement des dépenses.");
        }
        if (!active) return;
        setDepenses(Array.isArray(data.depenses) ? data.depenses : []);
        setTotalDepenses(typeof data.total === "number" ? data.total : 0);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : "Erreur réseau lors du chargement."
          );
        }
      })
      .finally(() => {
        if (active) setChargement(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFichierRecu(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  function clearSelectedFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFichierRecu(null);
    setPreviewUrl(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      let recuUrl: string | null = null;

      if (fichierRecu) {
        const formData = new FormData();
        formData.append("file", fichierRecu);

        const uploadRes = await fetch("/api/upload-recu", {
          method: "POST",
          body: formData,
        });
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(
            uploadData.error || "Échec du téléversement de la photo du reçu."
          );
        }
        recuUrl = uploadData.url;
      }

      const res = await fetch("/api/depenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categorie,
          description: description.trim(),
          montant: Number(montant),
          date,
          recuUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error || "Impossible d'enregistrer la dépense."
        );
      }

      setDescription("");
      setMontant("");
      clearSelectedFile();
      setSuccessMsg(
        recuUrl
          ? "Dépense et photo du reçu enregistrées avec succès !"
          : "Dépense enregistrée avec succès !"
      );
      await refreshDepenses();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Erreur lors de la sauvegarde."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* En-tête */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-[#D4AF37]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au Tableau de Bord Admin
          </Link>
          <h1 className="font-display text-3xl font-bold text-[#f6e29c] sm:text-4xl">
            Espace Éleveur · Suivi des Dépenses
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Enregistrez les achats de la ferme (Aliment, Vaccins, Litière...)
            avec la photo du reçu justificatif.
          </p>
        </div>

        <div className="glass-card-gold rounded-2xl px-5 py-3.5 text-right">
          <p className="text-xs uppercase tracking-wider text-neutral-400">
            Total des Dépenses
          </p>
          <p className="font-display text-2xl font-bold text-[#E63946]">
            {formatFCFA(totalDepenses)}
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Formulaire */}
        <section className="lg:col-span-5">
          <div className="glass-card-gold rounded-3xl p-6">
            <div className="mb-5 flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#D4AF37]">
                <Receipt className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Nouvelle Dépense
                </h2>
                <p className="text-xs text-neutral-400">
                  Stockage photo sécurisé sur Supabase
                </p>
              </div>
            </div>

            {errorMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#E63946]/50 bg-[#E63946]/15 p-3 text-xs text-[#ffb3b8]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E63946]" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-3 text-xs text-emerald-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="categorie"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
                >
                  Catégorie
                </label>
                <select
                  id="categorie"
                  value={categorie}
                  onChange={(e) => setCategorie(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#121212] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                >
                  {CATEGORIES_DEPENSE.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="description"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
                >
                  Description
                </label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
                  <input
                    id="description"
                    type="text"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex: 10 sacs d'aliment croissance 50kg"
                    className="w-full rounded-xl border border-white/15 bg-black/50 py-2.5 pl-10 pr-4 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="montant"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
                  >
                    Montant (FCFA)
                  </label>
                  <input
                    id="montant"
                    type="number"
                    min={1}
                    required
                    value={montant}
                    onChange={(e) => setMontant(e.target.value)}
                    placeholder="25000"
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#D4AF37]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="date"
                    className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300"
                  >
                    Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {/* Photo du reçu */}
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-neutral-300">
                  Photo du reçu (Caméra ou Galerie)
                </label>

                {!previewUrl ? (
                  <label
                    htmlFor="recu-photo"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#D4AF37]/40 bg-black/40 px-4 py-6 text-center transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/5"
                  >
                    <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
                      <Camera className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-medium text-[#f6e29c]">
                      Prendre une photo ou choisir un reçu
                    </span>
                    <span className="mt-1 text-xs text-neutral-500">
                      JPG, PNG, WEBP — max 6 Mo
                    </span>
                    <input
                      id="recu-photo"
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                ) : (
                  <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-black/60 p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Aperçu du reçu"
                      className="max-h-48 w-full rounded-xl object-contain"
                    />
                    <div className="mt-2 flex items-center justify-between px-1 text-xs text-neutral-400">
                      <span className="truncate">{fichierRecu?.name}</span>
                      <button
                        type="button"
                        onClick={clearSelectedFile}
                        className="inline-flex items-center gap-1 text-[#ff8a93] hover:text-[#E63946]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Retirer
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-gold-solid flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                {submitting
                  ? "Enregistrement en cours..."
                  : "Enregistrer la dépense"}
              </button>
            </form>
          </div>
        </section>

        {/* Liste des dépenses */}
        <section className="lg:col-span-7">
          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 p-6">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Dépenses enregistrées
                </h2>
                <p className="text-xs text-neutral-400">
                  {depenses.length} justificatif(s) suivi(s)
                </p>
              </div>
            </div>

            {chargement ? (
              <div className="p-10 text-center text-sm text-[#D4AF37] animate-pulse">
                Chargement des dépenses...
              </div>
            ) : depenses.length === 0 ? (
              <div className="p-10 text-center text-sm text-neutral-500">
                Aucune dépense enregistrée pour le moment.
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {depenses.map((dep) => (
                  <div
                    key={dep.id}
                    className="flex flex-col gap-3 p-5 transition hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#f6e29c]">
                          {dep.categorie}
                        </span>
                        <span className="text-xs text-neutral-500">
                          {formatDateFR(dep.date)}
                        </span>
                        {dep.auteurEmail && (
                          <span className="text-[11px] text-neutral-500">
                            · par {dep.auteurEmail}
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-white">{dep.description}</p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="font-bold text-[#E63946]">
                        -{formatFCFA(dep.montant)}
                      </span>
                      {dep.recuUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRecuModal({
                              url: dep.recuUrl!,
                              title: `${dep.categorie} — ${dep.description}`,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-medium text-[#f6e29c] transition hover:bg-[#D4AF37]/20"
                        >
                          📸 Voir le reçu
                        </button>
                      ) : (
                        <span className="text-xs text-neutral-600">
                          Sans reçu
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <ReceiptModal
        url={recuModal?.url ?? null}
        title={recuModal?.title}
        onClose={() => setRecuModal(null)}
      />
    </main>
  );
}
