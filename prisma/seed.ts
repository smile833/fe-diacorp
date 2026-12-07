import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  await prisma.commande.deleteMany()
  await prisma.depense.deleteMany()
  await prisma.produit.deleteMany()
  await prisma.categorie.deleteMany()
  await prisma.client.deleteMany()

  // Catégories dynamiques du catalogue
  await prisma.categorie.createMany({
    data: [
      { nom: 'Chair' },
      { nom: 'Poussin' },
      { nom: 'Reproducteur' },
      { nom: 'Œuf' },
      { nom: 'Mil' },
      { nom: 'Service' },
    ],
  })

  // Création de tous vos produits (Races et types)
  await prisma.produit.createMany({
    data: [
      // --- POULETS DE CHAIR ---
      { nom: 'Poulet de Chair (Standard)', categorie: 'Chair', prix: 3500, unite: 'Unité', stock: 100 },
      { nom: 'Poulet Goliath (Chair)', categorie: 'Chair', prix: 4500, unite: 'Unité', stock: 50 },
      { nom: 'Poulet Kuroiler (Chair)', categorie: 'Chair', prix: 4000, unite: 'Unité', stock: 75 },

      // --- POUSSINS ---
      { nom: 'Poussin Goliath', categorie: 'Poussin', prix: 1500, unite: 'Unité', stock: 200 },
      { nom: 'Poussin Kuroiler', categorie: 'Poussin', prix: 1200, unite: 'Unité', stock: 200 },
      { nom: 'Poussin Race Locale', categorie: 'Poussin', prix: 800, unite: 'Unité', stock: 150 },

      // --- REPRODUCTEURS ---
      { nom: 'Reproducteur Goliath', categorie: 'Reproducteur', prix: 15000, unite: 'Unité', stock: 20 },
      { nom: 'Reproducteur Kuroiler', categorie: 'Reproducteur', prix: 12000, unite: 'Unité', stock: 15 },

      // --- OEUFS ---
      { nom: 'Œufs Goliath (Alvéole de 30)', categorie: 'Œuf', prix: 3000, unite: 'Alvéole', stock: 50 },
      { nom: 'Œufs Kuroiler (Alvéole de 30)', categorie: 'Œuf', prix: 2500, unite: 'Alvéole', stock: 40 },

      // --- MIL ---
      { nom: 'Mil Premium', categorie: 'Mil', prix: 38500, unite: 'Sac 100kg', stock: 40 },
      { nom: 'Mil en détail', categorie: 'Mil', prix: 400, unite: 'Kg', stock: 500 },

      // --- SERVICE ---
      { nom: 'Suivi & Entretien de Ferme (Mensuel)', categorie: 'Service', prix: 25000, unite: 'Forfait', stock: 999 },
    ]
  })

  await prisma.client.create({
    data: { nom: 'M. Diallo (Test)', telephone: '+223 70 00 00 00', email: 'diallo@test.com' }
  })

  console.log('✅ Catalogue complet (Races, Poussins, Œufs, Services) initialisé !')
}

main()
  .catch((e) => console.error(e))
  .finally(async () => await prisma.$disconnect())
