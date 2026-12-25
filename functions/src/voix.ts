/**
 * La voix de Paul : on la range, on la convertit en texte, Claude en tire des brouillons de fiches.
 * La voix et le texte brut sont toujours gardés : on peut refaire le tri sans redéranger Paul.
 */
import { randomBytes } from 'node:crypto';
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { logger } from 'firebase-functions/v2';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { compterAppel, verifierCle } from './acces.js';
import { ANTHROPIC_API_KEY, demander } from './claude.js';
import { transcrireCourt, transcrireLong } from './transcription.js';
import {
  CONSIGNE_BLOC,
  CONSIGNE_TRI,
  Mot,
  Repere,
  SCHEMA_BLOC,
  SCHEMA_TRI,
  assembler,
  lireFiche,
  suitesImpossibles,
  verifier,
} from './tri.js';

export const ROLES_PAUL = new Set(['paul', 'admin']);
const REGION = 'europe-west1';
const OCTETS_MAX = 20_000_000;
const DUREE_MAX = 21 * 60_000;
const PLAFOND_VOIX = 30;
const PLAFOND_BLOCS = 60;
/** Au-delà, on considère qu'un tri s'est arrêté en route : on a le droit de le relancer. */
const TRI_BLOQUE = 12 * 60_000;
const BLOCS = new Set(['titre', 'reflexe', 'comprendre', 'fin']);

function lireVoix(donnees: Record<string, unknown>): { voix: Buffer; type: string } {
  const { audio, type } = donnees;
  const voix = typeof audio === 'string' ? Buffer.from(audio, 'base64') : Buffer.alloc(0);
  if (!voix.length || voix.length > OCTETS_MAX) {
    throw new HttpsError('invalid-argument', 'Cette voix est vide ou trop longue.');
  }
  if (type !== 'audio/webm' && type !== 'audio/mp4') {
    throw new HttpsError('invalid-argument', 'Format de voix inconnu.');
  }
  return { voix, type };
}

function lireJournal(v: unknown): Repere[] {
  if (!Array.isArray(v) || v.length > 3000) {
    throw new HttpsError('invalid-argument', "Le journal de l'échiquier est abîmé.");
  }
  return v.map((r) => ({
    t: Number(r?.t) || 0,
    coups: String(r?.coups ?? '').slice(0, 1500),
    essai: r?.essai === true,
    ...(r?.incident ? { incident: String(r.incident).slice(0, 100) } : {}),
  }));
}

async function ranger(chemin: string, voix: Buffer, type: string): Promise<string> {
  const fichier = getStorage().bucket().file(chemin);
  await fichier.save(voix, { contentType: type, resumable: false });
  return `gs://${fichier.bucket.name}/${chemin}`;
}

/** Reçoit un enregistrement. Le même, envoyé deux fois après une coupure, n'est rangé qu'une fois. */
export const envoyerVoix = onCall(
  { region: REGION, timeoutSeconds: 120, memory: '512MiB', maxInstances: 2 },
  async (request) => {
    const d = (request.data ?? {}) as Record<string, unknown>;
    await verifierCle(d.cle, ROLES_PAUL);
    if (typeof d.id !== 'string' || !/^[0-9TZ-]{15,30}$/.test(d.id)) {
      throw new HttpsError('invalid-argument', 'Enregistrement inconnu.');
    }
    const ref = getFirestore().collection('voix').doc(d.id);
    if ((await ref.get()).exists) return { id: d.id };
    const { voix, type } = lireVoix(d);
    const journal = lireJournal(d.journal);
    const duree = Math.min(Number(d.duree) || 0, DUREE_MAX);
    await compterAppel('voix', PLAFOND_VOIX);
    const uri = await ranger(`voix/${d.id}`, voix, type);
    await ref.set({
      uri,
      type,
      duree,
      partie: typeof d.partie === 'string' ? d.partie.slice(0, 20) : null,
      // Une seule chaîne : le journal d'une longue séance dépasse vite les index de Firestore.
      journal: JSON.stringify(journal),
      etat: 'recue',
      creeLe: FieldValue.serverTimestamp(),
    });
    return { id: d.id };
  },
);

/** Voix → texte → brouillons. Relancée après une erreur, elle reprend au texte s'il est déjà là. */
export const traiterVoix = onCall(
  {
    region: REGION,
    secrets: [ANTHROPIC_API_KEY],
    timeoutSeconds: 540,
    memory: '512MiB',
    maxInstances: 2,
  },
  async (request) => {
    const d = (request.data ?? {}) as Record<string, unknown>;
    await verifierCle(d.cle, ROLES_PAUL);
    if (typeof d.id !== 'string' || !/^[0-9TZ-]{15,30}$/.test(d.id)) {
      throw new HttpsError('invalid-argument', 'Enregistrement inconnu.');
    }
    const base = getFirestore();
    const ref = base.collection('voix').doc(d.id);
    const voix = await base.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw new HttpsError('not-found', 'Enregistrement inconnu.');
      const { etat, commenceLe } = doc.data()!;
      const bloque = Date.now() - ((commenceLe as Timestamp)?.toMillis() ?? 0) > TRI_BLOQUE;
      if (etat === 'prete' || (etat === 'enCours' && !bloque)) return null;
      tx.update(ref, { etat: 'enCours', erreur: '', commenceLe: FieldValue.serverTimestamp() });
      return doc.data()!;
    });
    if (!voix) return { lance: false };

    try {
      const journal = JSON.parse(voix.journal) as Repere[];
      let mots: Mot[];
      if (typeof voix.mots === 'string') {
        mots = JSON.parse(voix.mots);
      } else {
        mots = await transcrireLong(voix.uri, Date.now() + 6 * 60_000);
        await ref.update({ mots: JSON.stringify(mots) });
      }
      if (!mots.length) {
        await ref.update({ etat: 'prete', fiches: 0, aCote: [] });
        return { lance: true };
      }
      await compterAppel('claude', PLAFOND_VOIX);
      const tri = await demander<{ fiches: Parameters<typeof verifier>[0][]; aCote: string[] }>(
        CONSIGNE_TRI,
        assembler(mots, journal),
        SCHEMA_TRI,
      );
      const lot = base.batch();
      const fiches = tri.fiches.slice(0, 12);
      fiches.forEach((f, i) =>
        lot.set(base.collection('brouillons').doc(`${ref.id}_${i}`), {
          ...verifier(f, mots, journal),
          voix: ref.id,
          creeLe: FieldValue.serverTimestamp(),
        }),
      );
      lot.update(ref, { etat: 'prete', fiches: fiches.length, aCote: tri.aCote.slice(0, 20) });
      await lot.commit();
      return { lance: true };
    } catch (erreur) {
      logger.error('Tri de la voix', ref.id, erreur);
      const plafond = erreur instanceof HttpsError && erreur.code === 'resource-exhausted';
      await ref.update({
        etat: 'erreur',
        erreur: plafond ? erreur.message : "Le tri n'a pas marché. La voix est gardée.",
      });
      return { lance: true };
    }
  },
);

/** Paul redit un seul bloc. Rien n'est publié : l'appli lui montre l'ancien et le nouveau. */
export const redireBloc = onCall(
  {
    region: REGION,
    secrets: [ANTHROPIC_API_KEY],
    timeoutSeconds: 120,
    memory: '512MiB',
    maxInstances: 2,
  },
  async (request) => {
    const d = (request.data ?? {}) as Record<string, unknown>;
    await verifierCle(d.cle, ROLES_PAUL);
    const fiche = lireFiche(d.fiche);
    if (!fiche || typeof d.bloc !== 'string' || !BLOCS.has(d.bloc)) {
      throw new HttpsError('invalid-argument', 'Cette fiche est abîmée.');
    }
    const { voix, type } = lireVoix(d);
    await compterAppel('blocs', PLAFOND_BLOCS);
    const id = randomBytes(8).toString('hex');
    const uri = await ranger(`blocs/${id}`, voix, type);
    const ref = getFirestore().collection('blocs').doc(id);
    await ref.set({
      uri,
      fiche: fiche.numero,
      position: fiche.position,
      bloc: d.bloc,
      creeLe: FieldValue.serverTimestamp(),
    });
    let dit = '';
    let rendu: { texte: string; titre: string; suites: string[]; doute: string };
    try {
      dit = await transcrireCourt(voix);
      if (dit) await ref.update({ dit });
    } catch (erreur) {
      logger.error('Voix du bloc', id, erreur);
      throw new HttpsError('unavailable', "La voix n'a pas pu être convertie. Réessaie.");
    }
    if (!dit) throw new HttpsError('failed-precondition', "Je n'ai rien entendu. Réessaie.");
    try {
      rendu = await demander(
        CONSIGNE_BLOC,
        `Fiche actuelle :\n${JSON.stringify(fiche)}\n\nBloc à réécrire : ${d.bloc}\n\nPaul vient de dire :\n${dit}`,
        SCHEMA_BLOC,
      );
    } catch (erreur) {
      logger.error('Mise au propre du bloc', id, erreur);
      throw new HttpsError('unavailable', "La mise au propre n'a pas marché. Réessaie.");
    }
    const impossible = suitesImpossibles(fiche.coups, rendu.suites).length > 0;
    return {
      dit,
      texte: rendu.texte.trim(),
      titre: d.bloc === 'fin' ? rendu.titre.trim() : '',
      doute: [rendu.doute.trim(), impossible ? "Un coup cité n'est pas possible ici." : '']
        .filter(Boolean)
        .join(' '),
    };
  },
);
