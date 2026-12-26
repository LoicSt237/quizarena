# Spec Delta

## Purpose

Automatise la vérification de qualité, la validation des migrations MySQL et le déploiement séparé du frontend (Vercel) et du backend (Railway) via GitHub Actions.

## ADDED Requirements

### Requirement: Continuous integration validation workflow
The CI pipeline SHALL run on every push and pull request targeting `main` to verify TypeScript types, the frontend production build, and Prisma migrations against an ephemeral MySQL 8 service.

#### Scenario: Pull request triggers full CI checks
- **WHEN** une pull request ou un push est effectué vers `main`
- **THEN** GitHub Actions exécute l'installation des dépendances, `prisma generate`, `tsc --noEmit`, `vite build`, ainsi que `prisma migrate deploy` et `prisma db seed` sur un conteneur MySQL 8

#### Scenario: Failing check blocks merge readiness
- **WHEN** une erreur TypeScript, de build Vite ou de migration Prisma survient dans le workflow CI
- **THEN** le job CI échoue et le déploiement continu n'est pas déclenché

### Requirement: Continuous deployment to Vercel and Railway
The CD pipeline SHALL deploy the backend to Railway and the frontend to Vercel only after CI succeeds on the `main` branch, with cross-origin environment variables aligned.

#### Scenario: Successful CI on main triggers split deployment
- **WHEN** le pipeline CI réussit sur la branche `main`
- **THEN** le backend Express/Socket.IO est déployé sur Railway et le frontend `dist/` est déployé sur Vercel avec `VITE_API_URL` et `VITE_SOCKET_URL` pointant vers l'URL Railway

### Requirement: SPA client-side routing on Vercel
The Vercel deployment SHALL rewrite non-file frontend routes to `index.html` so deep links resolve to the React application.

#### Scenario: Direct navigation to an application route
- **WHEN** un utilisateur accède directement à une route SPA sur le domaine Vercel (hors fichiers statiques)
- **THEN** Vercel sert `index.html` avec un statut HTTP 200 sans erreur 404
