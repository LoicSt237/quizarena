2# QuizArena Football — Full-Stack Temps Réel & PWA

Application web de quiz football multijoueur en temps réel avec cartes FC, blasons officiels, bannières de sélections nationales, mode Équipes (2 à 4 équipes), Atelier Modérateur et PWA installable.

## Stack Technique

- **Frontend** : React 19, Vite, TypeScript, Tailwind CSS, Framer Motion, Three.js / React Three Fiber, Socket.IO Client, Vite PWA (Workbox).
- **Backend** : Node.js, Express.js, TypeScript, Socket.IO, Prisma ORM, MySQL, JWT (access + refresh tokens en cookie `HttpOnly`), BCrypt (`bcryptjs`), Zod, Helmet, CORS, Rate Limiting.

## Configuration MySQL & Prisma

1. Créez une base de données MySQL (`quizarena_football`).
2. Copiez `.env.example` vers `.env` et renseignez `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` et `CORS_ORIGIN`.
3. Installez les dépendances et appliquez le schéma Prisma + seed :

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

> Remarque : en environnement local sans démon MySQL actif, le dépôt (`src/server/prisma/repository.ts`) bascule automatiquement sur un stockage persistant de secours (`.data/quizarena-store.json`) pour permettre les tests immédiats, et utilise automatiquement MySQL + transactions Prisma dès que `DATABASE_URL` est joignable.

## Démarrage

- **Développement (Express + Socket.IO + Vite HMR/SSR sur port 3000)** :
  ```bash
  npm run dev
  ```
- **Production (build frontend + serveur Node/Express/Socket.IO)** :
  ```bash
  npm run build
  npm start
  ```

## Déploiement séparé (Frontend & Backend)

- **Backend (Railway)** : déployez le dépôt avec `npx prisma migrate deploy && npm start` (port `PORT`), configurez `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `NODE_ENV=production` et `CORS_ORIGIN=https://votre-frontend.vercel.app`.
- **Frontend (Vercel)** : `vercel.json` gère le routage SPA vers `/index.html`. Définissez `VITE_API_URL=https://votre-api.up.railway.app` et `VITE_SOCKET_URL=https://votre-api.up.railway.app`, puis lancez `npm run build` (`dist/`).

## CI/CD (GitHub Actions)

- **CI (`.github/workflows/ci.yml`)** : déclenchée sur `push` et `pull_request` vers `main` ; exécute `npm run prisma:generate`, `npm run lint` (`tsc --noEmit`), `npm run build`, puis `npm run prisma:migrate` et `npm run prisma:seed` contre un service `mysql:8.0`.
- **CD (`.github/workflows/deploy.yml`)** : déclenchée après succès de la CI sur `main` (ou manuellement via `workflow_dispatch`) pour déployer le backend sur Railway et le frontend sur Vercel.
- **Secrets GitHub Actions requis** :
  - Railway : `RAILWAY_TOKEN`
  - Vercel : `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `VITE_API_URL`, `VITE_SOCKET_URL`

## Sécurité implémentée

- Hachage des mots de passe avec BCrypt (12 rounds).
- Access Token JWT conservé uniquement en mémoire JavaScript ; Refresh Token rotatif stocké hashé en base et transmis uniquement via cookie `HttpOnly` (`SameSite=None; Partitioned; Secure` en HTTPS).
- Protection CSRF par en-tête personnalisé (`X-Requested-With: QuizArena`) et liste blanche CORS stricte.
- Validation Zod sur toutes les routes API, rate limiting sur l'authentification et l'API, et validation côté serveur de toutes les réponses et chronomètres multijoueurs (`correctIndex` jamais exposé avant la phase `reveal`).
