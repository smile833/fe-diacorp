import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const emailArg = process.argv[2]?.trim().toLowerCase();
  const roleArg = (process.argv[3]?.trim().toUpperCase() || "ADMIN") as
    | "ADMIN"
    | "ELEVEUR"
    | "CLIENT";

  if (!["ADMIN", "ELEVEUR", "CLIENT"].includes(roleArg)) {
    console.error("Rôle invalide. Utilisez : ADMIN, ELEVEUR ou CLIENT.");
    process.exit(1);
  }

  if (!emailArg) {
    // Promouvoir le tout premier utilisateur inscrit en ADMIN
    const firstUser = await prisma.utilisateur.findFirst({
      orderBy: { createdAt: "asc" },
    });
    if (!firstUser) {
      console.log(
        "Aucun utilisateur en base pour le moment. Le premier inscrit via /login sera automatiquement ADMIN."
      );
      return;
    }
    const updated = await prisma.utilisateur.update({
      where: { id: firstUser.id },
      data: { role: "ADMIN" },
    });
    console.log(`✅ Premier utilisateur promu ADMIN : ${updated.email}`);
    return;
  }

  const user = await prisma.utilisateur.upsert({
    where: { email: emailArg },
    update: { role: roleArg },
    create: {
      email: emailArg,
      nom: emailArg.split("@")[0] || "Utilisateur FE-DIA",
      role: roleArg,
    },
  });

  console.log(`✅ Rôle mis à jour pour ${user.email} -> ${user.role}`);
}

main()
  .catch((err) => {
    console.error("❌ Erreur :", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
