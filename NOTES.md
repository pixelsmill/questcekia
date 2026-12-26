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

## Le même bandeau partout (Hubert, 23/12/2026)

Le logo « Qu'est-ce KIA ? » est en haut de chaque page, sauf l'accueil, qui l'a déjà en grand. Il remplace le haut noir
(partie) et le haut rouge (détour), et le cadenas « Toi et Paul ». À droite, un seul bouton : la croix ferme la partie,
« Ma partie » termine l'essai, « Les fiches » ramène à la liste. L'adversaire, la date et le résultat sont
écrits en petit à gauche de la croix, et seulement là. L'espace entre les flèches reste libre quand il n'y a pas de fiche :
Hubert lui trouvera un usage.

Au départ d'une partie, avant le premier coup, les fiches qu'elle croise sont proposées sous les flèches, coup par
coup, ou un mot dit qu'il n'y en a pas. La fiche 01, sur la position de départ, est toujours en haut. Elle ne s'ouvre pas
d'office et ne compte pas parmi les fiches croisées : toutes les parties l'ont.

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

## Où on en est (repris des conversations sur le PC, 22/12/2026)

**En service chez Firebase** (projet `questcekia`, mis à jour le 26/12)

- Fonctions, en Europe (`europe-west1`), livrées le 26/12 : `enregistrerPartie`, `retirerPartie`, `resumerFiche`, et pour
  l'atelier `atelier`, `envoyerVoix`, `traiterVoix`, `redireBloc`.
- Règles, livrées le 26/12 : `passages/` et `fiches/` se lisent sans compte, tout le reste est fermé, les voix aussi.
  Personne n'écrit depuis l'appli, tout passe par les fonctions.
- Pour l'atelier : stockage des voix, conversion de la voix en texte et droits des fonctions sont en place. Les codes de
  Paul et de Hubert sont acceptés. Alerte de budget à 5 €.
- La clé Anthropic est rangée en secret Firebase. `resumerFiche` est en service, mais aucun écran ne l'appelle et elle
  n'a pas été essayée en vrai.
- Livrer les fonctions depuis le PC : mettre `FUNCTIONS_DISCOVERY_TIMEOUT=180`, sinon la commande abandonne au chargement
  (60 ne suffit pas).

**En cours : à essayer sur de vrais téléphones** (rien n'a pu l'être depuis le PC)

- Android : partager une partie, Hubert l'a fait, ça marche (22/12).
- iPhone : le bouton « Coller ma partie », puis créer le raccourci. La recette n'a jamais été essayée.
- L'atelier : enregistrer une vraie voix, puis regarder les fiches proposées. Jamais fait.
- Ouvrir le lien d'invitation, puis partager une partie : elle doit dire « Dans l'arbre des possibilités ».

**Ensuite** (l'ordre n'est pas décidé)

- La voix et les vrais textes de Paul, à la place des 8 fiches d'essai.
- Retirer les 27 parties d'essai (`origine: "dev"`) avant d'ouvrir au club.
- L'export en étude Lichess, les idées de la boucle.

**Consignes pour Claude**

- Hubert aime discuter et vérifier que c'est bien avant de mettre en place : montrer, attendre son accord, puis livrer.
- Quand Hubert dit qu'un écran « ne va pas », ou qu'un élément doit y trouver sa place : proposer 2 ou 3 pistes courtes et
  attendre son choix. Une retouche précise qu'il dicte (couleur, mot, transparence) se fait tout de suite.
- `maquettes/` est la référence du design : on la lit, on ne la modifie pas.
- `.claude/` reste sur le PC (hors git). Il ne contient que le lancement local : `npx ng serve --port 4300`.

## L'onglet Fiches (22/12/2026)

- Les 9 fiches d'essai sont dans le code (`src/app/data/fiches.ts`). Celles que Paul publie sont en base et les remplacent.
- La liste suit la maquette `SovFiches`. Une fiche s'ouvre dans l'Explorer (`/fiches/07`),
  ses coups déjà joués et son texte ouvert. L'accueil affiche le vrai nombre de fiches.
- Deux ordres : « Coup par coup », à gauche et par défaut (regroupées par numéro du dernier coup joué, la plus récente en
  haut de chaque coup), et « Les dernières » (la plus récente en haut).
- Pas repris de la maquette pour l'instant : les favoris.

## Décisions de design et idées écartées (conversations du 04 au 22/12/2026)

**Décidé**

- Style « école soviétique », très lisible. Essayés puis laissés de côté : 1967, Levant, combat, satirique, stéphanois,
  Gaston, Queen's Gambit. Leurs maquettes sont gardées.
- Arrondis réservés à ce qui se touche. Les titres restent à angles droits.
- Sur l'accueil, l'exploration est l'accès principal, devant la vidéo, les fiches et le partage.
- « Tu vas faire quoi ? » quand c'est aux Blancs, « Réponse des Noirs » quand c'est aux Noirs.
- L'en-tête et l'échiquier restent visibles quand on défile ; la ligne des coups, les flèches et la fiche glissent dessous
  (22/12, remplace la règle du 10/12 : garder aussi les coups et les flèches laissait trop peu de place au texte).
- Plus tard, pas maintenant (idée de Hubert, 22/12) : faire bouger les pièces selon la position du défilement.
- Au-delà de 99 fiches, « fiches KIA » passe sur deux lignes, plus à droite, le bas de « KIA » aligné sur le nombre.
- Trois publics : le joueur qui débute, le joueur confirmé qui partage ses parties, et Paul. Hubert est l'admin.
- Le mot « club » n'apparaît nulle part dans l'appli (08/12 pour l'accueil, 23/12 partout) : elle n'est pas forcément
  réservée à un club. On dit « l'arbre des possibilités ».
- Accès simple, par secret partagé, comme dans « On chante quoi ? ». L'appli ne parle
  jamais de code (23/12) : c'est le lien d'invitation qui le contient.
- En exploration, la puce sur un coup donne le nombre de fois où il a été joué. Flèches rouges pour les Blancs, un peu
  transparentes. Arriver sur Explorer par le menu repart du premier coup et efface l'historique.
- Une partie s'ouvre sur son premier coup, sans sauter à la première fiche. La croix la ferme ; la flèche gauche veut
  toujours dire « revenir ».

**Écarté, et pourquoi**

- Les signes « ! » et « ? » : à rediscuter, Hubert en aura peut-être besoin (22/12). La réserve : on y lirait la machine,
  pas Paul.
- Les émoticônes : trop floues. Le tampon « Mouais » : le titre de la fiche suffit. Seul « Hors sujet » garde un tampon.
- L'avis du moteur dans les fiches : retiré des maquettes.
- Le quiz à valider en deux temps : trop compliqué. Jouer le coup, c'est répondre.
- Le fond noir pour les écrans de Paul : « vraiment moche ».
- Les dernières fiches et les parties du club sur l'accueil : un bouton suffit.
- Le lecteur d'études dans l'Explorer : on part des parties en base.
- Chess.com, la coupe au 12e ou au 25e coup, la colonne « parent », l'import d'étude : voir plus haut.

## Stockfish et Claude : ce qui existe, ce qui manque (22/12/2026)

Hubert prévoit d'utiliser les deux bientôt. Autres dépôts publics à lire au besoin, sans les modifier :
[chess-outpost](https://github.com/pixelsmill/chess-outpost) et [ilovecards](https://github.com/pixelsmill/ilovecards).

**Stockfish : pas intégré.** Rien ici, et rien non plus dans chess-outpost : son `position-evaluator.service.ts` est un
calcul maison (matériel, espace, activité, roi, pions) qui ne cherche pas de coups. Il ne remplace pas un moteur.

- **Pourquoi** (proposé, pas décidé ; le 21/12 : « on laisse comme ça pour l'instant ») :
  - soit un bouton « Ça tient ? » après un essai, avec une réponse en mots plutôt qu'une note ;
  - soit la largeur des flèches : la puce dirait ce que les gens jouent, la flèche ce que ça vaut. Aujourd'hui, la largeur
    dit seulement que le coup est fréquent.
- **Piste 1, à essayer d'abord (proposée)** : les évaluations toutes faites de Lichess,
  `https://lichess.org/api/cloud-eval?fen=…&multiPv=3`. Rien à installer, lisible depuis le navigateur. Essai sur 7 de
  nos parties : 7 positions connues sur 7 après 5 coups, 6 après 7 coups, 2 après 9 coups, aucune après 12. Une position
  inconnue répond 404.
- **Piste 2, en complément (proposée)** : le paquet npm `stockfish` (19.0.2), version `lite-single` : 1,8 Mo, tourne dans le
  téléphone sans réglage du serveur. À charger dans un Web Worker, au premier appui seulement. Licence GPL 3 : à décider
  avant de l'ajouter, car ce dépôt est public mais n'a pas encore de licence.
- Pour ne pas refaire Lichess (proposé) : ni barre d'évaluation, ni note en chiffres.

**Claude : déjà branché, pas encore utilisé.**

- Modèle : Haiku (`claude-haiku-5-5`), réglé par `MODELE_CLAUDE` dans `functions/.env`. ilovecards utilise un Haiku plus
  ancien : ne pas recopier son nom de modèle.
- Serveur : `functions/src/index.ts` (`resumerFiche`), repris d'ilovecards : accès refusé sans clé, 30 appels par jour au
  plus, réponse en flux. Appli : `src/app/services/claude.service.ts`, qu'aucun écran n'appelle.
- Encore utile dans ilovecards : `src/app/api/generate/route.ts` reçoit une carte JSON par ligne, affichée dès qu'elle
  arrive. Pratique si un récit de Paul donne plusieurs fiches.
- Il manque, sauf erreur : une clé d'accès `paul` ou `admin`, l'écran de Paul, et la transcription de sa voix. Claude ne lit pas
  l'audio, il lui faut du texte.
- Partage des rôles (proposé) : Claude range ce que Paul raconte et ne juge jamais un coup. Chaque coup cité est vérifié
  par le programme.

## Les deux grandes flèches (Hubert, 21/12/2026)

Partout, coup précédent à gauche et coup suivant à droite, toujours à la même place. En exploration, « suivant »
marche après un « précédent », ou quand les parties n'ont joué qu'un seul coup ici : il le joue.

## Partie et exploration : deux mondes, un passage (Hubert, 21/12/2026)

- Tant qu'on suit ses coups, on est dans sa partie (onglet « Mes parties »).
- Jouer autre chose ouvre un détour (onglet « Explorer »). La partie reste intacte.
- Dans l'essai, « suivant » avance dans l'essai. Revenu au coup de départ, on est dans la partie : « suivant » reprend
  la partie et l'essai est oublié.
- Dans une partie, l'écran reste nu : l'échiquier, les coups, deux flèches (coup précédent, coup suivant)
  toujours au même endroit, et entre elles la fiche, ouverte d'office s'il y en a une. Pas de question, pas de
  commentaire du coup joué, pas de coups du club (Hubert : « dégraisse, simplifie »).
- La fiche est le carrefour : depuis la partie, elle finit sur le coup joué ; depuis l'Explorer, sur les parties du
  joueur passées par là.

## La boucle : ce qui nous distingue d'une étude Lichess (Hubert, 21/12/2026)

« Construire la connaissance partagée à partir des parties soumises, et soumettre sa partie permet d'identifier la ou
les fiches à lire. » Partie partagée → fiches à lire → arbre des possibilités → positions fréquentes sans fiche → Paul raconte
→ nouvelle fiche utile à tous ceux qui sont déjà passés par là.

**Fait le 21/12**

- « Partager une partie » alimente la base (`enregistrerPartie`) : seul l'identifiant Lichess part, le serveur relit la
  partie. Elle ne compte qu'une fois. Poubelle = retirée aussi de la base (`retirerPartie`, jeton donné à celui qui
  partage). La croix, elle, ne fait que fermer une partie ouverte (22/12).
- Le droit d'ajouter vient du lien d'invitation, `https://questcekia.web.app/#acces=LE_CODE` (`cles/{code}`, rôle `club`,
  code dans `code-du-club.local`, hors git). L'appli le retient sans rien dire et l'efface de l'adresse. Sans ce lien, tout
  marche, mais les parties restent sur l'appareil. Sur iPhone, l'appli de l'écran d'accueil ne partage pas ses données
  avec Safari : elle ne reçoit pas l'accès du lien (pas résolu).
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

## L'espace de Paul (discussion du 25/12/2026, tout est à tester)

Rien n'est décidé tant que Paul n'a pas essayé. Il a commenté une partie de KIA en cours et c'était intéressant, mais
c'était exceptionnel : on ne sait pas encore s'il est plus à l'aise avec une partie ou avec une position.

- **La même appli que les joueurs**, ouverte avec un lien à lui (rôle `paul`), avec des boutons en plus. Une page en plus :
  les nouvelles parties partagées et les positions fréquentes sans fiche.
- **Enregistrer**, entre les flèches de l'échiquier, depuis une partie ou une position. Paul avance, recule, essaie.
- **On garde la matière brute** : la voix (format du téléphone, pas de WAV) et le journal de l'échiquier (quelle position
  était affichée, à quel moment). Le texte est tiré de la voix après coup, donc on peut recommencer.
- **Paul joue à l'aveugle** : il peut parler d'une position plusieurs coups plus loin que l'écran. La position affichée est
  un point de départ. On rejoue les coups qu'il cite ; dans le doute, on lui demande.
- **L'IA prépare les fiches, Paul relit et publie.** Elle n'ajoute aucun coup, ne juge pas, ne publie rien.
- **Corriger une fiche bloc par bloc** : « Redire » (voix gardée, l'IA met au propre) ou « Écrire » (clavier, sans IA).
  L'ancienne version est gardée. La position d'une fiche ne se change pas.
- **Première brique, l'enregistreur** : son lien n'existe plus, le micro va avec la vue Paul. Tout reste sur le
  téléphone (IndexedDB, écrit toutes les deux secondes) ; « Les voix » permet de réécouter, récupérer, effacer. Changer
  d'écran termine l'enregistrement et le garde. À essayer sur un vrai téléphone avant de voir Paul.
- **L'atelier, en service depuis le 26/12, pas encore essayé avec une vraie voix** : `/#paul=LE_CODE` ajoute l'onglet « Atelier » (à relire, parties à
  commenter, positions sans fiche, voix) et « Modifier » sur les fiches. Mode d'emploi du serveur :
  `docs/espace-paul.md`. Restent à essayer : la vraie conversion de la voix et un vrai tri par Claude.
- **Vert Saint-Étienne** (`--admin`, 26/12) pour tout ce que seuls Paul et Hubert voient. Les erreurs restent en rouge.
- **Mode essai** (demandé par Hubert le 26/12) : « Visiteur / Paul » en haut de l'accueil, pour tout le monde et sans lien.
  Tant qu'il est ouvert, n'importe qui peut publier, effacer une voix et lire les brouillons : aucun vrai enregistrement
  de Paul avant de le fermer. Au plus 10 voix et 20 blocs par jour.
- **À fermer avant l'ouverture** : `MODE_ESSAI=non` dans `functions/.env` et livrer les fonctions ; `MODE_ESSAI = false`
  dans `acces.service.ts`. Les liens reprennent alors leur rôle.
- Les fiches de Paul sont en base (`fiches/`) et remplacent celles de l'appli, qui restent dans le code. Une seule fiche
  par position.
- Voix en texte : Google Speech-to-Text, au plus vingt minutes par enregistrement. Tout est gardé.
- **Pas fait** : faire écouter Paul aux joueurs, bloc par bloc. À voir avec lui.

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
