/**
 * La voix en texte, avec l'heure de chaque mot (Google Speech-to-Text V2).
 * Pas de clé à gérer : la fonction s'identifie avec le compte du projet Firebase.
 */
import { GoogleAuth } from 'google-auth-library';
import { defineString } from 'firebase-functions/params';
import type { Mot } from './tri.js';

const MODELE = defineString('MODELE_VOIX', { default: 'chirp_3' });
const LIEU = defineString('LIEU_VOIX', { default: 'eu' });

const auth = new GoogleAuth({ scopes: 'https://www.googleapis.com/auth/cloud-platform' });

/** Des mots que la reconnaissance rate volontiers. */
const VOCABULAIRE = [
  ...['cavalier', 'fou', 'tour', 'dame', 'roi', 'pion'],
  ...[...'abcdefgh'].flatMap((c) => [3, 4, 5, 6].map((r) => `${c}${r}`)),
  ...['fianchetto', 'petit roque', 'grand roque', 'est-indienne', 'sicilienne', 'française'],
  ...['Caro-Kann', 'case faible', 'clouage', 'prophylaxie', 'colonne', 'trait'],
];

const config = () => ({
  autoDecodingConfig: {},
  model: MODELE.value(),
  languageCodes: ['fr-FR'],
  features: { enableWordTimeOffsets: true, enableAutomaticPunctuation: true },
  adaptation: {
    phraseSets: [{ inlinePhraseSet: { phrases: VOCABULAIRE.map((value) => ({ value })) } }],
  },
});

interface Resultat {
  alternatives?: { transcript?: string; words?: { word?: string; startOffset?: string }[] }[];
  resultEndOffset?: string;
}

const ms = (duree?: string) => Math.round(parseFloat(duree ?? '0') * 1000) || 0;

/** Sans l'heure des mots, on garde au moins celle de chaque phrase. */
export function enMots(resultats: Resultat[] = []): Mot[] {
  let debut = 0;
  return resultats.flatMap((r) => {
    const { transcript = '', words = [] } = r.alternatives?.[0] ?? {};
    const mots = words.length
      ? words.map((w) => ({ t: ms(w.startOffset), mot: w.word ?? '' }))
      : transcript.trim()
        ? [{ t: debut, mot: transcript.trim() }]
        : [];
    debut = ms(r.resultEndOffset) || debut;
    return mots;
  });
}

async function google<T>(chemin: string, data?: unknown): Promise<T> {
  const { data: reponse } = await auth.request<T>({
    url: `https://${LIEU.value()}-speech.googleapis.com/v2/${chemin}`,
    method: data ? 'POST' : 'GET',
    data,
    timeout: 60_000,
  });
  return reponse;
}

const reconnaisseur = async () =>
  `projects/${await auth.getProjectId()}/locations/${LIEU.value()}/recognizers/_`;

/** Une phrase ou deux, moins d'une minute. */
export async function transcrireCourt(voix: Buffer): Promise<string> {
  const { results } = await google<{ results?: Resultat[] }>(`${await reconnaisseur()}:recognize`, {
    config: config(),
    content: voix.toString('base64'),
  });
  return (results ?? [])
    .map((r) => r.alternatives?.[0]?.transcript?.trim())
    .filter(Boolean)
    .join(' ');
}

interface Operation {
  name: string;
  done?: boolean;
  error?: { message?: string };
  response?: {
    results?: Record<
      string,
      { error?: { message?: string }; inlineResult?: { transcript?: { results?: Resultat[] } } }
    >;
  };
}

/** Un long commentaire, rangé dans le stockage (`gs://…`). */
export async function transcrireLong(uri: string, limite: number): Promise<Mot[]> {
  let op = await google<Operation>(`${await reconnaisseur()}:batchRecognize`, {
    config: config(),
    files: [{ uri }],
    recognitionOutputConfig: { inlineResponseConfig: {} },
  });
  while (!op.done) {
    if (Date.now() > limite) throw new Error('La conversion en texte est trop longue.');
    await new Promise((ok) => setTimeout(ok, 4000));
    op = await google<Operation>(op.name);
  }
  const fichier = op.response?.results?.[uri];
  const erreur = op.error ?? fichier?.error;
  if (erreur?.message) throw new Error(erreur.message);
  return enMots(fichier?.inlineResult?.transcript?.results);
}
