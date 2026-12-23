import { Fleche } from '../models/echecs.model';
import { Fiche } from '../models/fiche.model';

const fleches = (...coups: string[]): Fleche[] =>
  coups.map((c) => ({ from: c.slice(0, 2), to: c.slice(2, 4), color: 'var(--rouge)' }));

/**
 * Fiches d'essai, en attendant celles de Paul : textes écrits pour avancer, à remplacer.
 * Les positions sont celles qui reviennent dans les parties en base et dans les études
 * consultées ; aucun texte n'en est copié. `essai` le signale à l'écran.
 */
export const FICHES: Fiche[] = [
  {
    numero: '01',
    coups: '',
    titre: 'Par quoi commencer ?',
    position: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
    essai: true,
    fleches: fleches('g1f3', 'g2g3', 'e2e4'),
    contenu: {
      reflexe: 'Joue Cf3. Tu développes une pièce, et tu ne dévoiles pas encore ton plan.',
      comprendre: [
        'La KIA, c’est une installation plus qu’une suite de coups : Cf3, g3, Fg2, le roque, d3, puis souvent e4.',
        'Tu peux aussi commencer par g3, ou par e4 suivi de d3, surtout contre la française ou la sicilienne.',
      ],
      fin: {
        titre: 'C’est comme…',
        texte:
          'Pour aller au même endroit, tu peux prendre l’autoroute ou les petites routes. L’important, c’est de savoir où tu vas.',
      },
    },
  },
  {
    numero: '03',
    coups: 'Nf3 Nf6 g3 g6 Bg2 Bg7',
    titre: 'Il te copie, laisse-le faire',
    position: 'rnbqk2r/ppppppbp/5np1/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq -',
    essai: true,
    fleches: fleches('e1g1'),
    contenu: {
      reflexe: 'Roque. Ton roi est à l’abri, et tu gardes tous tes plans.',
      comprendre: [
        'La position est un miroir, mais c’est à toi de jouer. Ton avantage, c’est ce coup d’avance.',
        'Après le roque, tu choisis : d3 puis e4 pour la KIA, ou d4 si tu veux prendre le centre tout de suite.',
      ],
      fin: {
        titre: 'Le miroir',
        texte: 'Celui qui te copie finit toujours par copier un coup de trop.',
      },
    },
  },
  {
    numero: '04',
    coups: 'e4 e6 d3 d5',
    titre: 'Garde ta dame',
    position: 'rnbqkbnr/ppp2ppp/4p3/3p4/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq -',
    essai: true,
    fleches: fleches('b1d2'),
    contenu: {
      reflexe: 'Joue Cd2. Le cavalier protège e4 et ferme la colonne d.',
      comprendre: [
        'Regarde la menace : il prend en e4, tu reprends avec le pion, et il échange les dames en d1. Ton roi reprend et ne peut plus roquer.',
        'Avec le cavalier en d2, tu reprends en e4 avec lui, et la colonne d reste fermée.',
        'Oui, il bouche ton fou c1. Il repartira plus tard, souvent par f1.',
      ],
      fin: {
        titre: 'Bref',
        texte:
          'Tu prépares une attaque sur son roi. Sans les dames, c’est tout de suite moins drôle.',
      },
    },
  },
  {
    numero: '05',
    coups: 'e4 c5 Nf3 d6 d3 Nc6 g3',
    titre: 'La sicilienne sans réviser',
    position: 'r1bqkbnr/pp2pppp/2np4/2p5/4P3/3P1NP1/PPP2P1P/RNBQKB1R b KQkq -',
    essai: true,
    fleches: fleches('f1g2', 'e1g1'),
    contenu: {
      reflexe: 'Quoi qu’il réponde, ta suite est prête : Fg2, puis le roque.',
      comprendre: [
        'Il espérait d4 et ses variantes apprises par cœur. Avec d3, tu l’emmènes sur ton terrain.',
        'Ensuite, deux plans : c3 et d4 pour ouvrir le centre, ou Ch4 et f4 pour partir à l’attaque.',
        'Lui va avancer à l’aile dame. N’essaie pas de tout arrêter : va plus vite que lui de ton côté.',
      ],
      fin: {
        titre: 'C’est comme…',
        texte: 'Il a révisé l’Italie, tu l’interroges sur le Portugal.',
      },
    },
  },
  {
    numero: '06',
    coups: 'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6 Bg2 Be7 O-O O-O',
    titre: 'Pose la tour, puis serre',
    position: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/4P3/3P1NP1/PPPN1PBP/R1BQ1RK1 w - -',
    essai: true,
    fleches: fleches('f1e1', 'e4e5'),
    contenu: {
      reflexe: 'Joue Te1. Au coup suivant, e5 chasse le cavalier qui garde son roi.',
      comprendre: [
        'La tour soutient e4 et prépare e5. Ce pion coupera l’échiquier en deux.',
        'Après e5, tes pièces glissent vers son roi : Cf1, h4, Ff4, puis Ch2 et Cg4.',
        'Lui attaque à l’aile dame. Il gagnera peut-être un pion là-bas. Toi, tu vises le roi.',
      ],
      fin: {
        titre: 'Et alors ?',
        texte: 'Il te prend un pion en a2 ? Dis merci : pendant ce temps, il ne défend pas.',
      },
    },
  },
  {
    numero: '07',
    coups: 'Nf3 d5 g3 Nf6 Bg2 c5 O-O Nc6',
    titre: 'Ne donne pas ton adresse',
    position: 'r1bqkb1r/pp2pppp/2n2n2/2pp4/8/5NP1/PPPPPPBP/RNBQ1RK1 w kq -',
    essai: true,
    fleches: fleches('d2d4', 'b2b3', 'c2c4', 'd2d3'),
    contenu: {
      reflexe: "Avant de jouer d3, demande-toi : qu'est-ce que mon adversaire apprend de ce coup ?",
      comprendre: [
        "Tant que d3 n'est pas joué, les Noirs ne savent pas si tu vises la KIA, un Réti avec c4 ou autre chose.",
        "Chaque coup d'attente utile (roque, Te1…) les oblige à se découvrir en premier.",
      ],
      fin: {
        titre: 'Et alors ?',
        texte:
          "« Les jeunes qui annoncent leurs vacances sur les réseaux, ils rentrent et la maison est vide. d3 trop tôt, c'est pareil : tu donnes ton adresse. »",
      },
    },
  },
  {
    numero: '08',
    coups: 'Nf3 Nf6 g3 g6 Bg2 Bg7 O-O d6 d3 O-O',
    titre: 'Casse le miroir',
    position: 'rnbq1rk1/ppp1ppbp/3p1np1/8/8/3P1NP1/PPP1PPBP/RNBQ1RK1 w - -',
    essai: true,
    fleches: fleches('e2e4'),
    contenu: {
      reflexe: 'Joue e4. Prends le centre avant qu’il ne le fasse.',
      comprendre: [
        'Tout est pareil des deux côtés, et c’est à toi. Si tu joues un coup pour rien, tu lui donnes ton avance.',
        'Après e4, déplace le cavalier de f3, vers h4 ou e1 : la route est libre pour f4 et l’attaque.',
      ],
      fin: {
        titre: 'Après vous',
        texte: 'Deux personnes polies devant une porte, ça peut durer longtemps. Passe.',
      },
    },
  },
  {
    numero: '09',
    coups: 'Nf3 c5 g3 d5 Bg2 Nc6 O-O e5 d3 Nf6',
    titre: 'Son grand centre, ta cible',
    position: 'r1bqkb1r/pp3ppp/2n2n2/2ppp3/8/3P1NP1/PPP1PPBP/RNBQ1RK1 w kq -',
    essai: true,
    fleches: fleches('e2e4'),
    contenu: {
      reflexe: 'Joue e4, tout de suite. N’attends pas qu’il soit bien installé.',
      comprendre: [
        'Trois pions au centre, c’est impressionnant. Mais son roi est encore au milieu, et le tien a déjà roqué.',
        'Tu as peur pour le pion e4 ? S’il échange les pions puis le prend avec son cavalier, tu prends le sien en e5 : ton fou g2 vise alors ce cavalier.',
        'S’il avance d4, le centre se ferme. Tu prépares f4 et tu attaques son côté roi.',
      ],
      fin: {
        titre: 'Même pas peur',
        texte: 'Plus il avance de pions, plus il a de choses à garder.',
      },
    },
  },
  {
    numero: '10',
    coups: 'Nf3 c5 g3 Nc6 Bg2 d5 O-O e5 d3 f5',
    titre: 'Il a oublié son roi',
    position: 'r1bqkbnr/pp4pp/2n5/2pppp2/8/3P1NP1/PPP1PPBP/RNBQ1RK1 w kq -',
    essai: true,
    fleches: fleches('e2e4'),
    contenu: {
      reflexe: 'Joue e4 et ouvre le centre. Son roi est dessus.',
      comprendre: [
        'Il a joué quatre coups de pions et sorti une seule pièce. Toi, tu as roqué.',
        'Quand tu es en avance, tu ouvres des lignes. Quand tu es en retard, tu les fermes. Là, tu es en avance.',
        'Si tu lui laisses le temps de roquer, son grand centre devient vraiment gênant.',
      ],
      fin: {
        titre: 'La maison sans toit',
        texte: 'Quatre beaux murs, et il pleut dans le salon. N’attends pas qu’il pose les tuiles.',
      },
    },
  },
];
