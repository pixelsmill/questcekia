/**
 * Même hash que l'appli (src/app/services/position.ts) : FNV-1a 64 bits sur
 * pièces, trait, roques et prise en passant. Un test de l'appli compare les deux.
 */
export function hashPosition(fen: string): string {
  let h = 0xcbf29ce484222325n;
  for (const octet of new TextEncoder().encode(fen.split(' ').slice(0, 4).join(' '))) {
    h = ((h ^ BigInt(octet)) * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h.toString(16).padStart(16, '0');
}
