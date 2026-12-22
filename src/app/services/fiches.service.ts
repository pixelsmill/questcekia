import { Injectable, signal } from '@angular/core';
import { FICHES } from '../data/fiches';
import { Coup } from '../models/echecs.model';
import { Fiche } from '../models/fiche.model';
import { clePosition } from './position';

export { clePosition } from './position';

/** Une fiche croisée par une partie, et le coup qui y mène. */
export interface FicheCroisee {
  fiche: Fiche;
  index: number;
}

/** Ce qu'une partie a à voir avec nos fiches, et le coup où s'arrêter. */
export interface Rencontre {
  /** Fiches à lire, dans l'ordre de la partie. */
  fiches: FicheCroisee[];
  kia: boolean;
  /** Index du coup à montrer (-1 : position de départ). */
  index: number;
}

export type OrdreFiches = 'dernieres' | 'coup';

/** Au-delà, la structure KIA ne dit plus rien de l'ouverture. */
const DEMI_COUPS_OUVERTURE = 24;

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
  /** Toutes les fiches, la dernière en premier. */
  readonly toutes: readonly Fiche[] = [...FICHES].sort((a, b) => b.numero.localeCompare(a.numero));
  /** Ordre choisi dans la liste, gardé quand on revient d'une fiche. */
  readonly ordre = signal<OrdreFiches>('dernieres');
  private readonly parPosition = new Map(FICHES.map((f) => [f.position, f]));

  pourPosition(fen: string): Fiche | null {
    return this.parPosition.get(clePosition(fen)) ?? null;
  }

  parNumero(numero: string): Fiche | null {
    return FICHES.find((f) => f.numero === numero) ?? null;
  }

  /** Fiches croisées par une suite de coups, chacune une fois, dans l'ordre. */
  croisees(coups: Coup[]): FicheCroisee[] {
    const vues = new Set<Fiche>();
    return coups.flatMap((c, index) => {
      const fiche = this.pourPosition(c.fen);
      if (!fiche?.contenu || vues.has(fiche)) return [];
      vues.add(fiche);
      return [{ fiche, index }];
    });
  }

  /** On s'arrête sur la première fiche à lire, sinon là où la KIA est posée. */
  rencontre(coups: Coup[]): Rencontre {
    const fiches = this.croisees(coups);
    const indexKia = coups.slice(0, DEMI_COUPS_OUVERTURE).findIndex((c) => estKia(c.fen));
    return {
      fiches,
      kia: indexKia >= 0,
      index: fiches[0]?.index ?? (indexKia >= 0 ? indexKia : Math.min(9, coups.length - 1)),
    };
  }
}
