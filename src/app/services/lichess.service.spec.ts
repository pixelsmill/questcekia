import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { LichessService, idPartieLichess } from './lichess.service';

const pgn = (entetes: string, coups = '1. Nf3 d5 2. g3 1-0') =>
  `[White "Karim"]\n[Black "Lou"]\n[UTCDate "2026.12.15"]\n${entetes}\n\n${coups}`;

describe('idPartieLichess', () => {
  it.each([
    ['https://lichess.org/pOeJ7wTJ', 'pOeJ7wTJ'],
    ['https://lichess.org/pOeJ7wTJ/black#12', 'pOeJ7wTJ'],
    ['Regarde ma partie : lichess.org/fr/pOeJ7wTJ?x=1 !', 'pOeJ7wTJ'],
    ['https://lichess.org/game/pOeJ7wTJ', 'pOeJ7wTJ'],
  ])('lit %s', (texte, id) => {
    expect(idPartieLichess(texte)).toBe(id);
  });

  it("ne garde pas l'accès privé d'un lien de joueur", () => {
    expect(idPartieLichess('https://lichess.org/pOeJ7wTJabcd')).toBe('pOeJ7wTJ');
  });

  it.each(['', 'bonjour', 'https://lichess.org/study/3eer0qec', 'https://chess.com/game/pOeJ7wTJ'])(
    'refuse « %s »',
    (texte) => {
      expect(idPartieLichess(texte)).toBeNull();
    },
  );
});

describe('LichessService', () => {
  const repondre = (corps: string, status = 200) =>
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(corps, { status })));
  const lire = () => TestBed.inject(LichessService).lirePartie('https://lichess.org/pOeJ7wTJ');

  afterEach(() => vi.unstubAllGlobals());

  it('rend la partie prête à montrer', async () => {
    repondre(pgn('[Result "1-0"]\n[Variant "Standard"]'));
    const partie = await lire();
    expect(partie).toMatchObject({
      id: 'pOeJ7wTJ',
      blancs: 'Karim',
      noirs: 'Lou',
      resultat: '1-0',
      date: '2026-12-15',
    });
    expect(partie.coups.map((c) => c.san)).toEqual(['Nf3', 'd5', 'g3']);
  });

  it('refuse une partie en cours, une variante ou une partie introuvable', async () => {
    repondre(pgn('[Result "*"]', '1. Nf3 *'));
    await expect(lire()).rejects.toThrow("n'est pas finie");
    repondre(pgn('[Result "1-0"]\n[Variant "Atomic"]'));
    await expect(lire()).rejects.toThrow('parties classiques');
    repondre('', 404);
    await expect(lire()).rejects.toThrow('ne trouve pas');
  });
});
