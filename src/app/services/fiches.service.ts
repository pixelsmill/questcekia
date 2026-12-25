import { Injectable, computed, signal } from '@angular/core';
import { FICHES } from '../data/fiches';
import { Coup } from '../models/echecs.model';
import { Fiche } from '../models/fiche.model';
import { FicheEnBase, lireFichesEnBase } from './fiches-en-base';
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

const CLE_COPIE = 'kia.fiches';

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
  /** Publiées par Paul. La copie gardée sur l'appareil sert dès l'ouverture, et sans réseau. */
  private readonly enBase = signal<FicheEnBase[]>(this.lireCopie());
  private chargement: Promise<void> = Promise.resolve();

  /** Toutes les fiches, la dernière en premier. Celles de Paul remplacent celles de l'appli. */
  readonly toutes = computed<readonly Fiche[]>(() => {
    const base = this.enBase();
    const numeros = new Set(base.map((f) => f.fiche.numero));
    const positions = new Set(base.filter((f) => !f.retiree).map((f) => f.fiche.position));
    return [
      ...FICHES.filter((f) => !numeros.has(f.numero) && !positions.has(f.position)),
      ...base.filter((f) => !f.retiree).map((f) => f.fiche),
    ].sort((a, b) => Number(b.numero) - Number(a.numero));
  });
  /** Cachées aux joueurs, montrées dans l'atelier. */
  readonly retirees = computed(() =>
    this.enBase()
      .filter((f) => f.retiree)
      .map((f) => f.fiche),
  );
  /** Ordre choisi dans la liste, gardé quand on revient d'une fiche. */
  readonly ordre = signal<OrdreFiches>('coup');
  private readonly parPosition = computed(() => new Map(this.toutes().map((f) => [f.position, f])));

  /** Relit les fiches publiées. Sans réseau, on garde celles qu'on a. */
  recharger(): Promise<void> {
    this.chargement = lireFichesEnBase().then(
      (fiches) => {
        this.enBase.set(fiches);
        try {
          localStorage.setItem(CLE_COPIE, JSON.stringify(fiches));
        } catch {
          // Pas de place : elles seront relues à la prochaine ouverture.
        }
      },
      () => undefined,
    );
    return this.chargement;
  }

  /** Quand la lecture en cours est finie, réussie ou non. */
  chargees(): Promise<void> {
    return this.chargement;
  }

  aUneVersionAvant(numero: string): boolean {
    return this.enBase().some((f) => f.fiche.numero === numero && f.precedente);
  }

  pourPosition(fen: string): Fiche | null {
    return this.parPosition().get(clePosition(fen)) ?? null;
  }

  parNumero(numero: string): Fiche | null {
    return this.toutes().find((f) => f.numero === numero) ?? null;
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

  private lireCopie(): FicheEnBase[] {
    try {
      const copie = JSON.parse(localStorage.getItem(CLE_COPIE) ?? '[]');
      return Array.isArray(copie) ? copie : [];
    } catch {
      return [];
    }
  }
}
