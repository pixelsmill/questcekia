import { Injectable, inject, signal } from '@angular/core';
import { Couleur } from '../models/echecs.model';
import { Partie, PartieRecue } from '../models/partie.model';
import { GameNavigationService } from './game-navigation.service';
import { FichesService } from './fiches.service';

const CLE_PARTIES = 'kia.parties';
const CLE_PSEUDO = 'kia.pseudo';

/**
 * Parties partagées par le joueur.
 * Elles restent sur son appareil tant que l'accès par lien secret n'existe pas.
 */
@Injectable({ providedIn: 'root' })
export class PartiesService {
  private readonly nav = inject(GameNavigationService);
  private readonly fiches = inject(FichesService);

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
    const partie: Partie = { ...recue, camp };
    this.ecrire(CLE_PSEUDO, camp === 'w' ? recue.blancs : recue.noirs);
    this.garder([partie, ...this._parties().filter((p) => p.id !== partie.id)]);
    return partie;
  }

  retirer(id: string): void {
    this.garder(this._parties().filter((p) => p.id !== id));
  }

  /** Pose la partie sur l'échiquier de l'Explorer, arrêtée là où il y a quelque chose à lire. */
  ouvrir(partie: Partie): void {
    const { index } = this.fiches.rencontre(partie.coups);
    this.nav.ouvrirPartie(partie.coups, index, {
      adversaire: partie.camp === 'w' ? partie.noirs : partie.blancs,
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
