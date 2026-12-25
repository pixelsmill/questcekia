/**
 * Cloud Functions de « Qu'est-ce KIA ? ».
 *
 * resumerFiche : transforme ce que Paul a raconté (transcription) en brouillon de fiche,
 * en flux, avec Claude. La clé Anthropic reste côté serveur (secret Firebase).
 * enregistrerPartie, retirerPartie : voir parties.ts.
 * envoyerVoix, traiterVoix, redireBloc : voir voix.ts. atelier : voir atelier.ts.
 * Repris de ilovecards (src/app/api/generate/route.ts) : refus si non autorisé, plafond d'usage, flux.
 */
import Anthropic from '@anthropic-ai/sdk';
import { initializeApp } from 'firebase-admin/app';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { compterAppel, verifierCle } from './acces.js';
import { ANTHROPIC_API_KEY, MODELE_CLAUDE } from './claude.js';

export { atelier } from './atelier.js';
export { enregistrerPartie, retirerPartie } from './parties.js';
export { envoyerVoix, redireBloc, traiterVoix } from './voix.js';

initializeApp();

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

export const resumerFiche = onCall(
  {
    region: 'europe-west1',
    secrets: [ANTHROPIC_API_KEY],
    timeoutSeconds: 120,
    maxInstances: 2,
  },
  async (request, response) => {
    const demande = (request.data ?? {}) as DemandeFiche;
    await verifierCle(demande.cle, ROLES_AUTORISES);

    const transcription =
      typeof demande.transcription === 'string' ? demande.transcription.trim() : '';
    if (!transcription) {
      throw new HttpsError('invalid-argument', 'La transcription est vide.');
    }
    if (transcription.length > TEXTE_MAX) {
      throw new HttpsError(
        'invalid-argument',
        `Transcription trop longue (${TEXTE_MAX} caractères au plus).`,
      );
    }
    const position = typeof demande.position === 'string' ? demande.position.trim() : '';

    await compterAppel('claude', PLAFOND_JOUR);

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
