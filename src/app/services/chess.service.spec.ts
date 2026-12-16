import { TestBed } from '@angular/core/testing';
import { ChessService } from './chess.service';

const ANNOTE = `[Event "Essai"]
[White "Club"]

{ Pour
commencer } 1. Nf3! { Souple. [%csl Gg2,Re5][%cal Gf1g2] } (1. g3 d5 (1... e5 { Au centre }) 2. Nf3) 1... d5 $14 2. g3 *`;

describe('ChessService', () => {
  let service: ChessService;

  beforeEach(() => {
    service = TestBed.inject(ChessService);
  });

  it('garde commentaires, avis et dessins', async () => {
    const partie = (await service.chargerPgn(ANNOTE))!;
    expect(partie.entetes['White']).toBe('Club');
    expect(partie.intro.commentaire).toBe('Pour commencer');
    expect(partie.coups.map((c) => c.san)).toEqual(['Nf3', 'd5', 'g3']);

    const [cf3, d5] = partie.coups;
    expect(cf3.commentaire).toBe('Souple.');
    expect(cf3.avis).toEqual(['$1']);
    expect(cf3.fleches).toEqual([{ from: 'f1', to: 'g2', color: '#15781b' }]);
    expect(cf3.cases).toEqual([
      { square: 'g2', color: '#15781b' },
      { square: 'e5', color: '#cf2318' },
    ]);
    expect(d5.avis).toEqual(['$14']);
  });

  it('garde les variantes et les variantes de variantes', async () => {
    const partie = (await service.chargerPgn(ANNOTE))!;
    const [variante] = partie.coups[0].variantes;
    expect(variante.map((c) => c.san)).toEqual(['g3', 'd5', 'Nf3']);
    expect(variante[1].variantes[0][0].san).toBe('e5');
    expect(variante[1].variantes[0][0].commentaire).toBe('Au centre');
    // Même position par deux ordres de coups.
    expect(variante[2].fen.split(' ')[0]).toBe(partie.coups[2].fen.split(' ')[0]);
  });

  it("part d'une autre position que le début", async () => {
    const fen = '4k3/8/8/8/8/8/8/4K2R w K - 0 1';
    const partie = (await service.chargerPgn(`[SetUp "1"]\n[FEN "${fen}"]\n\n1. O-O *`))!;
    expect(partie.fenDepart).toBe(fen);
    expect(partie.coups[0].san).toBe('O-O');
  });

  it('accepte une variante qui répond au coup au lieu de le remplacer', async () => {
    const partie = (await service.chargerPgn('1. e4 (1. c5 2. Nf3) 1... e5 *'))!;
    expect(partie.coups[0].variantes).toEqual([]);
    expect(partie.coups[0].suites[0].map((c) => c.san)).toEqual(['c5', 'Nf3']);
  });

  it('met de côté une variante impossible sans perdre la partie', async () => {
    const partie = (await service.chargerPgn('1. e4 (1. Qh5) 1... e5 *'))!;
    expect(partie.coups.length).toBe(2);
    expect(partie.variantesEcartees).toBe(1);
  });

  it('refuse un coup interdit', async () => {
    expect(await service.chargerPgn('1. e5 e4')).toBeNull();
  });
});
