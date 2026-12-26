# Proposal

## Why

L'application QuizArena Football fonctionne actuellement en mode de repli sur le stockage fichier local (`.data/quizarena-store.json`) faute de fichier `.env` configuré pour MySQL, et ne dispose d'aucun pipeline CI/CD automatisé pour vérifier le build, les migrations Prisma et déployer le frontend (Vercel) et le backend (Railway).

## What Changes

- Création et validation de la configuration d'environnement locale (`.env` basé sur `.env.example`) pointant vers l'instance MySQL locale (`mysql://developer:Developer2026!@localhost:13306/dev_database`) avec des secrets JWT dédiés, puis exécution des opérations Prisma (`generate`, `migrate deploy`, `seed`).
- Mise en place d'un pipeline d'intégration continue (CI) GitHub Actions exécutant la vérification TypeScript (`tsc --noEmit`), le build Vite, et la validation des migrations + seed Prisma contre un service MySQL 8 éphémère.
- Mise en place d'un pipeline de déploiement continu (CD) GitHub Actions pour déployer automatiquement le frontend sur Vercel (`dist/` avec `VITE_API_URL` et `VITE_SOCKET_URL`) et le backend Node/Express/Socket.IO sur Railway (avec `prisma migrate deploy` et `CORS_ORIGIN` aligné).
- Ajout d'une configuration de routage SPA Vercel (`vercel.json`) et d'une documentation claire des variables et secrets requis.

## Capabilities

### New Capabilities

- `mysql-database-config`: Configuration de l'environnement MySQL local et exécution vérifiée du cycle Prisma (génération du client, migrations et seed).
- `cicd-split-deployment`: Pipeline CI/CD GitHub Actions pour la validation continue (types, build, migrations MySQL) et le déploiement séparé Vercel (frontend) + Railway (backend).

### Modified Capabilities

<!-- Aucune spécification existante modifiée. -->

## Impact

- **Fichiers locaux (non versionnés)** : `.env` (ignoré par `.gitignore`).
- **CI/CD & déploiement** : `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `vercel.json` (rewrites SPA pour React Router), et documentation dans `README.md`.
- **Base de données** : Base MySQL `dev_database` sur `localhost:13306` initialisée avec les tables Prisma et les données de seed.
- **Dépendances** : Aucune nouvelle dépendance applicative requise (`prisma`, `tsx`, `vite`, `typescript` déjà présents dans `package.json`).
