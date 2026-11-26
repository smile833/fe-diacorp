import { CategorieProduit } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  let body: { productId?: string; quantity?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const quantity = Number(body.quantity);
  if (!body.productId || !Number.isSafeInteger(quantity) || quantity <= 0) {
    return NextResponse.json(
      { error: "Veuillez sélectionner un lot de poulets et une quantité entière positive." },
      { status: 400 }
    );
  }

  try {
    const product = await prisma.$transaction(async (transaction) => {
      const existing = await transaction.produit.findUnique({
        where: { id: body.productId },
      });
      if (!existing) throw new Error("Produit introuvable.");
      if (existing.categorie !== CategorieProduit.POULET) {
        throw new Error("La déclaration de mortalité s'applique uniquement aux poulets.");
      }

      const updatedCount = await transaction.produit.updateMany({
        where: {
          id: existing.id,
          stockDisponible: { gte: quantity },
        },
        data: {
          stockDisponible: { decrement: quantity },
          mortalite: { increment: quantity },
        },
      });
      if (updatedCount.count !== 1) {
        throw new Error(`Stock insuffisant : seulement ${existing.stockDisponible} poulets disponibles.`);
      }
      return transaction.produit.findUniqueOrThrow({ where: { id: existing.id } });
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors de l'enregistrement de la mortalité.";
    return NextResponse.json({ error: message }, { status: message === "Produit introuvable." ? 404 : 400 });
  }
}
