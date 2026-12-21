import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

/** Vérifie la clé d'accès (lien secret ou code du club) : un document `cles/{cle}` avec un champ `role`. */
export async function verifierCle(cle: unknown, roles: ReadonlySet<string>): Promise<void> {
  if (typeof cle !== 'string' || cle.length < 8 || cle.length > 200 || cle.includes('/')) {
    throw new HttpsError('permission-denied', 'Accès refusé.');
  }
  const doc = await getFirestore().collection('cles').doc(cle).get();
  const role = doc.exists ? doc.get('role') : null;
  if (typeof role !== 'string' || !roles.has(role)) {
    throw new HttpsError('permission-denied', 'Accès refusé.');
  }
}

/** Compte un appel du jour pour ce service (`usage/{service}-{jour}`) ; refuse au-delà du plafond. */
export async function compterAppel(service: string, plafond: number): Promise<void> {
  const jour = new Date().toISOString().slice(0, 10);
  const ref = getFirestore().collection('usage').doc(`${service}-${jour}`);
  await getFirestore().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const appels = (doc.exists ? (doc.get('appels') as number) : 0) ?? 0;
    if (appels >= plafond) {
      throw new HttpsError('resource-exhausted', 'Plafond du jour atteint, réessaie demain.');
    }
    tx.set(
      ref,
      { appels: FieldValue.increment(1), maj: FieldValue.serverTimestamp() },
      { merge: true },
    );
  });
}
