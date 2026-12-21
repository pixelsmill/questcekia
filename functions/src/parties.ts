/**
 * Parties partagées par les joueurs du club.
 *
 * Le navigateur n'envoie que l'identifiant Lichess : la partie est relue ici, chez Lichess,
 * pour que personne ne puisse enregistrer une partie inventée.
 * `parties/{id}` garde les noms et le PGN (fermé) ; `passages/` garde une ligne anonyme par
 * position traversée (public). L'identifiant commun est tiré au hasard, jamais celui de Lichess.
 */
import { randomBytes } from 'node:crypto';
import { Chess } from 'chess.js';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { compterAppel, verifierCle } from './acces.js';
import { hashPosition } from './position.js';

const ROLES = new Set(['club', 'paul', 'admin']);
const PLAFOND_JOUR = 100;
const DEMI_COUPS_MAX = 600;
const RESULTATS = new Set(['1-0', '0-1', '1/2-1/2']);
const OPTIONS = { region: 'europe-west1', timeoutSeconds: 30, maxInstances: 2 };

async function lireLichess(id: string): Promise<string> {
  let reponse: Response;
  try {
    reponse = await fetch(
      `https://lichess.org/game/export/${id}?clocks=false&evals=false&literate=false`,
      { headers: { Accept: 'application/x-chess-pgn' }, signal: AbortSignal.timeout(15_000) },
    );
  } catch {
    throw new HttpsError('unavailable', 'Lichess ne répond pas. Réessaie dans un instant.');
  }
  if (reponse.status === 404) {
    throw new HttpsError('not-found', 'Lichess ne trouve pas cette partie.');
  }
  if (!reponse.ok) {
    throw new HttpsError('unavailable', 'Lichess est occupé. Réessaie dans une minute.');
  }
  return (await reponse.text()).trim();
}

function rejouer(pgn: string) {
  const partie = new Chess();
  try {
    partie.loadPgn(pgn);
  } catch {
    throw new HttpsError('failed-precondition', 'Cette partie est illisible.');
  }
  const entetes = partie.getHeaders();
  const coups = partie.history({ verbose: true });
  if ((entetes['Variant'] ?? 'Standard') !== 'Standard' || entetes['FEN']) {
    throw new HttpsError('failed-precondition', 'Seules les parties classiques sont acceptées.');
  }
  if (!RESULTATS.has(entetes['Result'] ?? '')) {
    throw new HttpsError('failed-precondition', "Cette partie n'est pas finie.");
  }
  if (!coups.length || coups.length > DEMI_COUPS_MAX) {
    throw new HttpsError('failed-precondition', 'Cette partie est vide ou trop longue.');
  }
  return { entetes, coups, finale: partie.fen() };
}

export const enregistrerPartie = onCall(OPTIONS, async (request) => {
  const { cle, lichess, camp } = (request.data ?? {}) as Record<string, unknown>;
  await verifierCle(cle, ROLES);
  if (typeof lichess !== 'string' || !/^[A-Za-z0-9]{8}$/.test(lichess)) {
    throw new HttpsError('invalid-argument', "Ce n'est pas une partie Lichess.");
  }
  if (camp !== 'w' && camp !== 'b') {
    throw new HttpsError('invalid-argument', 'Il manque ton camp.');
  }

  const base = getFirestore();
  const memePartie = base.collection('parties').where('lichess', '==', lichess).limit(1);
  // Déjà partagée (par l'adversaire, par exemple) : elle ne compte qu'une fois.
  const connue = await memePartie.get();
  if (!connue.empty) return { partie: connue.docs[0].id, jeton: null };

  await compterAppel('parties', PLAFOND_JOUR);
  const pgn = await lireLichess(lichess);
  const { entetes, coups, finale } = rejouer(pgn);
  const id = randomBytes(10).toString('hex');
  // Donné une seule fois, à celui qui partage : il permet de retirer la partie.
  const jeton = randomBytes(16).toString('hex');

  return base.runTransaction(async (tx) => {
    const entreTemps = await tx.get(memePartie);
    if (!entreTemps.empty) return { partie: entreTemps.docs[0].id, jeton: null };

    tx.create(base.collection('parties').doc(id), {
      origine: 'club',
      lichess,
      camp,
      blancs: entetes['White'] ?? '?',
      noirs: entetes['Black'] ?? '?',
      resultat: entetes['Result'],
      date: (entetes['UTCDate'] ?? entetes['Date'] ?? '').replaceAll('.', '-'),
      pgn,
      demiCoups: coups.length,
      jeton,
      creeLe: FieldValue.serverTimestamp(),
    });
    for (let i = 0; i <= coups.length; i++) {
      tx.create(base.collection('passages').doc(`${id}_${i}`), {
        origine: 'club',
        position: hashPosition(i < coups.length ? coups[i].before : finale),
        partie: id,
        demiCoup: i,
        coup: coups[i]?.san ?? null,
      });
    }
    return { partie: id, jeton };
  });
});

/** Le joueur retire sa partie : elle et ses coups disparaissent de la base. */
export const retirerPartie = onCall(OPTIONS, async (request) => {
  const { partie, jeton } = (request.data ?? {}) as Record<string, unknown>;
  if (
    typeof partie !== 'string' ||
    !/^[0-9a-f]{20}$/.test(partie) ||
    typeof jeton !== 'string' ||
    !/^[0-9a-f]{32}$/.test(jeton)
  ) {
    throw new HttpsError('invalid-argument', 'Partie inconnue.');
  }
  const base = getFirestore();
  const ref = base.collection('parties').doc(partie);
  await base.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) return;
    if (doc.get('jeton') !== jeton) {
      throw new HttpsError('permission-denied', 'Accès refusé.');
    }
    const demiCoups = doc.get('demiCoups') as number;
    for (let i = 0; i <= demiCoups; i++) {
      tx.delete(base.collection('passages').doc(`${partie}_${i}`));
    }
    tx.delete(ref);
  });
  return { retiree: true };
});
