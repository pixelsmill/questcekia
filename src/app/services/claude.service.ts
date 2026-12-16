import { Injectable, signal } from '@angular/core';
import type { Functions } from 'firebase/functions';
import { REGION_FONCTIONS, firebaseConfig, firebaseConfigure } from '../firebase.config';

export interface DemandeFiche {
  /** Clé d'accès (lien secret) avec le rôle « paul » ou « admin ». */
  cle: string;
  transcription: string;
  /** Position concernée (FEN), si on la connaît. */
  position?: string;
}

export interface FicheProposee {
  fiche: string;
  tronquee: boolean;
}

/**
 * Appelle Claude par la Cloud Function `resumerFiche`.
 * Le SDK Firebase n'est chargé qu'au premier appel, pour garder l'accueil léger.
 * Aucune clé Anthropic côté navigateur : seule la fonction la connaît.
 */
@Injectable({ providedIn: 'root' })
export class ClaudeService {
  private functions?: Promise<Functions>;

  /** Texte reçu jusqu'ici pendant la rédaction en flux. */
  readonly brouillon = signal('');
  readonly enCours = signal(false);

  async resumerFiche(demande: DemandeFiche): Promise<FicheProposee> {
    if (!firebaseConfigure()) {
      throw new Error('Projet Firebase pas encore configuré (src/app/firebase.config.ts).');
    }
    const { httpsCallable } = await import('firebase/functions');
    const appel = httpsCallable<DemandeFiche, FicheProposee, string>(
      await this.chargerFunctions(),
      'resumerFiche',
    );

    this.brouillon.set('');
    this.enCours.set(true);
    try {
      const { stream, data } = await appel.stream(demande);
      // En cas d'échec, `stream` lève déjà l'erreur : évite un second rejet non géré sur `data`.
      data.catch(() => undefined);
      for await (const morceau of stream) {
        this.brouillon.update((texte) => texte + morceau);
      }
      return await data;
    } finally {
      this.enCours.set(false);
    }
  }

  private chargerFunctions(): Promise<Functions> {
    this.functions ??= Promise.all([import('firebase/app'), import('firebase/functions')]).then(
      ([{ initializeApp }, { getFunctions }]) =>
        getFunctions(initializeApp(firebaseConfig), REGION_FONCTIONS),
    );
    return this.functions;
  }
}
