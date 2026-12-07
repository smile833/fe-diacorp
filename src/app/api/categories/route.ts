import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [categories, productCounts] = await Promise.all([
      prisma.categorie.findMany({ orderBy: { nom: "asc" } }),
      prisma.produit.groupBy({
        by: ["categorie"],
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map(
      productCounts.map((row) => [row.categorie, row._count._all])
    );

    return NextResponse.json({
      categories: categories.map((cat) => ({
        ...cat,
        productCount: countMap.get(cat.nom) ?? 0,
      })),
    });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les catégories." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || !["ADMIN", "ELEVEUR"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Accès non autorisé." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const nom = String(body?.nom || "").trim();

    if (!nom) {
      return NextResponse.json(
        { error: "Le nom de la catégorie est requis." },
        { status: 400 }
      );
    }

    const duplicate = await prisma.categorie.findFirst({
      where: { nom: { equals: nom, mode: "insensitive" } },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "Cette catégorie existe déjà." },
        { status: 409 }
      );
    }

    const categorie = await prisma.categorie.create({
      data: { nom },
    });

    const productCount = await prisma.produit.count({
      where: { categorie: nom },
    });

    return NextResponse.json(
      { success: true, categorie: { ...categorie, productCount } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json(
      { error: "Impossible de créer la catégorie." },
      { status: 500 }
    );
  }
}
