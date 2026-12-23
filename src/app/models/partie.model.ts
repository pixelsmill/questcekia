import { Coup, Couleur } from './echecs.model';

/** Partie lue chez Lichess, avant de savoir quel camp jouait le joueur. */
export interface PartieRecue {
  id: string;
  blancs: string;
  noirs: string;
  resultat: '1-0' | '0-1' | '½';
  /** Date au format AAAA-MM-JJ. */
  date: string;
  coups: Coup[];
}

export interface Partie extends PartieRecue {
  /** Camp du joueur qui partage sa partie. */
  camp: Couleur;
  /** Présent quand la partie compte dans l'arbre des possibilités. */
  enBase?: EnBase;
}

/** Place de la partie en base ; le jeton permet de la retirer. */
export interface EnBase {
  partie: string;
  jeton: string | null;
}
