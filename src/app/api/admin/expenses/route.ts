import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [depenses, total] = await Promise.all([
      prisma.depense.findMany({ orderBy: { date: "desc" } }),
      prisma.depense.aggregate({ _sum: { montant: true } }),
    ]);
    return NextResponse.json({
      expenses: depenses.map((depense) => ({
        id: depense.id,
        title: depense.description,
        category: depense.categorie,
        amount: depense.montant,
        date: depense.date,
      })),
      total: total._sum.montant ?? 0,
    });
  } catch (error) {
    console.error("GET /api/admin/expenses error:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les dépenses." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: { title?: string; category?: string; amount?: number; date?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const description = body.title?.trim();
  const categorie = body.category?.trim();
  const montant = Number(body.amount);
  const date = body.date ? new Date(body.date) : new Date();
  if (
    !description ||
    !categorie ||
    !Number.isSafeInteger(montant) ||
    montant <= 0 ||
    Number.isNaN(date.getTime())
  ) {
    return NextResponse.json(
      { error: "Intitulé, catégorie et montant positif requis." },
      { status: 400 }
    );
  }

  try {
    const depense = await prisma.depense.create({
      data: { description, categorie, montant, date },
    });
    return NextResponse.json({ expense: depense }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/expenses error:", error);
    return NextResponse.json(
      { error: "Impossible d'enregistrer la dépense." },
      { status: 500 }
    );
  }
}
