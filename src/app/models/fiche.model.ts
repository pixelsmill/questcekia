import { Fleche } from './echecs.model';

/** Ce que Paul raconte sur une position. */
export interface Fiche {
  numero: string;
  titre: string;
  /** Un ordre de coups qui mène à la position, en notation anglaise (« Nf3 Nf6 g3 »). Vide au départ. */
  coups: string;
  /** Position de la fiche : pièces, trait, roques, prise en passant (FEN sans les compteurs). */
  position: string;
  fleches: Fleche[];
  /** Écrite pour avancer, pas racontée par Paul : l'écran le dit. */
  essai?: boolean;
  /** Absent tant que Paul n'a pas raconté la position. */
  contenu?: ContenuFiche;
}

export interface ContenuFiche {
  reflexe: string;
  comprendre: string[];
  /** Troisième bloc, au titre libre (« Et alors ? », « Bref »…). */
  fin: { titre: string; texte: string };
}
