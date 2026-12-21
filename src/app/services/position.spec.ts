import { hashPosition } from './position';

describe('hashPosition', () => {
  it('donne le même hash que le script qui remplit la base', () => {
    // Valeur fixée : la base Firestore est remplie avec ce hash, il ne doit pas changer.
    expect(hashPosition('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(
      'e7550032f70614fc',
    );
  });

  it('ignore les compteurs de coups', () => {
    expect(hashPosition('8/8/8/8/8/8/8/K6k w - - 0 1')).toBe(
      hashPosition('8/8/8/8/8/8/8/K6k w - - 12 40'),
    );
  });
});
