export interface CategorieRow {
  id: number;
  nom: string;
  productCount?: number;
  createdAt?: string;
}

export async function fetchCategories(): Promise<CategorieRow[]> {
  const res = await fetch("/api/categories");
  const data = await res.json();
  if (!res.ok || !Array.isArray(data?.categories)) {
    throw new Error(data?.error || "Impossible de charger les catégories.");
  }
  return data.categories as CategorieRow[];
}

export async function createCategory(nom: string): Promise<CategorieRow> {
  const res = await fetch("/api/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nom }),
  });
  const data = await res.json();
  if (!res.ok || !data?.categorie) {
    throw new Error(data?.error || "Impossible d'ajouter la catégorie.");
  }
  return data.categorie as CategorieRow;
}

export async function updateCategory(
  id: number,
  nom: string
): Promise<CategorieRow> {
  const res = await fetch(`/api/categories/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nom }),
  });
  const data = await res.json();
  if (!res.ok || !data?.categorie) {
    throw new Error(data?.error || "Impossible de modifier la catégorie.");
  }
  return data.categorie as CategorieRow;
}

export async function deleteCategory(id: number): Promise<void> {
  const res = await fetch(`/api/categories/${id}`, {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || "Impossible de supprimer la catégorie.");
  }
}
