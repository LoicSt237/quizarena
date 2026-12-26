# Design

## Context

Voir [proposal.md](./proposal.md) pour la motivation. Le projet utilise actuellement Node.js/Express + Socket.IO + Prisma (MySQL) côté serveur (`server.ts`, `src/server/`) et React 19 + Vite côté client (`src/services/apiClient.ts`, `src/services/socketClient.ts`). Le support des déploiements séparés est déjà prévu dans `src/server/config/cors.ts` (`CORS_ORIGIN`, `credentials: true`) et dans les variables `VITE_API_URL` / `VITE_SOCKET_URL`. Aucun dépôt Git ni workflow CI/CD n'est encore configuré.

## Goals / Non-Goals

**Goals:**
- Configurer `.env` localement avec `DATABASE_URL="mysql://developer:Developer2026!@localhost:13306/dev_database"` et des secrets JWT stables, puis valider les migrations et le seed Prisma.
- Mettre en place un workflow CI GitHub Actions (`.github/workflows/ci.yml`) qui valide TypeScript, le build Vite et les migrations/seed Prisma contre un service `mysql:8`.
- Mettre en place un workflow CD GitHub Actions (`.github/workflows/deploy.yml`) déployant le backend sur Railway et le frontend sur Vercel après succès de la CI sur `main`.
- Ajouter `vercel.json` pour le routage SPA et documenter les secrets/variables requis dans `README.md`.

**Non-Goals:**
- Ajouter une suite de tests unitaires/E2E applicatifs (hors scope ; le projet n'a pas encore de runner de test).
- Provisionner automatiquement les comptes ou projets externes sur GitHub, Vercel ou Railway (les tokens/secrets devront être renseignés dans GitHub Secrets par l'utilisateur).
- Modifier la logique métier du quiz ou le schéma Prisma existant.

## Decisions

1. **Gestionnaire de paquets en CI : `npm ci` avec cache npm**
   - *Choix* : Utiliser `npm ci` dans GitHub Actions (cohérent avec `README.md` et les scripts `package.json`).
   - *Alternative* : `bun install` (un `bun.lock` existe, mais aucun `package-lock.json` n'est présent — il faudra vérifier si `npm install` génère un `package-lock.json` ou si `bun` est préférable). À vérifier lors de l'apply ; si aucun `package-lock.json` n'est présent, `npm install` ou `oven-sh/setup-bun` avec `bun install --frozen-lockfile` sera choisi selon le lockfile retenu.

2. **Validation Prisma en CI via conteneur `mysql:8`**
   - *Choix* : Déclarer un `services: mysql` (`mysql:8.0`) dans `.github/workflows/ci.yml` avec healthcheck `mysqladmin ping` et exécuter `npx prisma migrate deploy` + `npx prisma db seed`.
   - *Alternative* : Se limiter à `prisma generate` sans base réelle. Rejeté car cela ne détecte pas les migrations SQL invalides ou les erreurs de seed.

3. **Déploiement séparé Vercel (Frontend) + Railway (Backend)**
   - *Choix* : Deux jobs parallèles dans `.github/workflows/deploy.yml` déclenchés sur `workflow_run` (ou `push` sur `main` après job CI) :
     - Job `deploy-backend` : `railway up --detach` via `@railway/cli` avec `RAILWAY_TOKEN`, et configuration Railway exécutant `npx prisma migrate deploy && npm start`.
     - Job `deploy-frontend` : `vercel pull` / `vercel build --prod` / `vercel deploy --prebuilt --prod` via `vercel` CLI avec `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, et injection de `VITE_API_URL` / `VITE_SOCKET_URL`.
   - *Alternative* : Déploiement unifié sur Railway seul. Écarté suite au choix explicite de séparer Vercel (frontend) et Railway (backend).

4. **Routage SPA sur Vercel (`vercel.json`)**
   - *Choix* : Ajouter un rewrite `"source": "/(.*)", "destination": "/index.html"` dans `vercel.json` pour éviter les 404 sur les routes React Router.

## Risks / Trade-offs

- **Mot de passe contenant `!` dans `DATABASE_URL`** → Si Prisma ou un client MySQL interprète `!` de manière inattendue dans l'URL, encoder `!` en `%21` (`Developer2026%21`) dans `.env` après test de connexion.
- **Cookies `HttpOnly` cross-origin (Vercel ↔ Railway)** → Le refresh token utilise un cookie `HttpOnly` (`SameSite=None; Partitioned; Secure` en HTTPS). Il est impératif que `CORS_ORIGIN` sur Railway corresponde exactement à l'URL HTTPS de production Vercel et que `APP_URL` / HTTPS soient actifs en production.
- **Absence de `package-lock.json`** → Seul `bun.lock` est présent à la racine. Lors de l'implémentation, choisir explicitement entre générer `package-lock.json` (pour `npm ci`) ou utiliser `oven-sh/setup-bun` en CI.
- **Dépôt Git non encore initialisé** → Le dossier local n'a pas encore de `.git` ni de remote GitHub ; les workflows ne s'exécuteront qu'après `git init` et push vers GitHub avec les secrets configurés.
