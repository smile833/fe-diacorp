import { CategorieProduit } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const query = searchParams.get("q")?.trim();
  const categorie =
    category === "POULET" || category === "MIL"
      ? (category as CategorieProduit)
      : undefined;

  try {
    const produits = await prisma.produit.findMany({
      where: {
        ...(categorie ? { categorie } : {}),
        ...(query
          ? {
              OR: [
                { nom: { contains: query } },
                { description: { contains: query } },
              ],
            }
          : {}),
      },
      orderBy: [{ categorie: "asc" }, { nom: "asc" }],
    });

    return NextResponse.json({
      products: produits.map((produit) => ({
        id: produit.id,
        name: produit.nom,
        category: produit.categorie,
        description: produit.description,
        price: produit.prix,
        unit: produit.unite,
        stockQty: produit.stockDisponible,
        mortalityCount: produit.mortalite,
        featured: false,
        badge: null,
      })),
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les produits." },
      { status: 500 }
    );
  }
}
