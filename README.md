# Qu'est-ce KIA ?

Appli pour apprendre l'attaque est-indienne (KIA) : les fiches de Paul, l'exploration coup par coup,
le partage de parties. Angular 21 (sans zone.js, signals), PWA installable, Firebase (hébergement, Firestore,
Cloud Functions). Design : maquette « soviétique » dans `maquettes/project/`.

## Lancer

Node 22 (épinglé par Volta dans `package.json`).

```
npm install
npm start          # http://localhost:4200
```

## Tester

```
npm test           # Vitest via ng test
npm run build      # build de production + service worker
cd functions && npm install && npm run build   # Cloud Functions
```

## Ce qu'il y a

- `src/app/features/` : Accueil, Explorer (échiquier jouable, coups précédent/suivant), Fiches (la liste), Mes parties.
- `src/app/shared/echiquier/` : l'échiquier (chess.js), porté de chess-outpost, avec des flèches (`fleches`).
- `src/app/services/` : outils d'échecs et PGN, navigation coup par coup, appel à Claude.
- `functions/` : `resumerFiche`, qui transforme ce que Paul a raconté en brouillon de fiche avec Claude (Haiku,
  en flux). Refuse sans clé d'accès `paul` ou `admin` (collection Firestore `cles`), 30 appels par jour au plus.
  Et l'atelier de Paul : voix, tri, publication des fiches (`docs/espace-paul.md`). Tests : `npm test` dans `functions/`.
- Polices Oswald, PT Sans, PT Mono embarquées (licence OFL, `@fontsource`) : rien n'est chargé depuis Google.

## Ce qui reste à faire par Hubert

1. Créer le projet Firebase, puis remplacer `A-REMPLIR` dans `.firebaserc` et `src/app/firebase.config.ts`.
2. Passer le projet au forfait Blaze (obligatoire pour les Cloud Functions et les secrets).
3. Donner la clé Anthropic à la fonction, sans jamais l'écrire dans le dépôt :
   `firebase functions:secrets:set ANTHROPIC_API_KEY` (la CLI demande la valeur).
4. Créer dans Firestore un document `cles/<clé>` avec `role: "paul"` pour essayer la fonction.
5. Déployer quand c'est prêt : `npm run build` puis `firebase deploy`.

Modèle Claude réglable par le paramètre `MODELE_CLAUDE` des fonctions (par défaut `claude-haiku-5-5`).

## Livraison automatique du site

Chaque mise à jour de `main` lance `.github/workflows/livrer.yml` : tests, build, puis Firebase Hosting.
Il faut le secret GitHub `FIREBASE_SERVICE_ACCOUNT_QUESTCEKIA` : la clé JSON d'un compte de service avec les rôles
Firebase Hosting Admin, API Keys Viewer et Service Usage Consumer. Jamais dans le dépôt.
Les fonctions et les règles (Firestore, Storage) se livrent toujours depuis un PC, avec `firebase deploy`.

## Lots suivants (notés, pas faits)

- Révision espacée (SM-2 d'ilovecards).
- Recevoir une partie partagée depuis Lichess ou Chess.com (`share-handler.service.ts` de chess-outpost).
