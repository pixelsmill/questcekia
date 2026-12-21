import { hashPosition as hashServeur } from '../../../functions/src/position';
import { hashPosition } from './position';

describe('hashPosition', () => {
  it('donne le même hash que le script qui remplit la base', () => {
    // Valeur fixée : la base Firestore est remplie avec ce hash, il ne doit pas changer.
    expect(hashPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(
      'e7550032f70614fc',
    );
  });

  it('donne le même hash que la fonction qui enregistre les parties', () => {
    for (const fen of [
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      'r1bqkb1r/pp3ppp/2n2n2/2ppp3/8/3P1NP1/PPP1PPBP/RNBQ1RK1 w kq - 1 6',
    ]) {
      expect(hashServeur(fen)).toBe(hashPosition(fen));
    }
  });

  it('ignore les compteurs de coups', () => {
    expect(hashPosition('8/8/8/8/8/8/8/K6k w - - 0 1')).toBe(
      hashPosition('8/8/8/8/8/8/8/K6k w - - 12 40'),
    );
  });
});
