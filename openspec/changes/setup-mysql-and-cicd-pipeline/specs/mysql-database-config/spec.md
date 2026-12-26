# Spec Delta

## Purpose

Garantit que l'application se connecte de manière fiable à la base MySQL locale configurée via `.env` et que le schéma Prisma ainsi que les données initiales sont appliqués et vérifiables.

## ADDED Requirements

### Requirement: Local MySQL environment configuration
The system SHALL use a local `.env` configuration file (excluded from Git) defining `DATABASE_URL="mysql://developer:Developer2026!@localhost:13306/dev_database"` and non-empty `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values.

#### Scenario: Application starts with valid MySQL configuration
- **WHEN** le serveur démarre avec `.env` pointant vers une instance MySQL active sur `localhost:13306`
- **THEN** le dépôt Prisma se connecte à `dev_database` sans basculer sur le stockage fichier de secours `.data/quizarena-store.json`

#### Scenario: Secrets remain excluded from version control
- **WHEN** le statut Git du dépôt est inspecté
- **THEN** le fichier `.env` n'est pas suivi par Git grâce à la règle `.env*` de `.gitignore`

### Requirement: Prisma schema migration and seed execution
The system MUST allow generating the Prisma client, applying all existing migrations, and seeding initial data against `dev_database`.

#### Scenario: Migrations and seed succeed on local MySQL
- **WHEN** les commandes `npm run prisma:generate`, `npm run prisma:migrate` et `npm run prisma:seed` sont exécutées
- **THEN** toutes les migrations de `prisma/migrations/` sont appliquées sans erreur et les données initiales (catégories, questions, rivaux) sont présentes en base
