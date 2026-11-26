import {
  CategorieProduit,
  PrismaClient,
  RoleUtilisateur,
  UniteProduit,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.utilisateur.upsert({
    where: { email: "admin@fediacorp.ml" },
    update: { nom: "Administrateur FE-DIA", role: RoleUtilisateur.ADMIN },
    create: {
      email: "admin@fediacorp.ml",
      nom: "Administrateur FE-DIA",
      role: RoleUtilisateur.ADMIN,
    },
  });

  await prisma.utilisateur.upsert({
    where: { email: "client@test.com" },
    update: { nom: "Client Test", role: RoleUtilisateur.CLIENT },
    create: {
      email: "client@test.com",
      nom: "Client Test",
      role: RoleUtilisateur.CLIENT,
    },
  });

  const produits = [
    {
      id: "poulet-de-chair",
      nom: "Poulet de Chair",
      description: "Élevé sous haute biosécurité.",
      categorie: CategorieProduit.POULET,
      prix: 3500,
      unite: UniteProduit.UNITE,
      stockDisponible: 100,
    },
    {
      id: "mil-sac-100kg",
      nom: "Sac de Mil (100 kg)",
      description: "Mil purifié, qualité premium.",
      categorie: CategorieProduit.MIL,
      prix: 38500,
      unite: UniteProduit.SAC_100KG,
      stockDisponible: 30,
    },
    {
      id: "mil-au-kg",
      nom: "Mil au Kg",
      description: "Mil premium vendu au kilogramme.",
      categorie: CategorieProduit.MIL,
      prix: 400,
      unite: UniteProduit.KG,
      stockDisponible: 3000,
    },
  ];

  for (const produit of produits) {
    await prisma.produit.upsert({
      where: { id: produit.id },
      update: produit,
      create: produit,
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error("Erreur lors de l'initialisation des données :", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
