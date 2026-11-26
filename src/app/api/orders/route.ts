import { StatutCommande } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { ErreurCommande, creerCommande } from "@/lib/commandes";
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

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const limit = Math.max(1, Math.min(50, Number.parseInt(searchParams.get("limit") || "10", 10) || 10));
  const requestedStatus = searchParams.get("status");
  const status = requestedStatus && requestedStatus !== "ALL"
    ? statutDepuisAncienneApi[requestedStatus]
    : undefined;
  if (requestedStatus && requestedStatus !== "ALL" && !status) {
    return NextResponse.json({ error: "Statut de commande invalide." }, { status: 400 });
  }

  const query = searchParams.get("q")?.trim();
  const where = {
    ...(status ? { statut: status } : {}),
    ...(query
      ? {
          OR: [
            { id: { contains: query } },
            { referenceMobileMoney: { contains: query } },
            { client: { nom: { contains: query } } },
            { client: { email: { contains: query } } },
            { lignes: { some: { produit: { nom: { contains: query } } } } },
          ],
        }
      : {}),
  };

  try {
    const [total, commandes] = await Promise.all([
      prisma.commande.count({ where }),
      prisma.commande.findMany({
        where,
        include: {
          client: true,
          lignes: { include: { produit: true } },
        },
        orderBy: { dateCreation: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      orders: commandes.map((commande) => ({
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
      })),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les commandes." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    items?: Array<{ productId: string; quantity: number }>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  if (!body.customerName?.trim() || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Le nom du client et au moins un article sont requis." },
      { status: 400 }
    );
  }

  const fallbackEmail = body.customerPhone
    ? `client-${body.customerPhone.replace(/\D/g, "") || "inconnu"}@fediacorp.local`
    : "";
  try {
    const commande = await creerCommande({
      nomClient: body.customerName,
      emailClient: body.customerEmail || fallbackEmail,
      articles: body.items.map((item) => ({
        produitId: item.productId,
        quantite: Number(item.quantity),
      })),
    });
    return NextResponse.json({ order: commande }, { status: 201 });
  } catch (error) {
    if (error instanceof ErreurCommande) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la commande." },
      { status: 500 }
    );
  }
}
