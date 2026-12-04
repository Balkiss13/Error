# Explorer Error Monitor

Système centralisé de journalisation et de surveillance des erreurs pour applications web. Conçu pour capturer, stocker et analyser les erreurs provenant de diverses sources.

## Éléments attendus du défi

### 1. Enregistrement des erreurs à plusieurs niveaux

Le système capture automatiquement les erreurs aux niveaux suivants :

- **Erreurs Angular** : Exceptions non gérées dans les composants et services Angular
- **Erreurs JavaScript** : Erreurs globales via `window.onerror`
- **Rejets de Promesses** : Promesses non gérées (`unhandledrejection`)
- **Erreurs HTTP** : Réponses HTTP 4xx et 5xx, erreurs réseau, timeouts
- **Erreurs IndexedDB** : Échecs des opérations de base de données
- **Erreurs Business Logic** : Erreurs métier signalées manuellement

### 2. Consultation des erreurs

L'interface d'administration permet de :
- Consulter les erreurs des derniers jours
- Voir pour chaque erreur :
  - Date et heure précise
  - Composant concerné
  - Message utile au diagnostic
  - Niveau de sévérité (INFO, WARNING, ERROR, CRITICAL)
  - Source de l'erreur
  - Stack trace (si disponible)
  - Statut (NEW, INVESTIGATING, RESOLVED)

## Installation

### Prérequis

- Node.js 18.x ou supérieur
- npm 6.x ou supérieur
- Angular CLI 14.x ou supérieur

### Étapes d'installation

1. Cloner le dépôt :
```bash
git clone https://github.com/Balkissdmi/Erreur.git
cd explorer-error-monitor
```

2. Installer les dépendances :
```bash
npm install
```

3. Lancer le serveur de développement :
```bash
ng serve
```

L'application sera accessible à `http://localhost:4200/`.

## Configuration

### Fichiers et rôles

Voici les fichiers clés et leur rôle dans l'enregistrement ou la transmission des erreurs :

#### Capture des erreurs

- **`src/app/core/handlers/global-error.handler.ts`** (lignes 1-42)
  - Rôle : Intercepte les exceptions Angular non gérées et les erreurs JavaScript globales
  - Configure `window.onerror` et `unhandledrejection` pour capturer les erreurs runtime
  - Transmet toutes les erreurs au `ErrorMonitorService`

- **`src/app/core/interceptors/error.interceptor.ts`** (lignes 1-82)
  - Rôle : Intercepte toutes les requêtes HTTP pour détecter les erreurs 4xx, 5xx et réseau
  - Permet d'ignorer certaines URLs ou codes de statut
  - Transmet les erreurs HTTP au `ErrorMonitorService`

- **`src/app/core/services/error-monitor.service.ts`** (lignes 1-216)
  - Rôle : Service centralisé de collecte des erreurs
  - Méthodes principales :
    - `reportAngularError()` : Erreurs Angular
    - `reportJavaScriptError()` : Erreurs JavaScript globales
    - `reportHttpError()` : Erreurs HTTP
    - `reportIndexedDBError()` : Erreurs de base de données
    - `reportBusinessError()` : Erreurs métier manuelles
  - Normalise et enrichit les erreurs avant transmission

#### Stockage des erreurs

- **`src/app/core/storage/error-database.service.ts`** (lignes 1-281)
  - Rôle : Service IndexedDB pour la persistance locale des erreurs
  - Stocke jusqu'à 10 000 erreurs avec politique de rétention
  - Méthodes : `addError()`, `getErrors()`, `updateError()`, `deleteError()`

- **`src/app/core/services/error-store.service.ts`** (lignes 1-240)
  - Rôle : Gestion d'état avec RxJS BehaviorSubjects
  - Fournit des observables pour les erreurs filtrées et les statistiques
  - Gère les filtres et le calcul de statistiques en temps réel

#### Configuration de l'application

- **`src/app/app.module.ts`** (lignes 1-38)
  - Rôle : Module racine de l'application
  - Fournit le `GlobalErrorHandler` (lignes 31-34)
  - Configure le `ErrorInterceptor` (lignes 35-38)
  - Importe `SharedModule` pour les composants partagés

#### Interface d'administration

- **`src/app/features/dashboard/dashboard.component.ts`** (lignes 1-106)
  - Rôle : Tableau de bord avec statistiques et erreurs récentes
  - Affiche : total des erreurs, distribution par niveau, erreurs des dernières 24h/7j

- **`src/app/features/error-list/error-list.component.ts`** (lignes 1-72)
  - Rôle : Liste filtrable de toutes les erreurs
  - Permet de filtrer par niveau, source, statut, composant, plage de dates

## Consultation des erreurs

### Dashboard
- Statistiques globales (total, par niveau, par statut)
- Distribution des erreurs par niveau
- Erreurs des dernières 24h et 7 jours
- Tableau des erreurs récentes

### Liste des erreurs
- Tableau complet avec toutes les erreurs
- Filtres avancés :
  - Recherche textuelle
  - Niveau de sévérité
  - Source de l'erreur
  - Statut
  - Composant
  - Plage de dates
- Tri par date (plus récent en premier)

## Technologies

- **Angular 14** avec TypeScript strict mode
- **RxJS** pour la programmation réactive
- **IndexedDB** pour la persistance locale
- **SCSS** pour le style
- **ChangeDetectionStrategy.OnPush** pour la performance

## Structure du projet

```
explorer-error-monitor/
├── src/
│   ├── app/
│   │   ├── core/                  # Logique métier principale
│   │   │   ├── models/           # Modèles de données (ErrorLog, ErrorLevel, ErrorFilter)
│   │   │   ├── services/         # Services métier (ErrorMonitor, ErrorStore, ErrorDatabase)
│   │   │   ├── handlers/         # Handler d'erreurs global
│   │   │   ├── interceptors/     # Interceptor d'erreurs HTTP
│   │   │   └── storage/          # Service IndexedDB
│   │   ├── features/             # Modules de fonctionnalités (lazy-loaded)
│   │   │   ├── dashboard/       # Tableau de bord statistiques
│   │   │   └── error-list/      # Liste des erreurs avec filtres
│   │   └── shared/               # Composants partagés
│   │       └── components/      # Composants UI réutilisables
│   └── styles/                   # Styles globaux
├── docs/                         # Documentation
│   ├── ARCHITECTURE.md          # Documentation architecture
│   └── INTEGRATION-EXPLORER-ASSISTANT.md  # Guide d'intégration
└── README.md                     # Ce fichier
```

## Utilisation

### Capture automatique des erreurs

Le système capture automatiquement :

- **Erreurs Angular** : Exceptions non gérées dans les composants et services
- **Erreurs JavaScript** : Erreurs globales via `window.onerror`
- **Rejets de Promesses** : Promesses non gérées
- **Erreurs HTTP** : Réponses HTTP 4xx et 5xx, erreurs réseau, timeouts
- **Erreurs IndexedDB** : Échecs des opérations de base de données

### Signalement manuel d'erreurs

Signaler des erreurs métier ou des événements personnalisés :

```typescript
import { ErrorMonitorService } from './core/services/error-monitor.service';

constructor(private errorMonitor: ErrorMonitorService) {}

// Signaler une erreur métier
this.errorMonitor.reportBusinessError(
  'ROBOTS',
  'Communication with QrX16 interrupted',
  'WARNING',
  { robotId: 'QrX16-001' }
);
```

### Consultation des erreurs

1. **Dashboard** : Voir les statistiques et les erreurs récentes
2. **Error Log** : Parcourir toutes les erreurs avec filtres avancés
3. **Error Details** : Voir les informations détaillées (à venir)

## Personnalisation

### Ajuster les limites de stockage

Modifier `MAX_ERROR_COUNT` dans `src/app/core/storage/error-database.service.ts` :

```typescript
const MAX_ERROR_COUNT = 10000; // Par défaut : 10 000 erreurs
```

### Personnaliser la détection d'erreurs HTTP

Configurer l'intercepteur pour ignorer certaines URLs ou codes de statut :

```typescript
constructor(private errorInterceptor: ErrorInterceptor) {
  this.errorInterceptor.setIgnoredUrls(['/api/health']);
  this.errorInterceptor.setIgnoredStatuses([404]);
}
```

## Documentation

- **[ARCHITECTURE.md](docs/ARCHITECTURE.md)** : Documentation détaillée de l'architecture
- **[INTEGRATION-EXPLORER-ASSISTANT.md](docs/INTEGRATION-EXPLORER-ASSISTANT.md)** : Guide d'intégration dans Explorer Assistant

## Niveaux d'erreur

- **INFO** : Messages informatifs, événements non critiques
- **WARNING** : Situations potentiellement problématiques qui n'empêchent pas l'opération
- **ERROR** : Conditions d'erreur qui empêchent le fonctionnement normal
- **CRITICAL** : Erreurs critiques nécessitant une attention immédiate

## Sources d'erreur

- **ANGULAR** : Erreurs du framework Angular et des composants
- **JAVASCRIPT** : Erreurs JavaScript globales
- **HTTP** : Erreurs de requête/réponse HTTP
- **INDEXEDDB** : Erreurs d'opérations de base de données
- **BUSINESS** : Erreurs métier spécifiques à l'application
- **NETWORK** : Problèmes de connectivité réseau

## Statut des erreurs

- **NEW** : Récemment détectée, pas encore investiguée
- **INVESTIGATING** : En cours d'investigation
- **RESOLVED** : Problème résolu

## Support navigateur

- Chrome/Edge (recommandé)
- Firefox
- Safari
- Nécessite le support d'IndexedDB

## Sécurité

- Toutes les données stockées localement dans IndexedDB
- Aucune donnée envoyée à des serveurs externes
- Aucune information sensible journalisée par défaut
- Les stack traces peuvent contenir des chemins de fichiers (acceptable pour les applications côté client)

## Performance

- ChangeDetectionStrategy.OnPush pour tous les composants
- Modules de fonctionnalités chargés à la demande (lazy loading)
- IndexedDB pour un stockage local efficace
- Nettoyage automatique des anciennes erreurs (max 10 000)

## Dépannage

### Les erreurs n'apparaissent pas

1. Vérifier la console du navigateur pour les erreurs IndexedDB
2. Vérifier que ErrorMonitorModule est importé dans AppModule
3. Vérifier que GlobalErrorHandler est correctement fourni

### Problèmes de performance

1. Réduire MAX_ERROR_COUNT
2. Désactiver la capture automatique pour les erreurs non critiques

### Problèmes de style

Le moniteur d'erreurs utilise un thème sombre avec des accents terracotta/ocre. Si vous l'intégrez dans une autre application, consultez le guide d'intégration pour l'adaptation du style.

## Lien de démonstration

**Application en ligne :** http://localhost:4201/

*Note : Pour une démo publique, déployez l'application sur Vercel (gratuit). Consultez le guide [DEPLOIEMENT-VERCEL.md](docs/DEPLOIEMENT-VERCEL.md).*

## Intégration avec le projet principal

Pour intégrer ce système dans le projet Explorer Assistant, consultez le guide détaillé dans **[INTEGRATION-EXPLORER-ASSISTANT.md](docs/INTEGRATION-EXPLORER-ASSISTANT.md)**.

## Licence

[Spécifiez votre licence ici]

## Historique des versions

- **1.0.0** (2024-12-03) : Version initiale
  - Système de capture d'erreurs
  - Persistance IndexedDB
  - Tableau de bord avec statistiques
  - Liste des erreurs avec filtres
  - Composants UI partagés
