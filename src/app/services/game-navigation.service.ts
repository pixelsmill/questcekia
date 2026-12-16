import { Injectable, computed, inject, signal } from '@angular/core';
import { Coup, FEN_DEPART, Orientation } from '../models/echecs.model';
import { ChessService } from './chess.service';

/** Partie d'un joueur en cours de lecture. */
export interface PartieOuverte {
  adversaire: string;
  orientation: Orientation;
}

/**
 * Historique d'une ligne de coups et navigation coup par coup.
 * Porté de chess-outpost (services/game-navigation.service.ts), tout en signals.
 *
 * L'index vaut -1 sur la position de départ, 0 après le premier coup, etc.
 * Jouer un coup au milieu de la ligne remplace la suite : on explore une autre branche.
 */
@Injectable({ providedIn: 'root' })
export class GameNavigationService {
  private readonly chessService = inject(ChessService);

  private readonly fenDepart = signal(FEN_DEPART);
  private readonly _coups = signal<Coup[]>([]);
  private readonly _index = signal(-1);

  private readonly _partie = signal<PartieOuverte | null>(null);

  /** Partie du joueur affichée, ou null quand on explore librement. */
  readonly partie = this._partie.asReadonly();
  readonly coups = this._coups.asReadonly();
  readonly index = this._index.asReadonly();

  readonly position = computed(() => {
    const i = this._index();
    return i < 0 ? this.fenDepart() : this._coups()[i].fen;
  });
  readonly dernierCoup = computed(() => {
    const i = this._index();
    return i < 0 ? null : this._coups()[i];
  });
  readonly peutReculer = computed(() => this._index() >= 0);
  readonly peutAvancer = computed(() => this._index() < this._coups().length - 1);
  /** Numéro du premier coup de la position de départ (1 en partie normale). */
  readonly premierNumero = computed(() => Number(this.fenDepart().split(' ')[5] ?? 1) || 1);
  readonly blancsCommencent = computed(() => this.fenDepart().split(' ')[1] !== 'b');

  reinitialiser(fen: string = FEN_DEPART): void {
    this.fenDepart.set(fen);
    this._coups.set([]);
    this._index.set(-1);
    this._partie.set(null);
  }

  ouvrirPartie(coups: Coup[], index: number, partie: PartieOuverte): void {
    this.fenDepart.set(FEN_DEPART);
    this._coups.set(coups);
    this._partie.set(partie);
    this.allerAuCoup(index);
  }

  jouer(coup: Coup): void {
    const i = this._index();
    const suivant = this._coups()[i + 1];
    if (suivant && suivant.from === coup.from && suivant.to === coup.to) {
      this._index.set(i + 1);
      return;
    }
    this._coups.update((coups) => [...coups.slice(0, i + 1), coup]);
    this._index.set(i + 1);
  }

  async chargerPgn(pgn: string): Promise<boolean> {
    const partie = await this.chessService.chargerPgn(pgn);
    if (!partie) return false;
    this.fenDepart.set(partie.fenDepart);
    this._partie.set(null);
    this._coups.set(partie.coups);
    this._index.set(partie.coups.length - 1);
    return true;
  }

  allerAuDebut(): void {
    this._index.set(-1);
  }

  precedent(): void {
    if (this.peutReculer()) this._index.update((i) => i - 1);
  }

  suivant(): void {
    if (this.peutAvancer()) this._index.update((i) => i + 1);
  }

  allerALaFin(): void {
    this._index.set(this._coups().length - 1);
  }

  allerAuCoup(index: number): void {
    const max = this._coups().length - 1;
    this._index.set(Math.max(-1, Math.min(index, max)));
  }
}
