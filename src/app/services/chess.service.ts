import { Injectable } from '@angular/core';
import type { ParseTree } from '@mliebelt/pgn-parser';
import { Chess } from 'chess.js';
import { Annotation, CoupAnnote, FEN_DEPART, Piece, TypePiece } from '../models/echecs.model';

const NOMS_PIECES: Record<TypePiece, string> = {
  p: 'pion',
  n: 'cavalier',
  b: 'fou',
  r: 'tour',
  q: 'dame',
  k: 'roi',
};

/** Couleurs des dessins Lichess : vert, rouge, jaune, bleu. */
const COULEURS_DESSIN: Record<string, string> = {
  G: '#15781b',
  R: '#cf2318',
  Y: '#e6a700',
  B: '#1f5fbf',
};

type CoupLu = ParseTree['moves'][number];
type DessinsPgn = { colorArrows?: string[]; colorFields?: string[] } | null | undefined;

export interface PartieChargee {
  /** Ligne principale ; les variantes sont portées par chaque coup. */
  coups: CoupAnnote[];
  fenDepart: string;
  entetes: Record<string, string>;
  /** Ce qui est écrit ou dessiné avant le premier coup. */
  intro: Annotation;
  /** Nombre de variantes laissées de côté parce qu'elles contiennent un coup interdit. */
  variantesEcartees: number;
}

/**
 * Le paquet est en CommonJS : une fois l'appli construite, ses fonctions ne sont que sous
 * `default` ; dans les tests et en développement, elles sont aussi exposées directement.
 */
async function chargerLecteur(): Promise<typeof import('@mliebelt/pgn-parser').parseGame> {
  const module = (await import('@mliebelt/pgn-parser')) as typeof import('@mliebelt/pgn-parser') & {
    default?: typeof import('@mliebelt/pgn-parser');
  };
  return (module.default ?? module).parseGame;
}

/**
 * Outils d'échecs sans état : images des pièces, noms en français, lecture d'un PGN.
 * Porté de chess-outpost (services/chess.service.ts).
 * `pgn-parser` lit le PGN annoté, `chess.js` vérifie que chaque coup est permis.
 */
@Injectable({ providedIn: 'root' })
export class ChessService {
  imagePiece(piece: Piece): string {
    return `/pieces/${piece.color}${piece.type}.png`;
  }

  nomPiece(piece: Piece): string {
    const couleur = piece.color === 'w' ? 'blanc' : 'noir';
    return `${NOMS_PIECES[piece.type]} ${couleur}`;
  }

  /** Lit les en-têtes [Clé "valeur"] en tête d'un PGN. */
  lireEntetes(pgn: string): Record<string, string> {
    const entetes: Record<string, string> = {};
    for (const ligne of pgn.trim().split('\n')) {
      const propre = ligne.trim();
      if (!propre.startsWith('[') || !propre.endsWith(']')) break;
      const trouve = propre.match(/\[(\w+)\s+"(.*)"\]/);
      if (trouve) entetes[trouve[1]] = trouve[2];
    }
    return entetes;
  }

  /**
   * Lit une partie ou un chapitre d'étude : coups, variantes, commentaires, avis et dessins.
   * Rend null si le PGN est illisible ou si la ligne principale contient un coup interdit.
   * Le lecteur n'est téléchargé qu'au premier PGN, pour garder l'Explorer léger.
   */
  async chargerPgn(pgn: string): Promise<PartieChargee | null> {
    const parseGame = await chargerLecteur();
    const texte = pgn.trim();
    const entetes = this.lireEntetes(texte);
    const fenDepart = entetes['FEN'] ?? FEN_DEPART;
    try {
      const partie = parseGame(texte);
      const bilan = { ecartees: 0 };
      return {
        coups: this.lireLigne(partie.moves, fenDepart, bilan),
        fenDepart,
        entetes,
        intro: this.lireAnnotation(partie.gameComment?.comment, partie.gameComment),
        variantesEcartees: bilan.ecartees,
      };
    } catch {
      return null;
    }
  }

  /** Rejoue une suite de coups depuis une position ; lève une erreur si un coup est interdit. */
  private lireLigne(lus: CoupLu[], fen: string, bilan: { ecartees: number }): CoupAnnote[] {
    const chess = new Chess(fen);
    return lus.map((lu) => {
      const avant = chess.fen();
      const coup = chess.move(lu.notation.notation);
      const variantes: CoupAnnote[][] = [];
      const suites: CoupAnnote[][] = [];
      for (const suite of lu.variations ?? []) {
        // Une variante remplace le coup. Des études en rangent aussi qui lui répondent.
        const remplace = this.essayerLigne(suite, avant, bilan);
        const repond = remplace ? null : this.essayerLigne(suite, chess.fen(), bilan);
        if (remplace) variantes.push(remplace);
        else if (repond) suites.push(repond);
        else bilan.ecartees++;
      }
      return {
        san: coup.san,
        from: coup.from,
        to: coup.to,
        promotion: coup.promotion,
        fen: chess.fen(),
        commentaireAvant: this.nettoyerTexte(lu.commentMove),
        avis: lu.nag ?? [],
        ...this.lireAnnotation(lu.commentAfter, lu.commentDiag),
        variantes,
        suites,
      };
    });
  }

  private essayerLigne(
    lus: CoupLu[],
    fen: string,
    bilan: { ecartees: number },
  ): CoupAnnote[] | null {
    const essai = { ecartees: 0 };
    try {
      const ligne = this.lireLigne(lus, fen, essai);
      bilan.ecartees += essai.ecartees;
      return ligne;
    } catch {
      return null;
    }
  }

  /** Dessins au format Lichess : « Gd2d4 » est une flèche verte, « Rd6 » une case rouge. */
  private lireAnnotation(commentaire: string | undefined, dessins: DessinsPgn): Annotation {
    return {
      commentaire: this.nettoyerTexte(commentaire),
      fleches: (dessins?.colorArrows ?? []).map((d) => ({
        from: d.slice(1, 3),
        to: d.slice(3, 5),
        color: COULEURS_DESSIN[d[0]],
      })),
      cases: (dessins?.colorFields ?? []).map((d) => ({
        square: d.slice(1, 3),
        color: COULEURS_DESSIN[d[0]],
      })),
    };
  }

  /** Les PGN coupent les lignes à 80 caractères : recolle le texte. */
  private nettoyerTexte(texte: string | undefined): string {
    return (texte ?? '').replace(/\s+/g, ' ').trim();
  }
}
