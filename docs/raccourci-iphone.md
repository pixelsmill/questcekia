# Raccourci iPhone « Envoyer à KIA »

L'iPhone ne met pas les applis web dans le menu de partage. Un raccourci Apple, lui, y apparaît : il ouvre
« Mes parties » avec le lien de la partie, comme sur Android. Même idée que pour « On chante quoi ? ».

À créer une seule fois, à la main, sur un iPhone : Apple n'accepte pas un raccourci fabriqué ailleurs.

1. App **Raccourcis**, **+**, nom : **Envoyer à KIA**.
2. Détails (ⓘ) : activer **Dans la feuille de partage**. Types acceptés : **URL** et **Texte** seulement.
3. Action **Texte** : `https://questcekia.web.app/mes-parties?text=` puis, sans espace, la variable
   **Entrée du raccourci**.
4. Action **Ouvrir les URL**, avec ce texte.
5. Essayer depuis Lichess avec le **lien de la partie**. Le PGN ne passe pas sans être encodé : partager le lien.
6. **Copier le lien iCloud**, puis le coller dans `RACCOURCI_IPHONE` de `src/app/config.ts` : le mode d'emploi
   affichera alors « Installer le raccourci ».

Le raccourci ne contient ni code ni clé : son lien peut circuler librement.

**Limite** : la partie s'ouvre dans Safari, qui garde ses données à part de l'appli de l'écran d'accueil. La partie
est donc dans Safari. Pour qu'elle rejoigne l'arbre, il faut avoir ouvert le lien d'invitation dans Safari.

Recette pas encore essayée sur un vrai iPhone (22/12/2026).
