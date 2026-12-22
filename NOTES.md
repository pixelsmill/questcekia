# Qu'est-ce KIA ? — notes de conception

**Vocabulaire :** à l'écran on dit « fiche » (« position commentée », essayé le 08/12/2026, est abandonné).

## La règle du projet : ne pas refaire Lichess (Hubert, 16/12/2026)

« Si à la fin on fait comme Lichess, on a perdu notre temps. » On investit sur ce qui nous différencie ou complète Lichess.

**Question à poser avant chaque fonction : est-ce qu'une étude Lichess le fait déjà ?** Si oui, on s'y branche ou on s'en passe.

| À nous (différenciant)                        | Avec Lichess (complémentaire)              | On ne refait pas                    |
| --------------------------------------------- | ------------------------------------------ | ----------------------------------- |
| Paul parle, l'appli range en fiches courtes   | Importer une partie par son lien           | Un éditeur d'études ou de variantes |
| Ta partie t'amène à la bonne fiche            | Lire une étude (coups, variantes, flèches) | L'analyse par ordinateur            |
| Les fiches reviennent pour qu'on les retienne | Les réponses des Noirs les plus jouées     | Une base de parties                 |
| Le ton, l'humour, les parties du club         | Exporter avec des liens vers nos fiches    | Le jeu en ligne                     |

**Choix techniques qui en découlent** (proposés, rien n'est codé) :

- Format d'échange : PGN, import et export. Chess.com est abandonné.
- Une fiche s'attache à une position (pièces, trait, roques, prise en passant), pas à un nœud : Lichess ne donne pas
  d'identifiant de nœud, et la même position arrive par plusieurs ordres de coups.
- Lecteur de PGN : `@mliebelt/pgn-parser` (Apache 2.0). Pas `chessops` (GPL) dans le navigateur.
- Études publiques pour les essais : `3eer0qec` (Masterclass 5, Sylvain Ravot, en français), `OJMYqqiT`, `nZi1Nmny`.
  Leurs textes appartiennent à leurs auteurs : essais seulement, jamais publiés dans l'appli.

## Stockage des parties et de l'arbre (décidé avec Hubert, 17/12/2026)

- **Pas d'étude stockée en un bloc JSON.** L'étude Lichess (PGN) n'est qu'un format d'import et d'export,
  fabriqué à la demande. En fonctionnement normal, on part d'une base vide que les joueurs remplissent en
  partageant leurs parties.
- **Pas d'optimisation de volume** : on vise au mieux 200 parties, gardées entières (pas de coupe au 12e ou 25e coup).
- **Une partie = un document privé** (le joueur et Paul) : joueurs, date, résultat, lien Lichess, PGN d'origine.
- **Une ligne par position traversée, avec tout ce qu'on sait** (garder le potentiel, Hubert 17/12) :

  | position            | partie                                             | n° du demi-coup | coup joué ensuite          |
  | ------------------- | -------------------------------------------------- | --------------- | -------------------------- |
  | hash de la position | id de la partie (tiré au hasard, pas l'id Lichess) | 7               | d3 (vide en fin de partie) |

  Pas de colonne « parent » : la position d'avant ou d'après est au demi-coup précédent ou suivant.
  Ces lignes sont lisibles par le club. La confidentialité n'est pas un enjeu fort : les noms et le lien
  Lichess restent dans le document de la partie (joueur et Paul), et l'appli ne propose pas de relire
  la partie d'un autre, sans que la base l'empêche.

- Une position atteinte par plusieurs ordres de coups n'existe qu'une fois : c'est un graphe, pas un arbre.
- **Hash** de la position (pièces, trait, roques, prise en passant) comme identifiant, texte de la position à côté.
- **Les fiches** se rangent à part, sous le même hash.
- **Pas d'import d'étude** (Hubert, 17/12) : le stockage est fait pour des parties. **Export en étude Lichess : oui, plus tard.**
- **En base depuis le 17/12** : 27 parties d'essai (`essais/parties-kia.pgn`, vraies parties de tournois Lichess,
  noms inventés), marquées `origine: "dev"` sur chaque document, plus une `note` « pas une partie du club » sur chaque partie
  (`parties/` et `passages/`). Hash : FNV-1a 64 bits de la clé de position (`src/app/services/position.ts`).

## Règle d'écran : l'échiquier ne bouge pas (Hubert, 21/12/2026)

Sur l'Explorer, l'échiquier est toujours à la même hauteur. Rien ne s'ajoute entre le titre et lui : tout ce qui
apparaît ou disparaît (partie ouverte, fiches à lire, messages) va en dessous du bandeau.

## Partager depuis l'appli Lichess (22/12/2026)

L'appli installée apparaît dans le menu de partage d'Android (`share_target` du manifeste). Lichess y envoie le lien
de la partie ou son PGN, brut ou annoté, en texte. On n'en garde que l'identifiant, et la partie est relue chez
Lichess. L'iPhone ne propose pas les applis web dans ce menu : là, on copie, puis « Coller ma partie ». Pour s'en
passer, un raccourci Apple à créer une fois sur un iPhone (`docs/raccourci-iphone.md`), comme pour « On chante
quoi ? » ; son lien va dans `src/app/config.ts`. Tout est expliqué au joueur dans le mode d'emploi (`/installer`,
picto téléphone en haut à droite de l'accueil).

## Travailler du téléphone et du PC, livrer (22/12/2026)

- GitHub relie les deux : `git pull` avant de commencer, `git push` avant de changer d'appareil.
- Tout ce qui arrive sur `main` est publié sur le site, si les tests passent (`.github/workflows/livrer.yml`).
  Un travail en cours va sur une autre branche. `[skip ci]` dans le message de commit évite la livraison.
- Les fonctions et les règles Firestore se livrent toujours depuis le PC, avec `firebase deploy`.
- Les décisions s'écrivent ici : les conversations avec Claude ne passent pas d'un appareil à l'autre.

## L'onglet Fiches (22/12/2026)

- Les fiches sont dans le code (`src/app/data/fiches.ts`), pas en base. Les 8 actuelles sont des essais.
- La liste suit la maquette `SovFiches`, la dernière en premier. Une fiche s'ouvre dans l'Explorer (`/fiches/07`),
  ses coups déjà joués et son texte ouvert. L'accueil affiche le vrai nombre de fiches.
- Pas repris de la maquette pour l'instant : les favoris et le tri « Coup par coup ».

## Les deux grandes flèches (Hubert, 21/12/2026)

Partout, coup précédent à gauche et coup suivant à droite, toujours à la même place. En exploration, « suivant »
marche après un « précédent », ou quand les parties n'ont joué qu'un seul coup ici : il le joue.

## Partie et exploration : deux mondes, un passage (Hubert, 21/12/2026)

- Tant qu'on suit ses coups, on est dans sa partie (haut noir, onglet « Mes parties »).
- Jouer autre chose ouvre un détour (haut rouge, onglet « Explorer »). La partie reste intacte.
- Dans l'essai, « suivant » avance dans l'essai. Revenu au coup de départ, on est dans la partie : « suivant » reprend
  la partie et l'essai est oublié.
- Dans une partie, l'écran reste nu : l'échiquier, les coups, deux flèches (coup précédent, coup suivant)
  toujours au même endroit, et entre elles la fiche, ouverte d'office s'il y en a une. Pas de question, pas de
  commentaire du coup joué, pas de coups du club (Hubert : « dégraisse, simplifie »).
- La fiche est le carrefour : depuis la partie, elle finit sur le coup joué ; depuis l'Explorer, sur les parties du
  joueur passées par là.

## La boucle : ce qui nous distingue d'une étude Lichess (Hubert, 21/12/2026)

« Construire la connaissance partagée à partir des parties soumises, et soumettre sa partie permet d'identifier la ou
les fiches à lire. » Partie partagée → fiches à lire → arbre du club → positions fréquentes sans fiche → Paul raconte
→ nouvelle fiche utile à tous ceux qui sont déjà passés par là.

**Fait le 21/12**

- « Partager une partie » alimente la base (`enregistrerPartie`) : seul l'identifiant Lichess part, le serveur relit la
  partie. Elle ne compte qu'une fois. Croix = retirée aussi de la base (`retirerPartie`, jeton donné à celui qui partage).
- Il faut le code du club, demandé une fois (`cles/{code}`, rôle `club`). Copie dans `code-du-club.local`, hors git.
- Seules les parties de KIA, ou qui croisent une fiche, rejoignent l'arbre.
- Toutes les fiches croisées sont proposées, dans l'ordre de la partie.
- 8 fiches d'essai (03 à 10), marquées à l'écran, à remplacer par celles de Paul. Aucun texte repris des études.

**Idées pour renforcer la boucle (proposées, pas décidées)**

1. « À raconter » : pour Paul, les positions les plus jouées sans fiche.
2. « Là, je n'ai pas compris » : le joueur marque une position de sa partie ; elle remonte dans la liste de Paul.
3. « Une fiche répond à ta partie » : prévenir ceux qui sont déjà passés par la position.
4. « La dernière fois… » : comparer avec ce que le joueur avait joué au même endroit dans sa partie d'avant.
5. « Et toi, tu joues quoi ? » : jouer son coup avant d'ouvrir la fiche, puis voir ce que le club a joué.

## Le dernier bloc d'une fiche : titre libre (piste du 08/12/2026)

Une fiche a trois blocs : « Le réflexe », « Comprendre », puis un bloc au ton différent.

**Ce qu'est ce troisième bloc** : toujours quelque chose de rigolo ou de marquant. Émotionnel, imagé, drôle ou décalé.
Ni un réflexe, ni quelque chose à comprendre.

**Son titre peut changer à chaque fiche.** Il se choisit à deux moments :

- quand Paul rédige : il prend un titre dans la liste ou écrit le sien ;
- quand l'IA trie ce que Paul a raconté à l'oral : elle propose un titre, Paul garde ou change.

**Titres à disposition :**

| Titre              | Quand il va bien                                |
| ------------------ | ----------------------------------------------- |
| Rien à voir        | une histoire décalée, qui a en fait tout à voir |
| Autrement dit      | passe partout                                   |
| Bref               | une phrase courte qui claque                    |
| C'est comme…       | une comparaison                                 |
| Et là, tu retiens  | une formule à garder en tête                    |
| Dans la vraie vie  | une anecdote du quotidien                       |
| Comme dit Paul     | une formule bien à lui                          |
| Paul raconte       | un récit plus long                              |
| L'histoire         | un récit, titre neutre                          |
| Pour t'en souvenir | neutre, dit à quoi ça sert                      |
| L'image            | une image forte, titre neutre                   |

**Registre provoc, le ton de l'appli** (« Et alors ? » est sur la fiche N°07 en maquette) :
Et alors ? · Ça te dérange ? · Tu disais ? · T'es sûr de toi, là ? · Vas-y, joue-le, pour voir · T'as un problème ? ·
Tu vas dire quoi ? · Bravo, champion · T'as cru quoi ? · On t'a rien demandé · Qui t'a appris ça ?

**Jeux de mots en KIA** : Y a KIA demander · KIA dit ça ? · KIA peur ? · KIA laissé la porte ouverte ?

**Registre Gaston / Sammy** (clins d'œil, pas un nom de rubrique) : M'enfin ! · Rogntudjuu ! · J'ai eu une idée… ·
Bof, d3… · Sapristi, Scooby ! · On devrait pas se séparer · Moi, j'y vais pas · Y a quelqu'un ?

Limite proposée : on chambre le coup, jamais le joueur.

**« La mémoire de Paul » est écarté.** Toute la fiche vient de Paul : mettre son nom sur un seul bloc embrouille.
« Comme dit Paul » et « Paul raconte » ont le même défaut, à garder en second choix.

## Idées proposées, pas encore décidées

- Paul signe toute la fiche une seule fois, dans le bandeau : « FICHE N°07 · PAR PAUL » à la place de « KIA · BLANCS ».
- Le lecteur audio (la voix de Paul) remonte sous l'échiquier, puisqu'il raconte toute la fiche.

## Le cœur du projet : ranger ce que Paul raconte (réflexion du 08/12/2026, rien de décidé)

Le défi, dit par Hubert : construire une connaissance organisée et pédagogique à partir de multiples discours qui ne
rentrent pas dans les cases.

- **Le problème** : parler d'une seule position est sans doute impossible. Paul part sur la suite, sur d'autres
  positions, sur des principes. « Une position = un enregistrement = une carte » ne tient pas.
- **Piste** : séparer ce que Paul dit (enregistrement entier, toujours conservé) de ce que les joueurs lisent (cartes).
- **Ce qui peut sortir d'un enregistrement** (déduit, à vérifier) : une idée forte (carte), une suite à jouer
  (« Et si… ? »), un principe valable dans plusieurs positions, une image ou une histoire, un début d'idée pour plus tard.
- **Garde-fous proposés** : une carte à la fois ; seul « Le réflexe » est obligatoire ; dans le doute, on demande à Paul.
- **Crainte sur l'écran « Rejouer une partie »** : Paul doit commenter des positions, pas des parties. Décidé le
  08/12 : écrans « Les parties » et « Rejouer une partie » supprimés. Proposé, pas encore validé : demander au joueur
  « C'est où, ton problème ? ».
- **Prochaine étape proposée** : enregistrer Paul sur deux ou trois positions, sans consigne, juste « tu vas faire quoi, là ? »,
  et partir de la transcription. Ne plus toucher à ses écrans avant.
