import { Injectable, inject } from '@angular/core';
import { EnBase, Partie } from '../models/partie.model';
import { AccesService } from './acces.service';
import { AccesRefuse, appelerFonction } from './fonctions';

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

  private appeler<T>(nom: string, donnees: unknown): Promise<T> {
    return appelerFonction<T>(nom, donnees, {
      sinon: "L'arbre des possibilités ne répond pas. Réessaie dans un instant.",
    });
  }
}
