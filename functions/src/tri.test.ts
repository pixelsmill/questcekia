import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enMots } from './transcription.js';
import { assembler, lireFiche, positionsFrequentes, rejouer, verifier } from './tri.js';

const BRUTE = {
  coups: 'Nf3 d5 g3',
  titre: ' Attends ',
  reflexe: 'Joue Fg2.',
  comprendre: ['Parce que.', ' '],
  finTitre: '',
  finTexte: '',
  fleches: ['f1g2', 'a1a8', 'c8g4'],
  suites: ['Nf6 Bg2'],
  debut: 5,
  fin: 6,
  doute: '',
};
const MOTS = [
  { t: 1000, mot: 'bonjour' },
  { t: 5200, mot: 'le' },
  { t: 6400, mot: 'fou' },
  { t: 9000, mot: 'fin' },
];
const JOURNAL = [
  { t: 0, coups: '', essai: false },
  { t: 5000, coups: 'Nf3 d5', essai: true },
];

test("mêle la voix et l'échiquier dans l'ordre du temps", () => {
  assert.equal(
    assembler(MOTS, JOURNAL),
    [
      '[0:00] ÉCHIQUIER : position de départ',
      '[0:01] PAUL : bonjour',
      '[0:05] ÉCHIQUIER : Nf3 d5 (essai à côté de la partie)',
      '[0:05] PAUL : le fou fin',
    ].join('\n'),
  );
});

test('garde une position plus loin que l’écran, et seulement les flèches possibles', () => {
  const b = verifier(BRUTE, MOTS, JOURNAL);
  assert.equal(b.coups, 'Nf3 d5 g3');
  assert.deepEqual(
    b.fleches.map((f) => f.from + f.to),
    ['f1g2', 'c8g4'],
  );
  assert.equal(b.extrait, 'le fou');
  assert.equal(b.doute, '');
  assert.deepEqual(b.contenu.comprendre, ['Parce que.']);
});

test('coups impossibles : prend la position affichée et demande à Paul', () => {
  const b = verifier({ ...BRUTE, coups: 'Nf3 d5 Qh8' }, MOTS, JOURNAL);
  assert.equal(b.coups, 'Nf3 d5');
  assert.match(b.doute, /pas retrouvé la position/);
});

test('signale une suite citée qui ne se joue pas', () => {
  assert.match(verifier({ ...BRUTE, suites: ['Ke7'] }, MOTS, JOURNAL).doute, /pas possible/);
});

test('refuse une fiche dont les coups ne mènent pas à la position', () => {
  const partie = rejouer('1. Nf3 d5')!;
  const fiche = {
    numero: '',
    titre: 'Titre',
    coups: 'Nf3 d5',
    position: partie.fen().split(' ').slice(0, 4).join(' '),
    fleches: [],
    contenu: { reflexe: 'Joue g3.', comprendre: [], fin: { titre: '', texte: '' } },
  };
  assert.equal(lireFiche(fiche)?.titre, 'Titre');
  assert.equal(lireFiche({ ...fiche, coups: 'Nf3' }), null);
  assert.equal(lireFiche({ ...fiche, contenu: { ...fiche.contenu, reflexe: ' ' } }), null);
  assert.equal(lireFiche(null), null);
});

test('positions fréquentes : la plus avancée de chaque suite commune', () => {
  const p = positionsFrequentes([
    'Nf3 d5 g3 Nf6 Bg2 c5'.split(' '),
    'g3 d5 Nf3 Nf6 Bg2 e6'.split(' '),
    'e4 e5'.split(' '),
  ]);
  assert.deepEqual(p, [{ coups: 'Nf3 d5 g3 Nf6 Bg2', parties: 2 }]);
});

test('mots avec leur heure, ou phrases entières à défaut', () => {
  assert.deepEqual(
    enMots([
      { alternatives: [{ words: [{ word: 'le', startOffset: '1.500s' }] }], resultEndOffset: '3s' },
      { alternatives: [{ transcript: ' fou ' }], resultEndOffset: '5s' },
      {},
    ]),
    [
      { t: 1500, mot: 'le' },
      { t: 3000, mot: 'fou' },
    ],
  );
});
