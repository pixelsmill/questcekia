import { TestBed } from '@angular/core/testing';
import { Chess } from 'chess.js';
import { Coup, FEN_DEPART } from '../models/echecs.model';
import { GameNavigationService } from './game-navigation.service';

function coup(chess: Chess, san: string): Coup {
  const m = chess.move(san);
  return { san: m.san, from: m.from, to: m.to, fen: chess.fen() };
}

describe('GameNavigationService', () => {
  let nav: GameNavigationService;

  beforeEach(() => {
    nav = TestBed.inject(GameNavigationService);
    nav.reinitialiser();
  });

  it('part de la position initiale', () => {
    expect(nav.position()).toBe(FEN_DEPART);
    expect(nav.peutReculer()).toBe(false);
    expect(nav.peutAvancer()).toBe(false);
  });

  it('avance et recule coup par coup', () => {
    const chess = new Chess();
    nav.jouer(coup(chess, 'Nf3'));
    nav.jouer(coup(chess, 'd5'));
    expect(nav.index()).toBe(1);

    nav.precedent();
    expect(nav.dernierCoup()?.san).toBe('Nf3');
    expect(nav.peutAvancer()).toBe(true);

    nav.allerAuDebut();
    expect(nav.position()).toBe(FEN_DEPART);

    nav.allerALaFin();
    expect(nav.dernierCoup()?.san).toBe('d5');
  });

  it('remplace la suite quand on joue un autre coup au milieu', () => {
    const chess = new Chess();
    nav.jouer(coup(chess, 'Nf3'));
    nav.jouer(coup(chess, 'd5'));
    nav.precedent();

    const autre = new Chess(nav.position());
    nav.jouer(coup(autre, 'c5'));
    expect(nav.coups().map((c) => c.san)).toEqual(['Nf3', 'c5']);
  });

  it('suit la ligne existante quand on rejoue le même coup', () => {
    const chess = new Chess();
    nav.jouer(coup(chess, 'Nf3'));
    nav.jouer(coup(chess, 'd5'));
    nav.allerAuDebut();
    nav.jouer(coup(new Chess(), 'Nf3'));
    expect(nav.coups().length).toBe(2);
    expect(nav.index()).toBe(0);
  });

  it('charge un PGN, même sans « 1. »', async () => {
    expect(await nav.chargerPgn('[Event "Club"]\n\nNf3 d5 2. g3')).toBe(true);
    expect(nav.coups().map((c) => c.san)).toEqual(['Nf3', 'd5', 'g3']);
    expect(nav.index()).toBe(2);
  });

  it('refuse un PGN illisible', async () => {
    expect(await nav.chargerPgn('1. e5 e4')).toBe(false);
  });
});
