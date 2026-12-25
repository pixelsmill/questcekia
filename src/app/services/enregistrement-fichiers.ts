import { Enregistrement } from './enregistrements.service';
import { enFrancais } from './notation';

/** 72 000 ms : « 1:12 ». */
export function dureeEnClair(ms: number): string {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Le journal, lisible par quelqu'un : une ligne par changement sur l'échiquier. */
export function journalEnClair(e: Enregistrement): string {
  const lignes = e.journal.map((r) => {
    const coups = r.coups ? r.coups.split(' ') : [];
    const suite = coups.map((san, i) => (i % 2 ? '' : `${i / 2 + 1}.`) + enFrancais(san)).join(' ');
    const notes = [r.essai && 'essai', r.incident].filter(Boolean).join(', ');
    return `${dureeEnClair(r.t)}  ${suite || 'position de départ'}${notes ? `  [${notes}]` : ''}\n      ${r.fen}`;
  });
  return [
    `Enregistré le ${e.debut}`,
    `Durée ${dureeEnClair(e.duree)}`,
    e.partie ? `Partie https://lichess.org/${e.partie}` : 'Position libre',
    '',
    "Temps, puis ce que montrait l'échiquier. La voix peut parler d'une position plus loin.",
    '',
    ...lignes,
    '',
  ].join('\n');
}

/** La voix et son journal, avec le même nom. En .txt : les menus de partage refusent le .json. */
export function fichiers(e: Enregistrement, voix: Blob): File[] {
  const nom = `kia-${e.debut.slice(0, 19).replace(/[:T]/g, '-')}`;
  const type = e.type.split(';')[0] || 'audio/webm';
  return [
    new File([voix], `${nom}.${type.includes('mp4') ? 'm4a' : 'webm'}`, { type }),
    new File([journalEnClair(e)], `${nom}.txt`, { type: 'text/plain' }),
  ];
}
