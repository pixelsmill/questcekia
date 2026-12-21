import { Injectable, signal } from '@angular/core';
import { fonctionsFirebase } from '../firebase';
import { EnBase, Partie } from '../models/partie.model';
import { ErreurPartage } from './lichess.service';

const CLE_CODE = 'kia.code';

/** Le code du club manque ou n'est pas le bon. */
export class CodeRefuse extends ErreurPartage {}

/**
 * Ajoute une partie à l'arbre du club, ou l'en retire.
 * Seul l'identifiant Lichess part : la Cloud Function relit elle-même la partie.
 */
@Injectable({ providedIn: 'root' })
export class PartageService {
  private readonly _code = signal(this.lireCode());
  readonly aUnCode = () => !!this._code();

  /** Avec un nouveau code, il n'est retenu que si le serveur l'accepte. */
  async enregistrer(partie: Partie, nouveauCode?: string): Promise<EnBase> {
    const cle = nouveauCode?.trim().toLowerCase() || this._code();
    if (!cle) throw new CodeRefuse('Il manque le code du club.');
    try {
      const enBase = await this.appeler<EnBase>('enregistrerPartie', {
        cle,
        lichess: partie.id,
        camp: partie.camp,
      });
      this.retenir(cle);
      return enBase;
    } catch (e) {
      if (e instanceof CodeRefuse) this.retenir('');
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
        throw new CodeRefuse("Ce n'est pas le code du club.");
      }
      // Ces erreurs portent un message écrit pour le joueur par la fonction.
      const lisible = ['not-found', 'failed-precondition', 'resource-exhausted', 'unavailable'];
      throw new ErreurPartage(
        message && lisible.includes(code?.replace('functions/', '') ?? '')
          ? message
          : "L'arbre du club ne répond pas. Réessaie dans un instant.",
      );
    }
  }

  private lireCode(): string {
    try {
      return localStorage.getItem(CLE_CODE) ?? '';
    } catch {
      return '';
    }
  }

  private retenir(code: string): void {
    this._code.set(code);
    try {
      localStorage.setItem(CLE_CODE, code);
    } catch {
      // Navigation privée : le code sera redemandé.
    }
  }
}
