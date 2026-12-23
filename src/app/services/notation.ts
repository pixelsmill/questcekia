const LETTRES: Record<string, string> = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };

/** Notation française : C (cavalier), F (fou), T (tour), D (dame), R (roi). */
export function enFrancais(san: string): string {
  return san.replace(/[NBRQK]/g, (l) => LETTRES[l]);
}

/** « Nf3 d5 g3 » en liste ; vide pour la position de départ. */
export function listeCoups(coups: string): string[] {
  return coups ? coups.split(' ') : [];
}

/** « 1er coup », « 4e coup », ou « Départ » avant le premier. */
export function titreCoup(numero: number): string {
  if (!numero) return 'Départ';
  return numero === 1 ? '1er coup' : `${numero}e coup`;
}

/** « Nf3 d5 g3 » devient « 1.Cf3 d5 2.g3 ». */
export function ligneEnFrancais(coups: string): string {
  return listeCoups(coups)
    .map((san, i) => (i % 2 ? '' : `${i / 2 + 1}.`) + enFrancais(san))
    .join(' ');
}
