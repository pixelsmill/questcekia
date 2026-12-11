/**
 * Cloud Functions de « Qu'est-ce KIA ? ».
 *
 * resumerFiche : transforme ce que Paul a raconté (transcription) en brouillon de fiche,
 * en flux, avec Claude. La clé Anthropic reste côté serveur (secret Firebase).
 * Repris de ilovecards (src/app/api/generate/route.ts) : refus si non autorisé, plafond d'usage, flux.
 */
import Anthropic from '@anthropic-ai/sdk';
import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { defineSecret, defineString } from 'firebase-functions/params';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();

const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
/** Modèle réglable au déploiement (fichier functions/.env ou question de la CLI), Haiku récent par défaut. */
const MODELE_CLAUDE = defineString('MODELE_CLAUDE', { default: 'claude-haiku-5-5' });
/** Nombre d'appels à Claude autorisés par jour, tous utilisateurs confondus. */
const PLAFOND_JOUR = 30;
const TEXTE_MAX = 20_000;
/** Rôles qui ont le droit de demander un brouillon de fiche (voir collection `cles`). */
const ROLES_AUTORISES = new Set(['paul', 'admin']);

const CONSIGNE = `Tu aides Paul, professeur d'échecs dans un club, à écrire des fiches sur l'attaque est-indienne (KIA) avec les Blancs.
On te donne la transcription de ce que Paul a raconté à l'oral sur une position.
Écris une fiche en français, tutoiement, ton direct et un peu provocateur, sans jamais te moquer du joueur.
Trois blocs, chacun sous un titre en ligne seule précédé de "## " :
## Le réflexe — le coup ou l'idée à jouer, en une ou deux phrases.
## Comprendre — pourquoi, en quatre phrases au plus.
## <titre libre> — une image, une histoire ou une formule qui marque ; choisis le titre (par ex. « Rien à voir », « Bref », « C'est comme… », « Et alors ? »).
N'invente aucune variante que Paul n'a pas dite. Si la transcription ne parle pas d'une position précise, dis-le en une phrase au lieu d'écrire la fiche.`;

interface DemandeFiche {
  cle?: unknown;
  transcription?: unknown;
  position?: unknown;
}

/** Vérifie la clé d'accès (lien secret) : un document `cles/{cle}` avec un champ `role`. */
async function verifierCle(cle: unknown): Promise<void> {
  if (typeof cle !== 'string' || cle.length < 8 || cle.includes('/')) {
    throw new HttpsError('permission-denied', 'Accès refusé.');
  }
  const doc = await getFirestore().collection('cles').doc(cle).get();
  const role = doc.exists ? doc.get('role') : null;
  if (typeof role !== 'string' || !ROLES_AUTORISES.has(role)) {
    throw new HttpsError('permission-denied', 'Accès refusé.');
  }
}

/** Compte l'appel du jour ; refuse au-delà du plafond. */
async function compterAppel(): Promise<void> {
  const jour = new Date().toISOString().slice(0, 10);
  const ref = getFirestore().collection('usage').doc(`claude-${jour}`);
  await getFirestore().runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    const appels = (doc.exists ? (doc.get('appels') as number) : 0) ?? 0;
    if (appels >= PLAFOND_JOUR) {
      throw new HttpsError('resource-exhausted', 'Plafond du jour atteint, réessaie demain.');
    }
    tx.set(ref, { appels: FieldValue.increment(1), maj: FieldValue.serverTimestamp() }, { merge: true });
  });
}

export const resumerFiche = onCall(
  {
    region: 'europe-west1',
    secrets: [ANTHROPIC_API_KEY],
    timeoutSeconds: 120,
    maxInstances: 2,
  },
  async (request, response) => {
    const demande = (request.data ?? {}) as DemandeFiche;
    await verifierCle(demande.cle);

    const transcription =
      typeof demande.transcription === 'string' ? demande.transcription.trim() : '';
    if (!transcription) {
      throw new HttpsError('invalid-argument', 'La transcription est vide.');
    }
    if (transcription.length > TEXTE_MAX) {
      throw new HttpsError('invalid-argument', `Transcription trop longue (${TEXTE_MAX} caractères au plus).`);
    }
    const position = typeof demande.position === 'string' ? demande.position.trim() : '';

    await compterAppel();

    const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });
    const contenu = position
      ? `Position (FEN) : ${position}\n\nCe que Paul a dit :\n${transcription}`
      : `Ce que Paul a dit :\n${transcription}`;

    try {
      const flux = client.messages.stream({
        model: MODELE_CLAUDE.value(),
        max_tokens: 4000,
        output_config: { effort: 'low' },
        system: CONSIGNE,
        messages: [{ role: 'user', content: contenu }],
      });

      flux.on('text', (morceau) => {
        void response?.sendChunk(morceau);
      });

      const message = await flux.finalMessage();
      if (message.stop_reason === 'refusal') {
        throw new HttpsError('failed-precondition', 'Claude a refusé de rédiger cette fiche.');
      }
      const texte = message.content
        .filter((bloc) => bloc.type === 'text')
        .map((bloc) => bloc.text)
        .join('');
      return { fiche: texte, tronquee: message.stop_reason === 'max_tokens' };
    } catch (erreur) {
      if (erreur instanceof HttpsError) throw erreur;
      if (erreur instanceof Anthropic.RateLimitError) {
        throw new HttpsError('resource-exhausted', 'Claude est saturé, réessaie dans une minute.');
      }
      if (erreur instanceof Anthropic.APIError) {
        throw new HttpsError('unavailable', `Claude ne répond pas (${erreur.status ?? 'réseau'}).`);
      }
      throw new HttpsError('internal', 'Erreur inattendue.');
    }
  },
);
