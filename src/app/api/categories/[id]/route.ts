import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
        { error: "ID catégorie invalide." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const nom = String(body?.nom || "").trim();
    if (!nom) {
      return NextResponse.json(
        { error: "Le nom de la catégorie ne peut pas être vide." },
        { status: 400 }
      );
    }

    const existing = await prisma.categorie.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Catégorie introuvable." },
        { status: 404 }
      );
    }

    const duplicate = await prisma.categorie.findFirst({
      where: {
        id: { not: id },
        nom: { equals: nom, mode: "insensitive" },
      },
    });
    if (duplicate) {
      return NextResponse.json(
        { error: "Une catégorie portant ce nom existe déjà." },
        { status: 409 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cat = await tx.categorie.update({
        where: { id },
        data: { nom },
      });

      if (existing.nom !== nom) {
        await tx.produit.updateMany({
          where: { categorie: existing.nom },
          data: { categorie: nom },
        });
      }

      return cat;
    });

    const productCount = await prisma.produit.count({
      where: { categorie: updated.nom },
    });

    return NextResponse.json({
      success: true,
      categorie: { ...updated, productCount },
    });
  } catch (error) {
    console.error("PATCH /api/categories/[id] error:", error);
    return NextResponse.json(
      { error: "Impossible de modifier la catégorie." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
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
        { error: "ID catégorie invalide." },
        { status: 400 }
      );
    }

    const existing = await prisma.categorie.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "Catégorie introuvable." },
        { status: 404 }
      );
    }

    await prisma.categorie.delete({ where: { id } });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("DELETE /api/categories/[id] error:", error);
    return NextResponse.json(
      { error: "Impossible de supprimer la catégorie." },
      { status: 500 }
    );
  }
}
