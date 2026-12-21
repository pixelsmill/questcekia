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
  /** Multiplie la largeur du trait (1 par défaut). */
  epaisseur?: number;
  /** Opacité de 0 à 1 (1 par défaut). */
  opacite?: number;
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

/** Case coloriée sur l'échiquier. */
export interface CaseColoriee {
  square: string;
  color: string;
}

/** Texte et dessins posés sur une position. */
export interface Annotation {
  commentaire: string;
  fleches: Fleche[];
  cases: CaseColoriee[];
}

/** Un coup d'un PGN annoté, avec les variantes qui auraient pu le remplacer. */
export interface CoupAnnote extends Coup, Annotation {
  /** Commentaire placé avant le coup. */
  commentaireAvant: string;
  /** Avis en codes PGN : « $1 » pour !, « $2 » pour ?, « $18 » pour « les Blancs gagnent »… */
  avis: string[];
  /** Autres suites possibles à la place de ce coup. */
  variantes: CoupAnnote[][];
  /** Suites qui répondent à ce coup, hors ligne principale (certaines études les rangent ainsi). */
  suites: CoupAnnote[][];
}

export const FEN_DEPART = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
