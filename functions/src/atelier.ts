/** L'atelier de Paul : ce qu'il a à relire, à raconter, et la publication de ses fiches. */
import { FieldValue, Transaction, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { Chess } from 'chess.js';
import { verifierCle } from './acces.js';
import { ROLES_PAUL } from './voix.js';
import { lireFiche, positionsFrequentes } from './tri.js';

/** Les fiches 01 à 10 sont dans l'appli ; en base, elles ne servent qu'à les remplacer. */
const DERNIERE_FICHE_APPLI = 10;

function coupsDe(pgn: string): string[] {
  try {
    const partie = new Chess();
    partie.loadPgn(pgn);
    return partie.history();
  } catch {
    return [];
  }
}

async function lire() {
  const base = getFirestore();
  const recents = (nom: string, n: number) =>
    base.collection(nom).orderBy('creeLe', 'desc').limit(n).get();
  const [voix, brouillons, parties, toutes] = await Promise.all([
    recents('voix', 20),
    recents('brouillons', 50),
    recents('parties', 20),
    base.collection('parties').select('pgn').limit(300).get(),
  ]);
  const commentees = new Set(voix.docs.map((v) => v.get('partie')));
  return {
    voix: voix.docs.map((v) => ({
      id: v.id,
      duree: v.get('duree'),
      etat: v.get('etat'),
      erreur: v.get('erreur') ?? '',
      fiches: v.get('fiches') ?? 0,
      aCote: v.get('aCote') ?? [],
    })),
    brouillons: brouillons.docs.map((b) => {
      const { creeLe: _, ...reste } = b.data();
      return { id: b.id, ...reste };
    }),
    parties: parties.docs.map((p) => ({
      id: p.get('lichess') ?? p.id,
      blancs: p.get('blancs') ?? '?',
      noirs: p.get('noirs') ?? '?',
      resultat: p.get('resultat') === '1/2-1/2' ? '½' : (p.get('resultat') ?? '½'),
      date: p.get('date') ?? '',
      camp: p.get('camp') === 'b' ? 'b' : 'w',
      pgn: p.get('pgn') ?? '',
      commentee: commentees.has(p.get('lichess')),
    })),
    positions: positionsFrequentes(toutes.docs.map((p) => coupsDe(p.get('pgn') ?? ''))),
  };
}

async function numeroSuivant(tx: Transaction): Promise<string> {
  const toutes = await tx.get(getFirestore().collection('fiches').select());
  const max = Math.max(DERNIERE_FICHE_APPLI, ...toutes.docs.map((f) => Number(f.id) || 0));
  return String(max + 1).padStart(2, '0');
}

async function publier(d: Record<string, unknown>) {
  const fiche = lireFiche(d.fiche);
  if (!fiche) throw new HttpsError('failed-precondition', 'Il manque un texte à cette fiche.');
  const base = getFirestore();
  return base.runTransaction(async (tx) => {
    const memes = await tx.get(
      base.collection('fiches').where('position', '==', fiche.position).limit(1),
    );
    // Une seule fiche par position : la nouvelle remplace l'ancienne.
    const numero = memes.docs[0]?.id ?? (fiche.numero || (await numeroSuivant(tx)));
    const ref = base.collection('fiches').doc(numero);
    const avant = await tx.get(ref);
    if (avant.exists && avant.get('position') !== fiche.position) {
      throw new HttpsError('failed-precondition', "La position d'une fiche ne se change pas.");
    }
    const json = JSON.stringify({ ...fiche, numero });
    if (avant.exists) {
      tx.create(ref.collection('versions').doc(), {
        json: avant.get('json'),
        rangeeLe: FieldValue.serverTimestamp(),
      });
    }
    tx.set(ref, {
      position: fiche.position,
      json,
      precedente: avant.exists ? avant.get('json') : null,
      retiree: false,
      publieeLe: FieldValue.serverTimestamp(),
    });
    if (typeof d.brouillon === 'string' && /^[0-9TZ_-]{15,40}$/.test(d.brouillon)) {
      tx.delete(base.collection('brouillons').doc(d.brouillon));
    }
    return { numero };
  });
}

/** Cache la fiche aux joueurs, ou la remet. Rien n'est effacé. */
async function retirer(d: Record<string, unknown>) {
  const fiche = lireFiche(d.fiche);
  if (!fiche?.numero) throw new HttpsError('invalid-argument', 'Fiche inconnue.');
  const ref = getFirestore().collection('fiches').doc(fiche.numero);
  await getFirestore().runTransaction(async (tx) => {
    const retiree = d.retiree !== false;
    if ((await tx.get(ref)).exists) tx.update(ref, { retiree });
    else {
      tx.set(ref, {
        position: fiche.position,
        json: JSON.stringify(fiche),
        precedente: null,
        retiree,
        publieeLe: FieldValue.serverTimestamp(),
      });
    }
  });
  return {};
}

/** Échange la version publiée et celle d'avant : on peut donc y revenir aussi. */
async function revenir(d: Record<string, unknown>) {
  if (typeof d.numero !== 'string' || !/^\d{2,4}$/.test(d.numero)) {
    throw new HttpsError('invalid-argument', 'Fiche inconnue.');
  }
  const ref = getFirestore().collection('fiches').doc(d.numero);
  await getFirestore().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const { json, precedente } = doc.data() ?? {};
    if (!precedente)
      throw new HttpsError('failed-precondition', "Il n'y a pas de version d'avant.");
    tx.update(ref, { json: precedente, precedente: json });
  });
  return {};
}

async function jeter(d: Record<string, unknown>) {
  if (typeof d.id !== 'string' || !/^[0-9TZ_-]{15,40}$/.test(d.id)) {
    throw new HttpsError('invalid-argument', 'Brouillon inconnu.');
  }
  await getFirestore().collection('brouillons').doc(d.id).delete();
  return {};
}

/** Efface la voix et son texte. Les fiches déjà publiées restent. */
async function effacer(d: Record<string, unknown>) {
  if (typeof d.id !== 'string' || !/^[0-9TZ-]{15,30}$/.test(d.id)) {
    throw new HttpsError('invalid-argument', 'Enregistrement inconnu.');
  }
  await getStorage().bucket().file(`voix/${d.id}`).delete({ ignoreNotFound: true });
  await getFirestore().collection('voix').doc(d.id).delete();
  return {};
}

const ACTIONS: Record<string, (d: Record<string, unknown>) => Promise<unknown>> = {
  lire,
  publier,
  retirer,
  revenir,
  jeter,
  effacer,
};

export const atelier = onCall(
  { region: 'europe-west1', timeoutSeconds: 60, memory: '512MiB', maxInstances: 2 },
  async (request) => {
    const d = (request.data ?? {}) as Record<string, unknown>;
    await verifierCle(d.cle, ROLES_PAUL);
    const action = typeof d.action === 'string' && Object.hasOwn(ACTIONS, d.action);
    if (!action) throw new HttpsError('invalid-argument', 'Action inconnue.');
    return ACTIONS[d.action as string](d);
  },
);
