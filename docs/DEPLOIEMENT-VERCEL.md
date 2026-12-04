# Déploiement sur Vercel

Ce guide explique comment déployer l'application Explorer Error Monitor sur Vercel (gratuit).

## Prérequis

- Un compte GitHub
- Un compte Vercel (gratuit)
- Le code du projet sur GitHub

## Étape 1 : Préparer le dépôt GitHub

1. Initialiser Git si ce n'est pas déjà fait :
```bash
git init
git add .
git commit -m "Initial commit - Explorer Error Monitor"
```

2. Créer un nouveau dépôt sur GitHub (si ce n'est pas déjà fait)
   - Dépôt existant : https://github.com/Balkissdmi/Erreur.git

3. Connecter le dépôt local et pousser :
```bash
git remote add origin https://github.com/Balkissdmi/Erreur.git
git branch -M main
git push -u origin main
```

## Étape 2 : Déployer sur Vercel

### Option A : Via l'interface web Vercel

1. Aller sur [vercel.com](https://vercel.com) et se connecter
2. Cliquer sur "Add New Project"
3. Importer le dépôt GitHub `explorer-error-monitor`
4. Configurer le projet :
   - **Framework Preset**: Other
   - **Build Command**: `npm run vercel-build`
   - **Output Directory**: `dist/explorer-error-monitor`
   - **Install Command**: `npm install`
5. Cliquer sur "Deploy"

### Option B : Via Vercel CLI

1. Installer Vercel CLI :
```bash
npm install -g vercel
```

2. Se connecter à Vercel :
```bash
vercel login
```

3. Déployer :
```bash
vercel
```

4. Suivre les instructions :
   - Link to existing project? No
   - Project name: explorer-error-monitor
   - Directory: . (current directory)
   - Override settings? Yes
   - Build Command: npm run vercel-build
   - Output Directory: dist/explorer-error-monitor

## Étape 3 : Configuration automatique

Le fichier `vercel.json` est déjà configuré dans le projet avec :
- Build command automatique
- Routing SPA (toutes les routes redirigent vers index.html)
- Cache control headers

## Étape 4 : Vérifier le déploiement

Une fois le déploiement terminé, Vercel fournira une URL comme :
- `https://explorer-error-monitor.vercel.app`

Tester l'application en visitant cette URL.

## Mises à jour automatiques

Chaque fois que vous poussez des modifications sur la branche `main` de GitHub, Vercel déploiera automatiquement la nouvelle version.

## Variables d'environnement (optionnel)

Si vous avez besoin de variables d'environnement :
1. Aller sur le projet Vercel
2. Settings > Environment Variables
3. Ajouter les variables nécessaires

## Domaine personnalisé (optionnel)

Pour utiliser un domaine personnalisé :
1. Aller sur le projet Vercel
2. Settings > Domains
3. Ajouter votre domaine
4. Configurer les DNS selon les instructions de Vercel

## Dépannage

### Erreur de build

Si le build échoue :
1. Vérifier que le script `vercel-build` existe dans package.json
2. Vérifier que la configuration Angular est correcte
3. Consulter les logs de build dans Vercel

### Erreur 404 sur les routes

Si les routes ne fonctionnent pas :
1. Vérifier que `vercel.json` contient la configuration de routing
2. Le fichier doit rediriger toutes les requêtes vers `index.html`

### Application blanche

Si l'application s'affiche mais reste blanche :
1. Ouvrir la console du navigateur (F12)
2. Chercher les erreurs JavaScript
3. Vérifier que les assets sont correctement chargés

## Coût

Vercel offre :
- **Gratuit** pour les projets personnels
- 100 GB de bande passante par mois
- Déploiements illimités
- SSL automatique
- CDN mondial

## Lien de démonstration

Une fois déployé, mettez à jour le lien dans :
- `README.md` (ligne 292)
- `docs/DEFI-ERREURS.md` (ligne 76)

Remplacez `http://localhost:4201/` par l'URL Vercel fournie.
