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
  if (!body.productId || !Number.isFinite(quantity) || quantity <= 0) {
    return NextResponse.json(
      { error: "Veuillez sélectionner un produit et une quantité positive." },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.produit.update({
      where: { id: body.productId },
      data: { stockDisponible: { increment: quantity } },
    });
    return NextResponse.json({ product: updated }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/stock/restock error:", error);
    return NextResponse.json(
      { error: "Impossible de réapprovisionner ce produit." },
      { status: 404 }
    );
  }
}
