# Défi - Système de surveillance des erreurs

## Éléments attendus - Conformité

### 1. Enregistrement des erreurs à plusieurs niveaux

Le système capture les erreurs aux niveaux suivants :

| Niveau | Type d'erreur | Mécanisme de capture |
|--------|---------------|---------------------|
| **Exécution du code (Angular)** | Exceptions non gérées | `GlobalErrorHandler` (`src/app/core/handlers/global-error.handler.ts`, lignes 10-14) |
| **Exécution du code (JS)** | Erreurs JavaScript globales | `window.onerror` (`src/app/core/handlers/global-error.handler.ts`, lignes 40-56) |
| **Promesses** | Rejets non gérés | `window.onunhandledrejection` (`src/app/core/handlers/global-error.handler.ts`, lignes 58-63) |
| **API / Serveur Web** | Réponses HTTP 4xx / 5xx | `ErrorInterceptor` (`src/app/core/interceptors/error.interceptor.ts`, lignes 44-77) |
| **Réseau** | Coupures / timeouts (`status === 0`) | `ErrorInterceptor` (`src/app/core/interceptors/error.interceptor.ts`, lignes 53-56) |
| **Base de données SQL** | Requêtes SQL en erreur | `ErrorInterceptor` (`type: 'SQL_ERROR'`, lignes 58-68) + `ErrorMonitorService.reportSqlError()` + `server/server.js` (`/api/test/sql-error`, lignes 147-156) |
| **Base de données locale** | Échecs IndexedDB | `ErrorDatabaseService.databaseError$` (`src/app/core/storage/error-database.service.ts`, lignes 20-31) relayé par `ErrorMonitorService` (lignes 23-27) |
| **Logique métier** | Alertes et erreurs métier | `ErrorMonitorService.reportBusinessError()` (`src/app/core/services/error-monitor.service.ts`, lignes 238-253) |

### 2. Consultation des erreurs

L'interface d'administration (protégée par authentification) permet de retrouver les erreurs des derniers jours avec :

- **Date et heure précises** : Affichage `dd/MM/yyyy HH:mm:ss` dans le tableau (`src/app/shared/components/error-table/error-table.component.ts`) + timestamp ISO 8601 dans la vue détail
- **Composant concerné** : Nom du composant/service/endpoint
- **Message utile au diagnostic** : Message complet, URL/méthode HTTP, stack trace et contexte JSON sur `/errors/:id`
- **Filtres temporels et multi-critères** : Raccourcis `24h`, `7 derniers jours`, `30 jours`, sélecteur `Du / Au`, recherche texte, niveau, statut, source et composant
- **Gestion administrative** : Mise à jour du statut (`NEW`, `INVESTIGATING`, `RESOLVED`) et suppression

## Mode de restitution

### 1. Dépôt du projet annexe

**Dépôt GitHub :** https://github.com/Balkiss13/Error.git

### 2. Documentation d'installation et configuration

#### Installation

```bash
# Cloner le dépôt
git clone https://github.com/Balkiss13/Error.git
cd Error

# Installer les dépendances
npm install

# Option A : Mode complet (API Node.js + Frontend Angular)
npm run server
# Dans un second terminal :
npm start

# Option B : Mode production servi directement par Node.js
npm run build
npm run server
```

- En mode développement (`npm start`), l'application est accessible sur `http://localhost:4200/` (proxy `/api` vers `http://localhost:3001`).
- En mode production Node (`npm run server` après `npm run build`), l'application est accessible sur `http://localhost:3001/`.

#### Fichiers clés et lignes exactes

**Capture et transmission des erreurs :**
- `src/app/core/handlers/global-error.handler.ts` (lignes 1-65)
  - Intercepte les exceptions Angular (`handleError`, lignes 10-14), `window.onerror` (lignes 40-56) et `window.onunhandledrejection` (lignes 58-63).
- `src/app/core/interceptors/error.interceptor.ts` (lignes 1-87)
  - Intercepte toutes les requêtes HTTP ; gère les erreurs réseau `status === 0` (lignes 53-56), SQL serveur (lignes 58-68) et HTTP 4xx/5xx (lignes 70-77).
- `src/app/core/services/error-monitor.service.ts` (lignes 1-317)
  - Collecte centralisée avec déduplication fenêtrée (2000 ms) et abonnement aux erreurs IndexedDB (`constructor`, lignes 19-28).
  - Méthodes : `reportAngularError` (51-73), `reportJavaScriptError` (75-101), `reportUnhandledRejection` (103-133), `reportHttpError` (135-174), `reportNetworkError` (176-194), `reportIndexedDBError` (196-214), `reportSqlError` (216-236), `reportBusinessError` (238-253).

**Stockage et persistance :**
- `src/app/core/storage/error-database.service.ts` (lignes 1-310)
  - Persistance locale IndexedDB (`ExplorerErrorMonitorDB`, store `error_logs`, max 10 000 entrées) avec synchronisation `dbReady` et remontée d'erreur `databaseError$`.
- `src/app/core/api/http-error-api.service.ts` (lignes 1-71) et `src/app/core/api/error-api.token.ts` (lignes 1-16)
  - Client REST `/api/errors` utilisant `HttpBackend` pour éviter toute boucle d'interception.
- `src/app/core/services/error-store.service.ts` (lignes 1-433)
  - État réactif RxJS, synchronisation IndexedDB + backend, filtrage par plage de dates et calcul des statistiques.
- `server/server.js` (lignes 1-245)
  - Serveur HTTP Node.js léger persistant les erreurs dans `server/data/errors.json` et exposant `/api/auth/login`, `/api/errors` et les endpoints de simulation `/api/test/sql-error` et `/api/test/server-error`.

**Configuration et sécurité :**
- `src/app/app.module.ts` (lignes 1-34) : Fournit `GlobalErrorHandler` (ligne 21), `ErrorInterceptor` (lignes 22-26) et `ERROR_API` -> `HttpErrorApiService` (ligne 27).
- `src/app/app-routing.module.ts` (lignes 1-42) : Routes `/login`, `/dashboard`, `/errors`, `/errors/:id`, `/simulator` protégées par `AuthGuard`.
- `src/app/core/auth/auth.service.ts` (lignes 1-115) et `src/app/core/auth/auth.guard.ts` (lignes 1-20).

**Interface d'administration :**
- `src/app/features/login/login.component.ts` (lignes 1-58)
- `src/app/features/dashboard/dashboard.component.ts` (lignes 1-136)
- `src/app/features/error-list/error-list.component.ts` (lignes 1-75)
- `src/app/features/error-details/error-details.component.ts` (lignes 1-73)
- `src/app/features/simulator/simulator.component.ts` (lignes 1-127)

### 3. Lien de démonstration et identifiants

- **URL locale (dev)** : `http://localhost:4200/` (ou `http://localhost:3001/` en mode production Node)
- **URL Vercel (après déploiement)** : voir [DEPLOIEMENT-VERCEL.md](DEPLOIEMENT-VERCEL.md)
- **Login administrateur** : `admin@explorer.dev`
- **Mot de passe** : `AdminMonitor2026!`

### 4. Intégration avec le projet principal

Voir `docs/INTEGRATION-EXPLORER-ASSISTANT.md` pour l'intégration dans un projet Angular externe.
