import { Partie } from '../models/partie.model';

/** « 20 déc. », avec l'année si ce n'est pas celle en cours. */
export function dateCourte(date: string): string {
  const jour = new Date(`${date}T12:00:00`);
  if (Number.isNaN(jour.getTime())) return 'date inconnue';
  const annee = jour.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return jour.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: annee });
}

export function estPerdue({ resultat, camp }: Pick<Partie, 'resultat' | 'camp'>): boolean {
  return resultat === (camp === 'w' ? '0-1' : '1-0');
}

/** « gagnée 1-0 », « perdue 0-1 » ou « nulle », du point de vue du joueur. */
export function issue(partie: Pick<Partie, 'resultat' | 'camp'>): string {
  if (partie.resultat === '½') return 'nulle';
  return `${estPerdue(partie) ? 'perdue' : 'gagnée'} ${partie.resultat}`;
}
