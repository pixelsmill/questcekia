/** Couleur d'un camp, comme dans chess.js. */
export type Couleur = 'w' | 'b';

/** Type de pièce, comme dans chess.js : p, n, b, r, q, k. */
export type TypePiece = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type Orientation = 'white' | 'black';

export interface Piece {
  type: TypePiece;
  color: Couleur;
}

/** Une pièce posée sur l'échiquier, avec un identifiant stable pour animer ses déplacements. */
export interface PiecePlacee {
  id: string;
  square: string;
  piece: Piece;
}

/** Flèche dessinée sur l'échiquier, d'une case à l'autre. */
export interface Fleche {
  from: string;
  to: string;
  color?: string;
}

/** Coup joué, tel que l'échiquier l'émet et que l'historique le garde. */
export interface Coup {
  san: string;
  from: string;
  to: string;
  promotion?: string;
  /** Position après le coup (FEN). */
  fen: string;
}

export const FEN_DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
