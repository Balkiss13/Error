# Explorer Error Monitor

Système centralisé de journalisation et de surveillance des erreurs pour applications web. Conçu pour capturer, persister (IndexedDB + API REST optionnelle), filtrer et analyser les erreurs provenant de multiples niveaux techniques et métier.

## Éléments attendus du défi

### 1. Enregistrement des erreurs à plusieurs niveaux

Le système capture automatiquement ou sur appel explicite les erreurs aux niveaux suivants :

- **Erreurs Angular** (`ANGULAR`) : Exceptions non gérées dans les composants et services Angular via `GlobalErrorHandler`
- **Erreurs JavaScript** (`JAVASCRIPT`) : Erreurs globales via `window.onerror`
- **Rejets de Promesses** (`JAVASCRIPT`) : Promesses non gérées via `window.onunhandledrejection`
- **Erreurs HTTP & Serveur** (`HTTP` / `SERVER`) : Réponses HTTP 4xx/5xx via `ErrorInterceptor`
- **Erreurs Réseau** (`NETWORK`) : Échecs réseau / timeouts (`status === 0`) via `ErrorInterceptor`
- **Erreurs SQL** (`SQL`) : Requêtes SQL en échec détectées via `ErrorInterceptor` (`type: 'SQL_ERROR'`) ou signalées via `reportSqlError()`
- **Erreurs IndexedDB** (`INDEXEDDB`) : Échecs d'ouverture ou de transaction remontés via `ErrorDatabaseService.databaseError$`
- **Erreurs métier** (`BUSINESS`) : Événements et alertes métier via `reportBusinessError()`

### 2. Consultation des erreurs

L'interface d'administration protégée par authentification (`/login` + `AuthGuard`) permet de :
- Consulter les erreurs des derniers jours (filtres rapides `24h`, `7 derniers jours`, `30 jours` ou plage `Du / Au`)
- Voir pour chaque erreur :
  - **Date et heure exactes** (`dd/MM/yyyy HH:mm:ss` + temps relatif et timestamp ISO 8601 dans les détails)
  - **Composant concerné**
  - **Message utile au diagnostic**
  - **Niveau de sévérité** (`INFO`, `WARNING`, `ERROR`, `CRITICAL`)
  - **Source de l'erreur** (`ANGULAR`, `JAVASCRIPT`, `HTTP`, `NETWORK`, `INDEXEDDB`, `SQL`, `SERVER`, `BUSINESS`)
  - **Statut** (`NEW`, `INVESTIGATING`, `RESOLVED`) modifiable directement depuis la table ou la fiche détail
  - **Stack trace et contexte additionnel** sur la page `/errors/:id`
- Déclencher des anomalies de test à chaque couche depuis l'onglet **Simulateur** (`/simulator`)

## Installation

### Prérequis

- Node.js 18.x ou supérieur
- npm 8.x ou supérieur

### Étapes d'installation

1. Cloner le dépôt :
```bash
git clone https://github.com/Balkiss13/Error.git
cd Error
```

2. Installer les dépendances :
```bash
npm install
```

3. Démarrer en mode développement :

- **Mode complet (Frontend Angular + Backend Node API sur port 3001)** :
```bash
# Terminal 1 : démarrer l'API de persistance partagée et endpoints de test
npm run server

# Terminal 2 : démarrer l'application Angular avec proxy /api
npm start
```
L'application sera accessible à `http://localhost:4200/`.

- **Mode standalone (Frontend seul avec persistance IndexedDB)** :
```bash
npm start
```

- **Mode production local (Frontend compilé servi par Node.js)** :
```bash
npm run build
npm run server
```
L'application complète sera accessible à `http://localhost:3001/`.

## Accès démonstration (Login / Mot de passe)

- **Démo en ligne (Vercel)** : https://error-sigma.vercel.app
- **Identifiant** : `admin@explorer.dev`
- **Mot de passe** : `AdminMonitor2026!`

## Configuration

### Fichiers et rôles

#### Capture et transmission des erreurs

- **`src/app/core/handlers/global-error.handler.ts`** (lignes 1-65)
  - Rôle : Implémente `ErrorHandler` pour intercepter les exceptions Angular (lignes 10-14), configure `window.onerror` (lignes 40-56) et `window.onunhandledrejection` (lignes 58-63).
- **`src/app/core/interceptors/error.interceptor.ts`** (lignes 1-87)
  - Rôle : Intercepte les requêtes HTTP sortantes (lignes 20-39) ; capture les erreurs réseau `status === 0` (lignes 53-56), les erreurs SQL backend `type === 'SQL_ERROR'` (lignes 58-68) et les réponses HTTP 4xx/5xx (lignes 70-77). Ignore `/api/errors` et `/api/auth` par défaut (ligne 15).
- **`src/app/core/services/error-monitor.service.ts`** (lignes 1-317)
  - Rôle : Point d'entrée central de collecte avec déduplication fenêtrée (`DEDUP_WINDOW_MS = 2000`, ligne 8) et abonnement aux pannes IndexedDB (lignes 23-27).
  - Méthodes : `reportAngularError()` (lignes 51-73), `reportJavaScriptError()` (lignes 75-101), `reportUnhandledRejection()` (lignes 103-133), `reportHttpError()` (lignes 135-174), `reportNetworkError()` (lignes 176-194), `reportIndexedDBError()` (lignes 196-214), `reportSqlError()` (lignes 216-236), `reportBusinessError()` (lignes 238-253).

#### Stockage et API partagée

- **`src/app/core/storage/error-database.service.ts`** (lignes 1-310)
  - Rôle : Persistance locale IndexedDB (`ExplorerErrorMonitorDB`, store `error_logs`, rétention max 10 000 erreurs). Synchronise l'ouverture avec `dbReady` et émet les erreurs DB sur `databaseError$` (lignes 20-31).
- **`src/app/core/api/http-error-api.service.ts`** (lignes 1-71) & **`src/app/core/api/error-api.token.ts`** (lignes 1-16)
  - Rôle : Implémente `ERROR_API` via `HttpBackend` (contourne `ErrorInterceptor`) pour synchroniser les erreurs avec `/api/errors` avec fallback silencieux si hors ligne.
- **`src/app/core/services/error-store.service.ts`** (lignes 1-433)
  - Rôle : Gestion d'état RxJS (`errors$`, `filteredErrors$`, `statistics$`), fusion IndexedDB + API distante, filtrage multi-critères (incluant `startDate`/`endDate`), et jeu de données de démonstration multi-jours.
- **`server/server.js`** (lignes 1-245)
  - Rôle : Backend Node.js léger sans dépendance externe (stockage JSON dans `server/data/errors.json`, authentification `/api/auth/login`, CRUD `/api/errors`, simulation `/api/test/server-error` et `/api/test/sql-error`).

#### Authentification et routage

- **`src/app/core/auth/auth.service.ts`** (lignes 1-115) & **`src/app/core/auth/auth.guard.ts`** (lignes 1-20)
  - Rôle : Authentification administrateur et protection des routes (`/dashboard`, `/errors`, `/errors/:id`, `/simulator`).
- **`src/app/app.module.ts`** (lignes 1-34) & **`src/app/app-routing.module.ts`** (lignes 1-42)
  - Rôle : Enregistre `GlobalErrorHandler` (ligne 21), `ErrorInterceptor` (lignes 22-26) et `ERROR_API` (ligne 27) ; déclare les routes protégées par `AuthGuard`.

#### Interface d'administration

- **`src/app/features/login/login.component.ts`** (lignes 1-58) : Connexion admin avec identifiants démo.
- **`src/app/features/dashboard/dashboard.component.ts`** (lignes 1-136) : Statistiques globales (total, non résolues, 24h, 7 jours), répartition par niveau et 10 dernières erreurs.
- **`src/app/features/error-list/error-list.component.ts`** (lignes 1-75) : Journal filtrable (texte, période/dates, niveau, statut, source, composant) avec changement de statut et suppression.
- **`src/app/features/error-details/error-details.component.ts`** (lignes 1-73) : Fiche complète de diagnostic (date/heure, stack trace, contexte JSON, statut).
- **`src/app/features/simulator/simulator.component.ts`** (lignes 1-127) : Outil de déclenchement d'erreurs multi-niveaux.

## Documentation supplémentaire

- **[docs/DEFI-ERREURS.md](docs/DEFI-ERREURS.md)** : Synthèse de conformité et mode de restitution du défi
- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** : Architecture technique détaillée
- **[docs/DEPLOIEMENT-VERCEL.md](docs/DEPLOIEMENT-VERCEL.md)** : Guide de déploiement sur Vercel
- **[docs/INTEGRATION-EXPLORER-ASSISTANT.md](docs/INTEGRATION-EXPLORER-ASSISTANT.md)** : Guide d'intégration dans Explorer Assistant
