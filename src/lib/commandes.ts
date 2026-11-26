import { RoleUtilisateur } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ArticleCommande {
  produitId: string;
  quantite: number;
}

export class ErreurCommande extends Error {
  constructor(
    message: string,
    readonly status: number = 400
  ) {
    super(message);
  }
}

export async function creerCommande(input: {
  nomClient: string;
  emailClient: string;
  articles: ArticleCommande[];
}) {
  const nomClient = input.nomClient.trim();
  const emailClient = input.emailClient.trim().toLowerCase();
  if (!nomClient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailClient)) {
    throw new ErreurCommande("Un nom et une adresse e-mail valides sont requis.");
  }

  if (!Array.isArray(input.articles) || input.articles.length === 0) {
    throw new ErreurCommande("La commande doit contenir au moins un produit.");
  }

  const quantites = new Map<string, number>();
  for (const article of input.articles) {
    const produitId = article.produitId?.trim();
    const quantite = Number(article.quantite);
    if (!produitId || !Number.isFinite(quantite) || quantite <= 0) {
      throw new ErreurCommande("Chaque produit doit avoir une quantité positive.");
    }
    quantites.set(produitId, (quantites.get(produitId) ?? 0) + quantite);
  }

  return prisma.$transaction(async (transaction) => {
    let client = await transaction.utilisateur.findUnique({
      where: { email: emailClient },
    });

    if (client?.role === RoleUtilisateur.ADMIN) {
      throw new ErreurCommande("Cette adresse e-mail ne peut pas être utilisée comme client.", 409);
    }

    client = client
      ? await transaction.utilisateur.update({
          where: { id: client.id },
          data: { nom: nomClient },
        })
      : await transaction.utilisateur.create({
          data: {
            email: emailClient,
            nom: nomClient,
            role: RoleUtilisateur.CLIENT,
          },
        });

    const produits = await transaction.produit.findMany({
      where: { id: { in: [...quantites.keys()] } },
    });
    const produitsParId = new Map(produits.map((produit) => [produit.id, produit]));
    const lignes = [];
    let total = 0;

    for (const [produitId, quantite] of quantites) {
      const produit = produitsParId.get(produitId);
      if (!produit) {
        throw new ErreurCommande("Un produit demandé n'existe plus.", 404);
      }

      const sousTotal = Math.round(produit.prix * quantite);
      if (!Number.isSafeInteger(sousTotal) || !Number.isSafeInteger(total + sousTotal)) {
        throw new ErreurCommande("Le montant de la commande est trop élevé.");
      }

      const stockMisAJour = await transaction.produit.updateMany({
        where: { id: produitId, stockDisponible: { gte: quantite } },
        data: { stockDisponible: { decrement: quantite } },
      });
      if (stockMisAJour.count !== 1) {
        throw new ErreurCommande(
          `Stock insuffisant pour ${produit.nom} (disponible : ${produit.stockDisponible} ${produit.unite}).`,
          409
        );
      }

      total += sousTotal;
      lignes.push({
        produitId,
        quantite,
        prixUnitaire: produit.prix,
      });
    }

    return transaction.commande.create({
      data: {
        clientId: client.id,
        total,
        lignes: { create: lignes },
      },
      include: {
        client: true,
        lignes: { include: { produit: true } },
      },
    });
  });
}
