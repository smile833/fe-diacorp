export interface Produit {
  id: number;
  nom: string;
  categorie: string;
  prix: number;
  unite: string;
  stock: number;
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
