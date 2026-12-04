# Défi - Système de surveillance des erreurs

## Éléments attendus - Conformité

### ✅ 1. Enregistrement des erreurs à plusieurs niveaux

Le système capture automatiquement les erreurs aux niveaux suivants :

| Niveau | Type d'erreur | Mécanisme de capture |
|--------|---------------|---------------------|
| **Interprétation/Exécution du code** | Erreurs Angular | `GlobalErrorHandler` + `window.onerror` |
| **Exécution du code** | Erreurs JavaScript globales | `window.onerror` |
| **Promesses** | Rejets non gérés | `unhandledrejection` event |
| **Base de données** | Erreurs IndexedDB | `ErrorDatabaseService` |
| **API/Web** | Erreurs HTTP (4xx, 5xx) | `ErrorInterceptor` |
| **Métier** | Erreurs business logic | `ErrorMonitorService.reportBusinessError()` |

### ✅ 2. Consultation des erreurs

L'interface d'administration permet de retrouver les erreurs des derniers jours avec :

- **Date et heure précise** : Timestamp ISO 8601
- **Composant concerné** : Nom du composant/service
- **Message utile au diagnostic** : Message d'erreur + stack trace
- **Informations supplémentaires** :
  - Niveau de sévérité (INFO, WARNING, ERROR, CRITICAL)
  - Source de l'erreur (ANGULAR, JAVASCRIPT, HTTP, INDEXEDDB, BUSINESS, NETWORK)
  - Statut (NEW, INVESTIGATING, RESOLVED)
  - Métadonnées contextuelles

## Mode de restitution

### 1. Dépôt du projet annexe

**Dépôt GitHub :** https://github.com/Balkissdmi/Erreur.git

### 2. Documentation d'installation et configuration

#### Installation

```bash
# Cloner le dépôt
git clone https://github.com/Balkissdmi/Erreur.git
cd explorer-error-monitor

# Installer les dépendances
npm install

# Lancer le serveur de développement
ng serve
```

L'application sera accessible à `http://localhost:4200/`.

#### Configuration des fichiers

Les fichiers clés pour l'enregistrement et la transmission des erreurs :

**Capture des erreurs :**
- `src/app/core/handlers/global-error.handler.ts` (lignes 1-42)
  - Intercepte les exceptions Angular et erreurs JavaScript globales
  - Configure `window.onerror` et `unhandledrejection`

- `src/app/core/interceptors/error.interceptor.ts` (lignes 1-82)
  - Intercepte les requêtes HTTP pour détecter les erreurs 4xx/5xx
  - Permet d'ignorer certaines URLs ou codes de statut

- `src/app/core/services/error-monitor.service.ts` (lignes 1-216)
  - Service centralisé de collecte des erreurs
  - Méthodes : `reportAngularError()`, `reportJavaScriptError()`, `reportHttpError()`, `reportIndexedDBError()`, `reportBusinessError()`

**Stockage des erreurs :**
- `src/app/core/storage/error-database.service.ts` (lignes 1-281)
  - Service IndexedDB pour la persistance locale
  - Stocke jusqu'à 10 000 erreurs

- `src/app/core/services/error-store.service.ts` (lignes 1-240)
  - Gestion d'état avec RxJS
  - Fournit des observables pour les erreurs filtrées et statistiques

**Configuration de l'application :**
- `src/app/app.module.ts` (lignes 1-38)
  - Fournit le `GlobalErrorHandler` (lignes 31-34)
  - Configure le `ErrorInterceptor` (lignes 35-38)

**Interface d'administration :**
- `src/app/features/dashboard/dashboard.component.ts` (lignes 1-106)
  - Tableau de bord avec statistiques et erreurs récentes

- `src/app/features/error-list/error-list.component.ts` (lignes 1-72)
  - Liste filtrable de toutes les erreurs

### 3. Consultation des erreurs

#### Dashboard
- Statistiques globales (total, par niveau, par statut)
- Distribution des erreurs par niveau
- Erreurs des dernières 24h et 7 jours
- Tableau des erreurs récentes

#### Liste des erreurs
- Tableau complet avec toutes les erreurs
- Filtres avancés (niveau, source, statut, composant, plage de dates)
- Recherche textuelle
- Tri par date (plus récent en premier)

### 4. Lien de démonstration

**Déploiement local :** http://localhost:4201/

**Déploiement Vercel (gratuit) :** Consultez le guide [DEPLOIEMENT-VERCEL.md](DEPLOIEMENT-VERCEL.md) pour déployer l'application sur Vercel.

Une fois déployé, remplacez le lien localhost par l'URL Vercel fournie (ex: `https://explorer-error-monitor.vercel.app`).

## Intégration avec le projet principal

Pour intégrer ce système dans le projet Explorer Assistant, consultez le guide détaillé dans `docs/INTEGRATION-EXPLORER-ASSISTANT.md`.

## Documentation supplémentaire

- **README.md** : Documentation complète du projet
- **docs/ARCHITECTURE.md** : Documentation détaillée de l'architecture
- **docs/INTEGRATION-EXPLORER-ASSISTANT.md** : Guide d'intégration

## Technologies utilisées

- Angular 14 avec TypeScript strict mode
- RxJS pour la programmation réactive
- IndexedDB pour la persistance locale
- SCSS pour le style
- ChangeDetectionStrategy.OnPush pour la performance

## Sécurité

- Toutes les données stockées localement dans IndexedDB
- Aucune donnée envoyée à des serveurs externes
- Aucune information sensible journalisée par défaut
