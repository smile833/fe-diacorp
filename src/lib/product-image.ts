export interface Produit {
  id: number;
  nom: string;
  categorie: string;
  prix: number;
  unite: string;
  stock: number;
  imageUrl?: string | null;
}

export interface UpdateProduitPayload {
  nom?: string;
  categorie?: string;
  prix?: number;
  unite?: string;
  stock?: number;
  imageUrl?: string | null;
}

export async function uploadProduitImage(
  produitId: number,
  file: File
): Promise<Produit> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("produitId", String(produitId));

  const res = await fetch("/api/upload-image", {
    method: "POST",
    body: formData,
  });

  const data = await res.json();
  if (!res.ok || !data?.produit) {
    throw new Error(data?.error || "Impossible d'enregistrer l'image.");
  }

  return data.produit as Produit;
}

export async function updateProduit(
  produitId: number,
  payload: UpdateProduitPayload
): Promise<Produit> {
  const res = await fetch(`/api/produits/${produitId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json();
  if (!res.ok || !data?.produit) {
    throw new Error(data?.error || "Impossible de mettre à jour le produit.");
  }

  return data.produit as Produit;
}
