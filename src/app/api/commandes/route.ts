import { StatutCommande } from "@prisma/client";
import { NextResponse } from "next/server";
import { ErreurCommande, creerCommande } from "@/lib/commandes";
import { prisma } from "@/lib/prisma";

const statuts = Object.values(StatutCommande);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const parPage = 10;
  const statut = searchParams.get("statut");
  if (statut && !statuts.includes(statut as StatutCommande)) {
    return NextResponse.json({ error: "Statut de commande invalide." }, { status: 400 });
  }

  const where = statut ? { statut: statut as StatutCommande } : {};

  try {
    const [commandes, total, chiffreAffaires] = await Promise.all([
      prisma.commande.findMany({
        where,
        include: {
          client: { select: { id: true, nom: true, email: true } },
          lignes: { include: { produit: true } },
        },
        orderBy: { dateCreation: "desc" },
        skip: (page - 1) * parPage,
        take: parPage,
      }),
      prisma.commande.count({ where }),
      prisma.commande.aggregate({
        where: { statut: StatutCommande.PAYEE },
        _sum: { total: true },
      }),
    ]);

    return NextResponse.json({
      commandes,
      total,
      page,
      parPage,
      totalPages: Math.max(1, Math.ceil(total / parPage)),
      chiffreAffaires: chiffreAffaires._sum.total ?? 0,
    });
  } catch (error) {
    console.error("GET /api/commandes error:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les commandes." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: {
    nomClient?: string;
    emailClient?: string;
    produitId?: string;
    quantite?: number;
    articles?: Array<{ produitId: string; quantite: number }>;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const articles =
    body.articles ??
    (body.produitId ? [{ produitId: body.produitId, quantite: Number(body.quantite) }] : []);

  try {
    const commande = await creerCommande({
      nomClient: body.nomClient ?? "",
      emailClient: body.emailClient ?? "",
      articles,
    });
    return NextResponse.json({ commande }, { status: 201 });
  } catch (error) {
    if (error instanceof ErreurCommande) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("POST /api/commandes error:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la commande." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  let body: {
    commandeId?: string;
    statut?: string;
    referenceMobileMoney?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const commandeId = body.commandeId?.trim();
  const reference = body.referenceMobileMoney?.trim();
  if (!commandeId || (!body.statut && !reference)) {
    return NextResponse.json(
      { error: "Une commande et une modification sont requises." },
      { status: 400 }
    );
  }
  if (body.statut && !statuts.includes(body.statut as StatutCommande)) {
    return NextResponse.json({ error: "Statut de commande invalide." }, { status: 400 });
  }
  if (body.referenceMobileMoney !== undefined && (!reference || reference.length < 4)) {
    return NextResponse.json(
      { error: "La référence Mobile Money doit contenir au moins 4 caractères." },
      { status: 400 }
    );
  }

  try {
    const commande = await prisma.commande.findUnique({
      where: { id: commandeId },
    });
    if (!commande) {
      return NextResponse.json({ error: "Commande introuvable." }, { status: 404 });
    }
    if (body.statut === StatutCommande.PAYEE && !commande.referenceMobileMoney && !reference) {
      return NextResponse.json(
        { error: "Une référence Mobile Money est requise avant validation du paiement." },
        { status: 400 }
      );
    }

    const updated = await prisma.commande.update({
      where: { id: commandeId },
      data: {
        ...(body.statut ? { statut: body.statut as StatutCommande } : {}),
        ...(reference ? { referenceMobileMoney: reference } : {}),
      },
      include: {
        client: { select: { id: true, nom: true, email: true } },
        lignes: { include: { produit: true } },
      },
    });
    return NextResponse.json({ commande: updated });
  } catch (error) {
    console.error("PATCH /api/commandes error:", error);
    return NextResponse.json(
      { error: "Impossible de mettre à jour la commande." },
      { status: 500 }
    );
  }
}
