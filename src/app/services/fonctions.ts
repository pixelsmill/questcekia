import { fonctionsFirebase } from '../firebase';
import { ErreurPartage } from './lichess.service';

/** Le lien d'invitation manque ou ne marche plus. */
export class AccesRefuse extends ErreurPartage {}

/** Ces erreurs portent un message écrit par la fonction pour celui qui le lit. */
const LISIBLES = ['not-found', 'failed-precondition', 'resource-exhausted', 'unavailable'];

/** Appelle une Cloud Function. Le SDK Firebase n'est chargé qu'au premier appel. */
export async function appelerFonction<T>(
  nom: string,
  donnees: unknown,
  { timeout = 70_000, sinon = 'Le serveur ne répond pas. Réessaie dans un instant.' } = {},
): Promise<T> {
  try {
    const [{ httpsCallable }, fonctions] = await Promise.all([
      import('firebase/functions'),
      fonctionsFirebase(),
    ]);
    return (await httpsCallable<unknown, T>(fonctions, nom, { timeout })(donnees)).data;
  } catch (e) {
    const { code, message } = e as { code?: string; message?: string };
    if (code === 'functions/permission-denied') {
      throw new AccesRefuse("Ton lien d'invitation ne marche plus. Demandes-en un nouveau.");
    }
    const lisible = message && LISIBLES.includes(code?.replace('functions/', '') ?? '');
    // Sans réponse de la fonction, Firebase met son propre code en guise de message.
    throw new ErreurPartage(lisible && message.includes(' ') ? message : sinon);
  }
}
