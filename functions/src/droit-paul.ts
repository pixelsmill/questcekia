import { defineString } from 'firebase-functions/params';
import { verifierCle } from './acces.js';

const ROLES_PAUL = new Set(['paul', 'admin']);

/**
 * Pendant le développement, `oui` ouvre l'atelier à tout le monde, sans lien.
 * À remettre sur `non` avant d'ouvrir l'appli : c'est ce qui protège les fiches et le budget.
 */
const MODE_ESSAI = defineString('MODE_ESSAI', { default: 'non' });
const enEssai = () => MODE_ESSAI.value() === 'oui';

export async function verifierPaul(cle: unknown): Promise<void> {
  if (!enEssai()) await verifierCle(cle, ROLES_PAUL);
}

/** Atelier ouvert à tous : on dépense trois fois moins par jour, au pire. */
export const plafond = (parJour: number) => (enEssai() ? Math.ceil(parJour / 3) : parJour);
