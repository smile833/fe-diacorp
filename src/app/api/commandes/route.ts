import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getCurrentUserWithRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function parseDateParam(value: string, boundary: "start" | "end"): Date | null {
  const trimmed = value.trim();
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
  const iso = isDateOnly
    ? `${trimmed}T${boundary === "start" ? "00:00:00.000Z" : "23:59:59.999Z"}`
    : trimmed;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const statut = searchParams.get("statut")?.trim();
    const debutRaw = searchParams.get("debut");
    const finRaw = searchParams.get("fin");

    const where: Prisma.CommandeWhereInput = {};
    if (statut && statut !== "Tous") {
      where.statut = statut;
    }

    const createdAtFilter: Prisma.DateTimeFilter = {};
    if (debutRaw) {
      const gte = parseDateParam(debutRaw, "start");
      if (!gte) {
        return NextResponse.json(
          { error: "Paramètre 'debut' invalide (format attendu : YYYY-MM-DD)." },
          { status: 400 }
        );
      }
      createdAtFilter.gte = gte;
    }
    if (finRaw) {
      const lte = parseDateParam(finRaw, "end");
      if (!lte) {
        return NextResponse.json(
          { error: "Paramètre 'fin' invalide (format attendu : YYYY-MM-DD)." },
          { status: 400 }
        );
      }
      createdAtFilter.lte = lte;
    }
    if (createdAtFilter.gte || createdAtFilter.lte) {
      where.createdAt = createdAtFilter;
    }

    const commandes = await prisma.commande.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(commandes);
  } catch (error) {
    console.error("GET /api/commandes error:", error);
    return NextResponse.json({ error: "Erreur de lecture" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const clientNom = String(body.clientNom || "Client Boutique").trim();
    const produitNom = String(body.produitNom || "").trim();
    const produitId = body.produitId ? Number(body.produitId) : null;
    const quantite = Math.max(1, Math.round(Number(body.quantite || 1)));
    const reference = body.reference ? String(body.reference).trim() : null;
    const telephone = body.telephone ? String(body.telephone).trim() : null;

    if (!produitNom && !produitId) {
      return NextResponse.json(
        { error: "Le produit commandé est requis." },
        { status: 400 }
      );
    }

    const commande = await prisma.$transaction(async (tx) => {
      const produit = produitId
        ? await tx.produit.findUnique({ where: { id: produitId } })
        : await tx.produit.findFirst({ where: { nom: produitNom } });

      let finalProduitNom = produitNom;
      let finalMontant = Math.round(Number(body.montant || 0));

      if (produit) {
        if (produit.stock < quantite) {
          throw new Error(
            `Stock insuffisant pour ${produit.nom} (disponible : ${produit.stock}).`
          );
        }
        await tx.produit.update({
          where: { id: produit.id },
          data: { stock: { decrement: quantite } },
        });
        finalProduitNom = produit.nom;
        finalMontant = produit.prix * quantite;
      } else if (finalMontant <= 0) {
        throw new Error("Montant de commande invalide.");
      }

      if (telephone) {
        const existingClient = await tx.client.findFirst({
          where: { telephone },
        });
        if (!existingClient) {
          await tx.client.create({
            data: { nom: clientNom, telephone },
          });
        }
      }

      return tx.commande.create({
        data: {
          clientNom,
          produitNom: finalProduitNom,
          quantite,
          montant: finalMontant,
          reference,
          statut: reference ? "Payée (MoMo)" : "En attente",
        },
      });
    });

    return NextResponse.json({ success: true, commande }, { status: 201 });
  } catch (error) {
    console.error("POST /api/commandes error:", error);
    const message =
      error instanceof Error ? error.message : "Erreur serveur lors de la commande";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { profile } = await getCurrentUserWithRole();
    if (!profile || !["ADMIN", "ELEVEUR"].includes(profile.role)) {
      return NextResponse.json({ error: "Accès non autorisé." }, { status: 403 });
    }

    const body = await request.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID commande invalide." }, { status: 400 });
    }

    const data: { statut?: string; reference?: string | null } = {};
    if (body.statut) data.statut = String(body.statut).trim();
    if (body.reference !== undefined) {
      data.reference = body.reference ? String(body.reference).trim() : null;
    }

    const commande = await prisma.commande.update({
      where: { id },
      data,
    });

    return NextResponse.json({ success: true, commande });
  } catch (error) {
    console.error("PATCH /api/commandes error:", error);
    return NextResponse.json(
      { error: "Impossible de mettre à jour la commande." },
      { status: 500 }
    );
  }
}
