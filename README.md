# FE-DIA Corp.

Application de vente de poulets et de mil à Bamako, avec catalogue client, commandes Mobile Money et tableau de bord administratif.

## Démarrage

1. Copiez `.env.example` vers `.env.local` et renseignez le numéro Mobile Money officiel.
2. Installez les dépendances et préparez la base SQLite :

   ```bash
   npm install
   npx prisma db push
   npx prisma generate
   npm run db:seed
   ```

3. Lancez l’application :

   ```bash
   npm run dev
   ```

Les pages sont disponibles sur `/client` et `/admin`. Le seed crée `admin@fediacorp.ml`, `client@test.com` et les trois produits de démonstration. La base locale se trouve dans `prisma/dev.db`.

## API

- `GET/POST /api/produits` : catalogue et création de produits.
- `GET/POST/PATCH /api/commandes` : commandes, références Mobile Money et statuts.
- `GET/POST /api/depenses` : dépenses et total cumulé.

Les anciennes routes anglaises restent disponibles comme adaptateurs de compatibilité.

> Les routes administratives n’ont pas encore de mécanisme d’authentification. Ajoutez-en un avant tout déploiement public.
