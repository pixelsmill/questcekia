# Mettre en service l'atelier de Paul

**Fait le 26/12/2026.** À garder pour refaire une livraison du serveur (étape 5) ou changer un code (étape 4).

À faire une fois, sur le PC, connecté au compte Google du projet `questcekia`. Le site, lui, se livre tout seul depuis
`main`. Tant que ces étapes ne sont pas faites, les joueurs ne voient aucune différence et l'atelier ne s'ouvre pas.

1. **Activer le stockage des voix** : console Firebase > Storage > Commencer. Mode production, lieu `europe-west1`.
2. **Activer la conversion de la voix en texte** : `gcloud services enable speech.googleapis.com --project questcekia`
   (ou, dans la console Google Cloud, « Cloud Speech-to-Text API » > Activer).
3. **Donner aux fonctions le droit de s'en servir** (compte `902702157419-compute@developer.gserviceaccount.com`) :
   rôles `roles/speech.client` et `roles/storage.objectAdmin`, s'il ne les a pas déjà.
4. **Créer le code de Paul** : un long code au hasard, 20 caractères, seulement des minuscules et des chiffres. Dans
   Firestore, document `cles/<code>` avec `role` = `paul`. Le noter dans `lien-de-paul.local` (hors git). Hubert peut avoir
   le sien, avec `role` = `admin`.
5. **Livrer le serveur** : `npm ci` dans `functions/`, `npm test` dans `functions/`, puis
   `FUNCTIONS_DISCOVERY_TIMEOUT=180 firebase deploy --only functions,firestore:rules,storage`.
6. **Conseillé** : une alerte de budget dans la console Google Cloud > Facturation.

Le lien à envoyer à Paul, et à lui seul : `https://questcekia.web.app/#paul=<code>`. Il l'ouvre une fois.
**Ce lien permet de publier et de retirer des fiches.** Jamais dans le dépôt, qui est public, ni dans une conversation.
Pour le couper : effacer le document `cles/<code>`.

## Ce qui se passe

- Paul commente une partie ou une position. La voix part au serveur (`envoyerVoix`), qui la range dans Storage, `voix/`.
- `traiterVoix` la convertit en texte (Google, serveurs de l'Union européenne), puis Claude propose des fiches. Le serveur
  rejoue les coups : une position introuvable ou un coup impossible devient une question pour Paul.
- Paul relit, corrige (`redireBloc` ou clavier) et publie (`atelier`). Les anciennes versions restent dans
  `fiches/<numero>/versions`.
- Limites : 20 minutes par enregistrement, 30 enregistrements et 60 blocs redits par jour.
- La voix de Paul est envoyée à Google et son texte à Anthropic : le lui dire.

## Si ça ne marche pas

- « Le tri n'a pas marché » : `firebase functions:log --only traiterVoix`. La voix est gardée, « Lancer le tri » reprend.
- Langue ou modèle refusé par Google : changer `MODELE_VOIX` et `LIEU_VOIX` dans `functions/.env`, puis livrer.
- Fiches décevantes : essayer un modèle plus fort avec `MODELE_CLAUDE`, dans le même fichier.
