import { Injectable } from '@angular/core';
import { Chess } from 'chess.js';
import { Coup, FEN_DEPART, Piece, TypePiece } from '../models/echecs.model';

const NOMS_PIECES: Record<TypePiece, string> = {
  p: 'pion',
  n: 'cavalier',
  b: 'fou',
  r: 'tour',
  q: 'dame',
  k: 'roi',
};

export interface PartieChargee {
  coups: Coup[];
  fenDepart: string;
  entetes: Record<string, string>;
}

/**
 * Outils d'échecs sans état : images des pièces, noms en français, lecture d'un PGN.
 * Porté de chess-outpost (services/chess.service.ts).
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
    for (const ligne of pgn.split('\n')) {
      const propre = ligne.trim();
      if (!propre.startsWith('[') || !propre.endsWith(']')) break;
      const trouve = propre.match(/\[(\w+)\s+"(.*)"\]/);
      if (trouve) entetes[trouve[1]] = trouve[2];
    }
    return entetes;
  }

  /**
   * Charge un PGN et rend la liste des coups avec la position après chacun.
   * Rend null si le PGN est illisible.
   */
  chargerPgn(pgn: string): PartieChargee | null {
    const chess = new Chess();
    try {
      chess.loadPgn(this.nettoyerPgn(pgn));
    } catch {
      return null;
    }
    const fenDepart = chess.getHeaders()['FEN'] ?? FEN_DEPART;
    const rejeu = new Chess(fenDepart);
    const coups: Coup[] = chess.history({ verbose: true }).map((coup) => {
      rejeu.move(coup.san);
      return {
        san: coup.san,
        from: coup.from,
        to: coup.to,
        promotion: coup.promotion,
        fen: rejeu.fen(),
      };
    });
    return { coups, fenDepart, entetes: this.lireEntetes(pgn) };
  }

  /** Sépare en-têtes et coups, recolle les coups et ajoute « 1. » s'il manque. */
  private nettoyerPgn(pgn: string): string {
    const entetes: string[] = [];
    const lignesCoups: string[] = [];
    let dansEntetes = true;

    for (const ligne of pgn.split('\n')) {
      const propre = ligne.trim();
      if (propre === '') {
        dansEntetes = false;
        continue;
      }
      if (dansEntetes && propre.startsWith('[') && propre.endsWith(']')) {
        entetes.push(propre);
      } else {
        dansEntetes = false;
        lignesCoups.push(propre);
      }
    }

    let coups = lignesCoups.join(' ').replace(/\s+/g, ' ').trim();
    if (coups && !/^1\./.test(coups) && /^[a-zA-Z]/.test(coups)) {
      coups = '1. ' + coups;
    }
    return [...entetes, '', coups].join('\n');
  }
}
