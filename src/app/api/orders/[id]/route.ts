import { StatutCommande } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const statutDepuisAncienneApi: Record<string, StatutCommande | undefined> = {
  PENDING: StatutCommande.EN_ATTENTE,
  PAID: StatutCommande.PAYEE,
  DELIVERED: StatutCommande.LIVREE,
};

function statutVersAncienneApi(statut: StatutCommande) {
  if (statut === StatutCommande.PAYEE) return "PAID";
  if (statut === StatutCommande.LIVREE) return "DELIVERED";
  return "PENDING";
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const commande = await prisma.commande.findUnique({
      where: { id },
      include: {
        client: true,
        lignes: { include: { produit: true } },
      },
    });
    if (!commande) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }

    return NextResponse.json({
      order: {
        id: commande.id,
        orderNumber: commande.id,
        status: statutVersAncienneApi(commande.statut),
        totalAmount: commande.total,
        transactionRef: commande.referenceMobileMoney,
        createdAt: commande.dateCreation,
        customer: {
          name: commande.client.nom,
          email: commande.client.email,
          phone: "",
        },
        items: commande.lignes.map((ligne) => ({
          id: ligne.id,
          productId: ligne.produitId,
          product: {
            id: ligne.produit.id,
            name: ligne.produit.nom,
            category: ligne.produit.categorie,
            unit: ligne.produit.unite,
          },
          quantity: ligne.quantite,
          unitLabel: ligne.produit.unite,
          unitPrice: ligne.prixUnitaire,
          subtotal: Math.round(ligne.quantite * ligne.prixUnitaire),
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Erreur lors du chargement de la commande." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let body: { status?: string; transactionRef?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const status = body.status ? statutDepuisAncienneApi[body.status] : undefined;
  if (body.status && !status) {
    return NextResponse.json(
      { error: "Statut invalide. Les statuts disponibles sont PENDING, PAID et DELIVERED." },
      { status: 400 }
    );
  }

  const reference = body.transactionRef?.trim();
  if (body.transactionRef !== undefined && (!reference || reference.length < 4)) {
    return NextResponse.json(
      { error: "La référence Mobile Money doit contenir au moins 4 caractères." },
      { status: 400 }
    );
  }

  try {
    const existing = await prisma.commande.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }
    if (!status && !reference) {
      return NextResponse.json({ error: "Aucune modification fournie." }, { status: 400 });
    }
    if (status === StatutCommande.PAYEE && !existing.referenceMobileMoney && !reference) {
      return NextResponse.json(
        { error: "Une référence de transaction est requise avant validation." },
        { status: 400 }
      );
    }

    const commande = await prisma.commande.update({
      where: { id },
      data: {
        ...(status ? { statut: status } : {}),
        ...(reference ? { referenceMobileMoney: reference } : {}),
      },
      include: {
        client: true,
        lignes: { include: { produit: true } },
      },
    });
    return NextResponse.json({ order: commande });
  } catch (error) {
    console.error("PATCH /api/orders/[id] error:", error);
    return NextResponse.json(
      { error: "Impossible de mettre à jour la commande." },
      { status: 500 }
    );
  }
}
