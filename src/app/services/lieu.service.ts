import { Injectable, signal } from '@angular/core';

/**
 * Où se trouve le joueur quand une partie est ouverte.
 * À part de la navigation, pour que la barre du bas le sache sans charger les règles du jeu.
 */
@Injectable({ providedIn: 'root' })
export class LieuService {
  /** Dernier coup de la partie avant l'essai (-1 : le départ), ou null si on suit la partie. */
  readonly detour = signal<number | null>(null);
}
