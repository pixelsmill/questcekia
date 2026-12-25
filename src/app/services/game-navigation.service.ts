import { Injectable, computed, inject, signal } from '@angular/core';
import { Chess } from 'chess.js';
import { Coup, FEN_DEPART, Orientation } from '../models/echecs.model';
import { ChessService } from './chess.service';
import { LieuService } from './lieu.service';
import { listeCoups } from './notation';

/** Partie d'un joueur en cours de lecture. */
export interface PartieOuverte {
  id: string;
  resultat: string;
  adversaire: string;
  /** « 20 déc. ». */
  date: string;
  orientation: Orientation;
}

/**
 * Historique d'une ligne de coups et navigation coup par coup.
 * Porté de chess-outpost (services/game-navigation.service.ts), tout en signals.
 *
 * L'index vaut -1 sur la position de départ, 0 après le premier coup, etc.
 * Jouer un coup au milieu de la ligne remplace la suite : on explore une autre branche.
 *
 * Dans une partie ouverte, jouer autre chose que la partie ouvre un détour. La partie reste intacte :
 * revenir jusqu'au coup de départ la retrouve, et l'essai est oublié.
 */
@Injectable({ providedIn: 'root' })
export class GameNavigationService {
  private readonly chessService = inject(ChessService);

  private readonly fenDepart = signal(FEN_DEPART);
  private readonly _coups = signal<Coup[]>([]);
  private readonly _index = signal(-1);

  private readonly _partie = signal<PartieOuverte | null>(null);
  private readonly coupsPartie = signal<Coup[]>([]);
  private readonly lieu = inject(LieuService);

  /** Coup de la partie d'où part l'essai en cours, ou null. */
  readonly detour = this.lieu.detour.asReadonly();
  /** Coup suivant de la partie, quand on la suit. */
  readonly suitePartie = computed(() =>
    this._partie() && this.detour() === null ? (this._coups()[this._index() + 1] ?? null) : null,
  );
  /** Partie du joueur ouverte, ou null quand on explore librement. */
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
    this.fermerPartie();
  }

  ouvrirPartie(coups: Coup[], index: number, partie: PartieOuverte): void {
    this.fenDepart.set(FEN_DEPART);
    this._coups.set(coups);
    this.coupsPartie.set(coups);
    this.lieu.detour.set(null);
    this._partie.set(partie);
    this.allerAuCoup(index);
  }

  jouer(coup: Coup): void {
    const i = this._index();
    const suivant = this._coups()[i + 1];
    if (
      suivant?.from === coup.from &&
      suivant.to === coup.to &&
      suivant.promotion === coup.promotion
    ) {
      this._index.set(i + 1);
      return;
    }
    if (this._partie() && this.detour() === null) this.lieu.detour.set(i);
    this._coups.update((coups) => [...coups.slice(0, i + 1), coup]);
    this._index.set(i + 1);
  }

  /** Position après une suite de coups (« Nf3 d5 ») jouée depuis le départ. */
  positionApres(coups: string): string {
    const partie = new Chess();
    for (const san of listeCoups(coups)) partie.move(san);
    return partie.fen();
  }

  async chargerPgn(pgn: string): Promise<boolean> {
    const partie = await this.chessService.chargerPgn(pgn);
    if (!partie) return false;
    this.fenDepart.set(partie.fenDepart);
    this.fermerPartie();
    this._coups.set(partie.coups);
    this._index.set(partie.coups.length - 1);
    return true;
  }

  /** Retour à la partie, là où on l'avait quittée. */
  revenirPartie(): void {
    const depart = this.detour();
    if (depart !== null) this.poser(depart);
  }

  allerAuDebut(): void {
    this.poser(-1);
  }

  precedent(): void {
    if (this.peutReculer()) this.poser(this._index() - 1);
  }

  suivant(): void {
    if (this.peutAvancer()) this._index.update((i) => i + 1);
  }

  allerALaFin(): void {
    this._index.set(this._coups().length - 1);
  }

  allerAuCoup(index: number): void {
    const max = this._coups().length - 1;
    this.poser(Math.max(-1, Math.min(index, max)));
  }

  /** Revenu au coup de départ du détour, ou avant : on est de nouveau dans la partie. */
  private poser(index: number): void {
    const depart = this.detour();
    if (depart !== null && index <= depart) {
      this._coups.set(this.coupsPartie());
      this.lieu.detour.set(null);
    }
    this._index.set(index);
  }

  private fermerPartie(): void {
    this._partie.set(null);
    this.coupsPartie.set([]);
    this.lieu.detour.set(null);
  }
}
