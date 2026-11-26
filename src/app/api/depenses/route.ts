import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [depenses, total] = await Promise.all([
      prisma.depense.findMany({ orderBy: { date: "desc" } }),
      prisma.depense.aggregate({ _sum: { montant: true } }),
    ]);
    return NextResponse.json({
      depenses,
      total: total._sum.montant ?? 0,
    });
  } catch (error) {
    console.error("GET /api/depenses error:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les dépenses." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: {
    description?: string;
    categorie?: string;
    montant?: number;
    date?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const description = body.description?.trim();
  const categorie = body.categorie?.trim();
  const montant = Number(body.montant);
  const date = body.date ? new Date(body.date) : new Date();
  if (
    !description ||
    !categorie ||
    !Number.isSafeInteger(montant) ||
    montant <= 0 ||
    Number.isNaN(date.getTime())
  ) {
    return NextResponse.json(
      { error: "Description, catégorie, montant positif et date valide sont requis." },
      { status: 400 }
    );
  }

  try {
    const depense = await prisma.depense.create({
      data: { description, categorie, montant, date },
    });
    return NextResponse.json({ depense }, { status: 201 });
  } catch (error) {
    console.error("POST /api/depenses error:", error);
    return NextResponse.json(
      { error: "Impossible d'enregistrer la dépense." },
      { status: 500 }
    );
  }
}
