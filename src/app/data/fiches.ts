import { Fiche } from '../models/fiche.model';

const ROUGE = 'var(--rouge)';

/**
 * Fiches d'essai, reprises de la maquette, en attendant la base et les enregistrements de Paul.
 * Seule la 07 est rédigée : on n'invente rien au nom de Paul pour les autres.
 */
export const FICHES: Fiche[] = [
  {
    // 1.Cf3 d5 2.g3 Cf6 3.Fg2 c5 4.O-O Cc6
    numero: '07',
    titre: 'Ne donne pas ton adresse',
    position: 'r1bqkb1r/pp2pppp/2n2n2/2pp4/8/5NP1/PPPPPPBP/RNBQ1RK1 w kq -',
    fleches: [
      { from: 'd2', to: 'd4', color: ROUGE },
      { from: 'b2', to: 'b3', color: ROUGE },
      { from: 'c2', to: 'c4', color: ROUGE },
      { from: 'd2', to: 'd3', color: ROUGE },
    ],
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
    // 1.e4 e6 2.d3 d5 3.Cd2 Cf6 4.Cgf3 c5 5.g3 Cc6 6.Fg2 Fe7 7.O-O O-O
    numero: '06',
    titre: 'Contre la française',
    position: 'r1bq1rk1/pp2bppp/2n1pn2/2pp4/4P3/3P1NP1/PPPN1PBP/R1BQ1RK1 w - -',
    fleches: [],
  },
  {
    // 1.e4 c5 2.Cf3 d6 3.d3 Cc6 4.g3
    numero: '05',
    titre: 'Contre la sicilienne',
    position: 'r1bqkbnr/pp2pppp/2np4/2p5/4P3/3P1NP1/PPP2P1P/RNBQKB1R b KQkq -',
    fleches: [],
  },
  {
    // 1.Cf3 Cf6 2.g3 g6 3.Fg2 Fg7
    numero: '03',
    titre: 'Contre g6',
    position: 'rnbqk2r/ppppppbp/5np1/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq -',
    fleches: [],
  },
];
