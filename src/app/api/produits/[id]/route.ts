import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface UpdateProduitBody {
  nom?: unknown;
  categorie?: unknown;
  prix?: unknown;
  unite?: unknown;
  stock?: unknown;
  imageUrl?: unknown;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || !["ADMIN", "ELEVEUR"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 403 }
      );
    }

    const { id: rawId } = await context.params;
    const id = Number(rawId);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "ID produit invalide." },
        { status: 400 }
      );
    }

    let body: UpdateProduitBody;
    try {
      body = (await request.json()) as UpdateProduitBody;
    } catch {
      return NextResponse.json(
        { error: "Corps JSON invalide." },
        { status: 400 }
      );
    }

    const data: {
      nom?: string;
      categorie?: string;
      prix?: number;
      unite?: string;
      stock?: number;
      imageUrl?: string | null;
    } = {};

    if (body.nom !== undefined) {
      const nom = String(body.nom).trim();
      if (!nom) {
        return NextResponse.json(
          { error: "Le nom du produit ne peut pas être vide." },
          { status: 400 }
        );
      }
      data.nom = nom;
    }

    if (body.categorie !== undefined) {
      const categorie = String(body.categorie).trim();
      if (!categorie) {
        return NextResponse.json(
          { error: "La catégorie ne peut pas être vide." },
          { status: 400 }
        );
      }
      data.categorie = categorie;
    }

    if (body.unite !== undefined) {
      const unite = String(body.unite).trim();
      if (!unite) {
        return NextResponse.json(
          { error: "L'unité ne peut pas être vide." },
          { status: 400 }
        );
      }
      data.unite = unite;
    }

    if (body.prix !== undefined) {
      const prix = Math.round(Number(body.prix));
      if (!Number.isSafeInteger(prix) || prix <= 0) {
        return NextResponse.json(
          { error: "Le prix doit être un entier positif." },
          { status: 400 }
        );
      }
      data.prix = prix;
    }

    if (body.stock !== undefined) {
      const stock = Math.round(Number(body.stock));
      if (!Number.isSafeInteger(stock) || stock < 0) {
        return NextResponse.json(
          { error: "Le stock doit être un entier positif ou nul." },
          { status: 400 }
        );
      }
      data.stock = stock;
    }

    if (body.imageUrl !== undefined) {
      if (body.imageUrl === null || body.imageUrl === "") {
        data.imageUrl = null;
      } else {
        data.imageUrl = String(body.imageUrl).trim();
      }
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Aucune donnée à mettre à jour." },
        { status: 400 }
      );
    }

    const existing = await prisma.produit.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Produit introuvable." },
        { status: 404 }
      );
    }

    const produit = await prisma.produit.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, produit });
  } catch (error) {
    console.error("PATCH /api/produits/[id] error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du produit." },
      { status: 500 }
    );
  }
}
