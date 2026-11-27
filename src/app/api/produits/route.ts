import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categorie = searchParams.get("categorie")?.trim();
    const q = searchParams.get("q")?.trim();

    const produits = await prisma.produit.findMany({
      where: {
        ...(categorie && categorie !== "Tous" ? { categorie } : {}),
        ...(q
          ? {
              OR: [
                { nom: { contains: q, mode: "insensitive" } },
                { categorie: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: [{ categorie: "asc" }, { nom: "asc" }],
    });

    return NextResponse.json(produits);
  } catch (error) {
    console.error("Erreur API produits:", error);
    return NextResponse.json(
      { error: "Erreur de lecture des produits" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || !["ADMIN", "ELEVEUR"].includes(profile.role)) {
      return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
    }

    const body = await request.json();
    const prix = Math.round(Number(body.prix));
    const stock = Math.max(0, Math.round(Number(body.stock ?? 0)));

    if (!body.nom?.trim() || !body.categorie?.trim() || !body.unite?.trim() || prix <= 0) {
      return NextResponse.json(
        { error: "Nom, catégorie, unité et prix positif requis." },
        { status: 400 }
      );
    }

    const nouveauProduit = await prisma.produit.create({
      data: {
        nom: body.nom.trim(),
        categorie: body.categorie.trim(),
        prix,
        unite: body.unite.trim(),
        stock,
      },
    });
    return NextResponse.json({ success: true, produit: nouveauProduit }, { status: 201 });
  } catch (error) {
    console.error("POST /api/produits error:", error);
    return NextResponse.json({ error: "Erreur de création" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || !["ADMIN", "ELEVEUR"].includes(profile.role)) {
      return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID produit invalide." }, { status: 400 });
    }

    const data: { stock?: number; prix?: number } = {};
    if (body.stock !== undefined) {
      const stock = Math.round(Number(body.stock));
      if (!Number.isFinite(stock) || stock < 0) {
        return NextResponse.json({ error: "Stock invalide." }, { status: 400 });
      }
      data.stock = stock;
    }
    if (body.prix !== undefined) {
      const prix = Math.round(Number(body.prix));
      if (!Number.isFinite(prix) || prix <= 0) {
        return NextResponse.json({ error: "Prix invalide." }, { status: 400 });
      }
      data.prix = prix;
    }

    const produit = await prisma.produit.update({
      where: { id },
      data,
    });
    return NextResponse.json({ success: true, produit });
  } catch (error) {
    console.error("PATCH /api/produits error:", error);
    return NextResponse.json({ error: "Erreur de mise à jour" }, { status: 500 });
  }
}
