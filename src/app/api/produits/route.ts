import { CategorieProduit, UniteProduit } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const categories = Object.values(CategorieProduit);
const unites = Object.values(UniteProduit);

export async function GET() {
  try {
    const produits = await prisma.produit.findMany({
      orderBy: [{ categorie: "asc" }, { nom: "asc" }],
    });
    return NextResponse.json({ produits });
  } catch (error) {
    console.error("GET /api/produits error:", error);
    return NextResponse.json(
      { error: "Impossible de charger les produits." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const nom = typeof body.nom === "string" ? body.nom.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const prix = Number(body.prix);
  const stockDisponible = Number(body.stockDisponible);
  const categorie = body.categorie;
  const unite = body.unite;

  if (
    !nom ||
    !Number.isSafeInteger(prix) ||
    prix <= 0 ||
    !Number.isFinite(stockDisponible) ||
    stockDisponible < 0 ||
    typeof categorie !== "string" ||
    !categories.includes(categorie as CategorieProduit) ||
    typeof unite !== "string" ||
    !unites.includes(unite as UniteProduit)
  ) {
    return NextResponse.json(
      { error: "Nom, prix, stock, catégorie et unité valides sont requis." },
      { status: 400 }
    );
  }

  try {
    const produit = await prisma.produit.create({
      data: {
        nom,
        description,
        prix,
        stockDisponible,
        categorie: categorie as CategorieProduit,
        unite: unite as UniteProduit,
      },
    });
    return NextResponse.json({ produit }, { status: 201 });
  } catch (error) {
    console.error("POST /api/produits error:", error);
    return NextResponse.json(
      { error: "Impossible d'ajouter le produit." },
      { status: 500 }
    );
  }
}
