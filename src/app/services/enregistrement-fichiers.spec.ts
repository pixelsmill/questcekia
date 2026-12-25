import { fichiers, journalEnClair } from './enregistrement-fichiers';
import { Enregistrement } from './enregistrements.service';

describe('Fichiers d’un enregistrement', () => {
  const e: Enregistrement = {
    id: '2026-12-25T10:00:00.000Z',
    debut: '2026-12-25T10:00:00.000Z',
    type: 'audio/webm;codecs=opus',
    duree: 72_000,
    partie: 'exemple1',
    titre: 'Partie contre Lou',
    journal: [
      { t: 0, fen: 'fen0', coups: '', essai: false },
      { t: 61_500, fen: 'fen1', coups: 'Nf3 d5 g3', essai: true },
    ],
  };

  it('écrit le journal avec les temps et les coups en français, sans le nom de l’adversaire', () => {
    const texte = journalEnClair(e);
    expect(texte).toContain('0:00  position de départ');
    expect(texte).toContain('1:01  1.Cf3 d5 2.g3  [essai]');
    expect(texte).toContain('Durée 1:12');
    expect(texte).not.toContain('Lou');
  });

  it('donne le même nom à la voix et au journal', () => {
    const noms = fichiers(e, new Blob(['voix'])).map((f) => f.name);
    expect(noms).toEqual(['kia-2026-12-25-10-00-00.webm', 'kia-2026-12-25-10-00-00.txt']);
  });
});
