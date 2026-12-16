import { Injectable } from '@angular/core';
import { FICHES } from '../data/fiches';
import { Coup } from '../models/echecs.model';
import { Fiche } from '../models/fiche.model';

/** Ce qu'une partie a à voir avec nos fiches, et le coup où s'arrêter. */
export interface Rencontre {
  fiche: Fiche | null;
  kia: boolean;
  /** Index du coup à montrer (-1 : position de départ). */
  index: number;
}

/** Au-delà, la structure KIA ne dit plus rien de l'ouverture. */
const DEMI_COUPS_OUVERTURE = 24;

/**
 * Identifiant d'une position : la même, quel que soit l'ordre des coups qui y mène.
 * Pièces, trait, roques, prise en passant ; sans les compteurs de coups.
 */
export function clePosition(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

/** Les Blancs ont-ils posé la KIA : Cf3, g3, Fg2 et d3 ? */
export function estKia(fen: string): boolean {
  const rangees = fen
    .split(' ')[0]
    .replace(/\d/g, (n) => '.'.repeat(Number(n)))
    .split('/');
  const [rangee3, rangee2] = [rangees[5], rangees[6]];
  return rangee3[3] === 'P' && rangee3[5] === 'N' && rangee3[6] === 'P' && rangee2[6] === 'B';
}

@Injectable({ providedIn: 'root' })
export class FichesService {
  private readonly parPosition = new Map(FICHES.map((f) => [f.position, f]));

  pourPosition(fen: string): Fiche | null {
    return this.parPosition.get(clePosition(fen)) ?? null;
  }

  /** Cherche la fiche croisée par une partie : une fiche rédigée d'abord, sinon la plus avancée. */
  rencontre(coups: Coup[]): Rencontre {
    const croisees = coups
      .map((c, index) => ({ fiche: this.pourPosition(c.fen), index }))
      .filter((r) => r.fiche !== null);
    const choisie = croisees.filter((r) => r.fiche?.contenu).at(-1) ?? croisees.at(-1);
    const indexKia = coups.slice(0, DEMI_COUPS_OUVERTURE).findIndex((c) => estKia(c.fen));
    return {
      fiche: choisie?.fiche ?? null,
      kia: indexKia >= 0,
      index: choisie?.index ?? (indexKia >= 0 ? indexKia : Math.min(9, coups.length - 1)),
    };
  }
}
