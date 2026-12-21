/**
 * Identifiant d'une position : la même, quel que soit l'ordre des coups qui y mène.
 * Pièces, trait, roques, prise en passant ; sans les compteurs de coups.
 */
export function clePosition(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

const FNV_DEPART = 0xcbf29ce484222325n;
const FNV_PREMIER = 0x100000001b3n;
const MASQUE = (1n << 64n) - 1n;

/**
 * Hash de la position (FNV-1a 64 bits sur sa clé), clé des lignes `passages` en base.
 * Le script d'envoi des parties d'essai calcule le même : ne pas le changer sans refaire la base.
 */
export function hashPosition(fen: string): string {
  let h = FNV_DEPART;
  for (const octet of new TextEncoder().encode(clePosition(fen))) {
    h = ((h ^ BigInt(octet)) * FNV_PREMIER) & MASQUE;
  }
  return h.toString(16).padStart(16, '0');
}
