import { UniteProduit } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  let body: {
    productId?: string;
    operation?: "ADD_BAGS_AS_KG" | "REMOVE_BAGS" | "SET_BAG_WEIGHT";
    bagsCount?: number;
    bagWeightKg?: number;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  if (!body.productId || !body.operation) {
    return NextResponse.json(
      { error: "Produit mil et opération requis." },
      { status: 400 }
    );
  }
  if (body.operation === "SET_BAG_WEIGHT") {
    return NextResponse.json(
      { error: "La configuration du poids des sacs n'est pas prise en charge par le catalogue actuel." },
      { status: 400 }
    );
  }

  const bags = Number(body.bagsCount);
  const weight = Number(body.bagWeightKg ?? 100);
  if (!Number.isFinite(bags) || bags <= 0 || !Number.isFinite(weight) || weight <= 0) {
    return NextResponse.json(
      { error: "Le nombre de sacs et leur poids doivent être positifs." },
      { status: 400 }
    );
  }
  const kgDelta = (body.operation === "ADD_BAGS_AS_KG" ? 1 : -1) * bags * weight;

  try {
    const result = await prisma.$transaction(async (transaction) => {
      const product = await transaction.produit.findUnique({
        where: { id: body.productId },
      });
      if (!product) throw new Error("Produit introuvable.");
      if (product.categorie !== "MIL" || product.unite !== UniteProduit.KG) {
        throw new Error("La conversion sac/kg s'applique uniquement au mil vendu au kilogramme.");
      }

      const updatedCount = await transaction.produit.updateMany({
        where: {
          id: product.id,
          ...(kgDelta < 0
            ? { stockDisponible: { gte: Math.abs(kgDelta) } }
            : {}),
        },
        data: { stockDisponible: { increment: kgDelta } },
      });
      if (updatedCount.count !== 1) {
        throw new Error(`Stock insuffisant : ${product.stockDisponible} kg disponibles.`);
      }

      return transaction.produit.findUniqueOrThrow({ where: { id: product.id } });
    });
    return NextResponse.json({ product: result, kgDelta }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors de la conversion sac/kg.";
    return NextResponse.json({ error: message }, { status: message === "Produit introuvable." ? 404 : 400 });
  }
}
