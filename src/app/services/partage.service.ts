import { Injectable, inject } from '@angular/core';
import { fonctionsFirebase } from '../firebase';
import { EnBase, Partie } from '../models/partie.model';
import { AccesService } from './acces.service';
import { ErreurPartage } from './lichess.service';

/** Le lien d'invitation manque ou ne marche plus. */
export class AccesRefuse extends ErreurPartage {}

/**
 * Ajoute une partie à l'arbre des possibilités, ou l'en retire.
 * Seul l'identifiant Lichess part : la Cloud Function relit elle-même la partie.
 */
@Injectable({ providedIn: 'root' })
export class PartageService {
  private readonly acces = inject(AccesService);
  /** Sans le lien d'invitation, les parties restent sur l'appareil. */
  readonly peutAjouter = () => !!this.acces.code();

  async enregistrer(partie: Partie): Promise<EnBase> {
    try {
      return await this.appeler<EnBase>('enregistrerPartie', {
        cle: this.acces.code(),
        lichess: partie.id,
        camp: partie.camp,
      });
    } catch (e) {
      if (e instanceof AccesRefuse) this.acces.oublier();
      throw e;
    }
  }

  async retirer({ partie, jeton }: EnBase): Promise<void> {
    // Partagée d'abord par quelqu'un d'autre : elle n'est pas à nous.
    if (jeton) await this.appeler('retirerPartie', { partie, jeton });
  }

  private async appeler<T>(nom: string, donnees: unknown): Promise<T> {
    try {
      const [{ httpsCallable }, fonctions] = await Promise.all([
        import('firebase/functions'),
        fonctionsFirebase(),
      ]);
      return (await httpsCallable<unknown, T>(fonctions, nom)(donnees)).data;
    } catch (e) {
      const { code, message } = e as { code?: string; message?: string };
      if (code === 'functions/permission-denied') {
        throw new AccesRefuse("Ton lien d'invitation ne marche plus. Demandes-en un nouveau.");
      }
      // Ces erreurs portent un message écrit pour le joueur par la fonction.
      const lisible = ['not-found', 'failed-precondition', 'resource-exhausted', 'unavailable'];
      throw new ErreurPartage(
        message && lisible.includes(code?.replace('functions/', '') ?? '')
          ? message
          : "L'arbre des possibilités ne répond pas. Réessaie dans un instant.",
      );
    }
  }
}
