# Tasks

## 1. Configuration MySQL locale (.env & Prisma)

- [x] 1.1 Créer `.env` à partir de `.env.example` avec `DATABASE_URL="mysql://developer:Developer2026!@localhost:13306/dev_database"`, `CORS_ORIGIN="http://localhost:3000"` et des secrets `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` générés aléatoirement ; vérifier que `.env` existe et reste ignoré par `.gitignore`.
- [x] 1.2 Exécuter `npm run prisma:generate`, `npm run prisma:migrate` et `npm run prisma:seed` contre `localhost:13306/dev_database` et vérifier que toutes les migrations s'appliquent et que le seed réussit sans erreur (en encodant `!` en `%21` si nécessaire).
- [x] 1.3 Vérifier la connexion réelle au démarrage avec `npm run lint` et un démarrage rapide du serveur (`npm run dev`), en confirmant l'absence du message de repli vers `.data/quizarena-store.json`.

## 2. Pipeline CI GitHub Actions

- [x] 2.1 Créer `.github/workflows/ci.yml` déclenché sur `push` et `pull_request` vers `main`, incluant l'installation des dépendances, `npm run prisma:generate`, `npm run lint` (`tsc --noEmit`) et `npm run build` (`vite build`) ; vérifier la syntaxe YAML du workflow.
- [x] 2.2 Ajouter dans `.github/workflows/ci.yml` un service `mysql:8.0` avec healthcheck pour exécuter `npm run prisma:migrate` et `npm run prisma:seed` en CI ; vérifier que les étapes et variables d'environnement (`DATABASE_URL`) sont cohérentes avec `prisma/schema.prisma`.

## 3. Pipeline CD séparé (Vercel Frontend + Railway Backend)

- [x] 3.1 Créer `vercel.json` à la racine pour réécrire les routes SPA vers `/index.html` et vérifier que `npm run build` produit `dist/` sans erreur.
- [x] 3.2 Créer `.github/workflows/deploy.yml` déclenché après succès de la CI sur `main` avec un job `deploy-backend` (Railway CLI + `RAILWAY_TOKEN`) et un job `deploy-frontend` (Vercel CLI + `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VITE_API_URL`, `VITE_SOCKET_URL`) ; vérifier la syntaxe YAML et l'alignement des noms de secrets.
- [x] 3.3 Documenter dans `README.md` la liste des secrets GitHub Actions et des variables d'environnement requises côté Railway (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN`) et côté Vercel (`VITE_API_URL`, `VITE_SOCKET_URL`), puis vérifier la cohérence avec `.env.example`.
