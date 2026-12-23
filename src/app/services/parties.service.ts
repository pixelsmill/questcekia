import { Injectable, inject, signal } from '@angular/core';
import { Couleur } from '../models/echecs.model';
import { EnBase, Partie, PartieRecue } from '../models/partie.model';
import { GameNavigationService } from './game-navigation.service';
import { dateCourte, issue } from './partie-texte';
import { clePosition } from './position';

const CLE_PARTIES = 'kia.parties';
const CLE_PSEUDO = 'kia.pseudo';

/**
 * Parties partagées par le joueur.
 * La liste reste sur son appareil ; `PartageService` les ajoute à l'arbre du club.
 */
@Injectable({ providedIn: 'root' })
export class PartiesService {
  private readonly nav = inject(GameNavigationService);

  private readonly _parties = signal<Partie[]>(this.lire());
  /** Les plus récemment partagées d'abord. */
  readonly parties = this._parties.asReadonly();

  /** Camp du joueur s'il a déjà dit qui il est sur Lichess, sinon null. */
  campConnu(partie: PartieRecue): Couleur | null {
    const pseudo = localStorage.getItem(CLE_PSEUDO)?.toLowerCase();
    if (!pseudo) return null;
    if (partie.blancs.toLowerCase() === pseudo) return 'w';
    if (partie.noirs.toLowerCase() === pseudo) return 'b';
    return null;
  }

  ajouter(recue: PartieRecue, camp: Couleur): Partie {
    const enBase = this._parties().find((p) => p.id === recue.id)?.enBase;
    const partie: Partie = { ...recue, camp, enBase };
    this.ecrire(CLE_PSEUDO, camp === 'w' ? recue.blancs : recue.noirs);
    this.garder([partie, ...this._parties().filter((p) => p.id !== partie.id)]);
    return partie;
  }

  /** Retient que la partie compte dans l'arbre du club. */
  noterEnBase(id: string, enBase: EnBase): void {
    this.garder(this._parties().map((p) => (p.id === id ? { ...p, enBase } : p)));
  }

  retirer(id: string): void {
    this.garder(this._parties().filter((p) => p.id !== id));
  }

  /** Parties du joueur passées par cette position, et le coup où elles y arrivent. */
  passeesPar(fen: string): { partie: Partie; index: number }[] {
    const cle = clePosition(fen);
    return this._parties()
      .map((partie) => ({
        partie,
        index: partie.coups.findIndex((c) => clePosition(c.fen) === cle),
      }))
      .filter((p) => p.index >= 0);
  }

  /** Pose la partie sur l'échiquier : au début, ou sur le coup demandé. */
  ouvrir(partie: Partie, index = -1): void {
    this.nav.ouvrirPartie(partie.coups, index, {
      id: partie.id,
      resultat: partie.resultat,
      adversaire: partie.camp === 'w' ? partie.noirs : partie.blancs,
      date: dateCourte(partie.date),
      infos: `${dateCourte(partie.date)} · ${issue(partie)}`,
      orientation: partie.camp === 'w' ? 'white' : 'black',
    });
  }

  private garder(parties: Partie[]): void {
    this._parties.set(parties);
    this.ecrire(CLE_PARTIES, JSON.stringify(parties));
  }

  private lire(): Partie[] {
    try {
      const parties = JSON.parse(localStorage.getItem(CLE_PARTIES) ?? '[]');
      return Array.isArray(parties) ? parties : [];
    } catch {
      return [];
    }
  }

  /** Stockage plein ou refusé (navigation privée) : la partie reste visible jusqu'à la fermeture. */
  private ecrire(cle: string, valeur: string): void {
    try {
      localStorage.setItem(cle, valeur);
    } catch {
      // Rien à faire de plus.
    }
  }
}
