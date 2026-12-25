import { Fiche } from '../models/fiche.model';
import { firebaseConfig } from '../firebase.config';

export interface FicheEnBase {
  fiche: Fiche;
  retiree: boolean;
  /** Une version d'avant existe : on peut y revenir. */
  precedente: boolean;
}

interface Valeur {
  stringValue?: string;
  booleanValue?: boolean;
}
interface Reponse {
  documents?: { fields: Record<string, Valeur> }[];
  nextPageToken?: string;
}

const ADRESSE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/fiches`;

/** Lit les fiches publiées, sans charger le SDK Firebase : elles sont utiles dès l'accueil. */
export async function lireFichesEnBase(): Promise<FicheEnBase[]> {
  const fiches: FicheEnBase[] = [];
  let suite = '';
  do {
    const page = suite ? `&pageToken=${encodeURIComponent(suite)}` : '';
    const reponse = await fetch(`${ADRESSE}?pageSize=300${page}`);
    if (!reponse.ok) throw new Error(`Fiches illisibles (${reponse.status})`);
    const { documents = [], nextPageToken = '' } = (await reponse.json()) as Reponse;
    for (const { fields } of documents) {
      try {
        fiches.push({
          fiche: JSON.parse(fields['json'].stringValue!) as Fiche,
          retiree: fields['retiree']?.booleanValue === true,
          precedente: !!fields['precedente']?.stringValue,
        });
      } catch {
        // Une fiche abîmée ne doit pas cacher les autres.
      }
    }
    suite = nextPageToken;
  } while (suite);
  return fiches;
}
