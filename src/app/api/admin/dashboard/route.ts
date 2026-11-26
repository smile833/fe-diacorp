import { CategorieProduit, StatutCommande } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const MONTH_LABELS = [
  "Jan", "Fév", "Mar", "Avr", "Mai", "Juin",
  "Juil", "Août", "Sep", "Oct", "Nov", "Déc",
];

export async function GET() {
  try {
    const [commandesPayees, toutesLesCommandes, depenses, produits] = await Promise.all([
      prisma.commande.findMany({
        where: { statut: StatutCommande.PAYEE },
        include: { lignes: { include: { produit: { select: { categorie: true } } } } },
        orderBy: { dateCreation: "asc" },
      }),
      prisma.commande.groupBy({
        by: ["statut"],
        _count: { _all: true },
      }),
      prisma.depense.findMany({ orderBy: { date: "desc" } }),
      prisma.produit.findMany({ orderBy: [{ categorie: "asc" }, { nom: "asc" }] }),
    ]);

    const totalRevenue = commandesPayees.reduce((total, commande) => total + commande.total, 0);
    const totalExpenses = depenses.reduce((total, depense) => total + depense.montant, 0);
    let chickenRevenue = 0;
    let milRevenue = 0;
    for (const commande of commandesPayees) {
      for (const ligne of commande.lignes) {
        const sousTotal = Math.round(ligne.quantite * ligne.prixUnitaire);
        if (ligne.produit.categorie === CategorieProduit.POULET) chickenRevenue += sousTotal;
        else milRevenue += sousTotal;
      }
    }

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    monthStart.setMonth(monthStart.getMonth() - 5);
    const monthlyMap = new Map<string, { key: string; label: string; revenue: number; expenses: number }>();
    for (let offset = 0; offset < 6; offset += 1) {
      const month = new Date(monthStart);
      month.setMonth(monthStart.getMonth() + offset);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, {
        key,
        label: `${MONTH_LABELS[month.getMonth()]} ${String(month.getFullYear()).slice(-2)}`,
        revenue: 0,
        expenses: 0,
      });
    }

    for (const commande of commandesPayees) {
      const date = commande.dateCreation;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const period = monthlyMap.get(key);
      if (period) period.revenue += commande.total;
    }
    for (const depense of depenses) {
      const key = `${depense.date.getFullYear()}-${String(depense.date.getMonth() + 1).padStart(2, "0")}`;
      const period = monthlyMap.get(key);
      if (period) period.expenses += depense.montant;
    }

    const statusCounts = Object.fromEntries(
      toutesLesCommandes.map(({ statut, _count }) => [statut, _count._all])
    );
    const produitsEnRupture = produits.filter((produit) => produit.stockDisponible <= 0);

    return NextResponse.json({
      kpis: {
        totalRevenue,
        totalExpenses,
        netProfit: totalRevenue - totalExpenses,
        totalOrders: Object.values(statusCounts).reduce((sum, count) => sum + count, 0),
        pendingOrders: statusCounts[StatutCommande.EN_ATTENTE] ?? 0,
        paidOrders: statusCounts[StatutCommande.PAYEE] ?? 0,
        lowStockCount: produitsEnRupture.length,
        totalMortality: produits.reduce((sum, produit) => sum + produit.mortalite, 0),
        chickenRevenue,
        milRevenue,
      },
      monthlySeries: Array.from(monthlyMap.values()),
      products: produits,
      lowStockProducts: produitsEnRupture,
      recentExpenses: depenses.slice(0, 12),
    });
  } catch (error) {
    console.error("GET /api/admin/dashboard error:", error);
    return NextResponse.json(
      { error: "Impossible de charger le tableau de bord." },
      { status: 500 }
    );
  }
}
