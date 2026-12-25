import { TestBed } from '@angular/core/testing';
import { Chess } from 'chess.js';
import { vi } from 'vitest';
import { FICHES } from '../data/fiches';
import { Coup } from '../models/echecs.model';
import { FichesService } from './fiches.service';

function jouer(ligne: string): Coup[] {
  const chess = new Chess();
  return ligne.split(' ').map((san) => {
    const { from, to } = chess.move(san);
    return { san, from, to, fen: chess.fen() };
  });
}

describe('FichesService', () => {
  let service: FichesService;

  beforeEach(() => {
    service = TestBed.inject(FichesService);
  });

  it.each([
    ['03', 'Nf3 Nf6 g3 g6 Bg2 Bg7'],
    ['04', 'e4 e6 d3 d5'],
    ['05', 'e4 c5 Nf3 d6 d3 Nc6 g3'],
    ['06', 'e4 e6 d3 d5 Nd2 Nf6 Ngf3 c5 g3 Nc6 Bg2 Be7 O-O O-O'],
    ['07', 'Nf3 d5 g3 Nf6 Bg2 c5 O-O Nc6'],
    ['08', 'Nf3 Nf6 g3 g6 Bg2 Bg7 O-O d6 d3 O-O'],
    ['09', 'Nf3 c5 g3 d5 Bg2 Nc6 O-O e5 d3 Nf6'],
    ['10', 'Nf3 c5 g3 Nc6 Bg2 d5 O-O e5 d3 f5'],
  ])('trouve la fiche %s', (numero, ligne) => {
    const { fiche, index } = service.croisees(jouer(ligne)).at(-1)!;
    expect(fiche.numero).toBe(numero);
    expect(index).toBe(ligne.split(' ').length - 1);
  });

  it("donne toutes les fiches de la partie, quel que soit l'ordre des coups", () => {
    const rencontre = service.rencontre(jouer('g3 c5 Bg2 Nc6 Nf3 Nf6 O-O d5 d3 e5'));
    expect(rencontre.fiches.map((c) => c.fiche.numero)).toEqual(['07', '09']);
    expect(rencontre.index).toBe(7);
  });

  it('reconnaît une KIA sans fiche, et une partie sans KIA', () => {
    const kia = service.rencontre(jouer('Nf3 d5 g3 c6 Bg2 Bg4 d3 Nd7'));
    expect(kia).toEqual({ fiches: [], kia: true, index: 6 });
    expect(service.rencontre(jouer('d4 d5 c4 e6')).kia).toBe(false);
  });

  it('ne donne pas deux fois le même numéro', () => {
    expect(new Set(FICHES.map((f) => f.numero)).size).toBe(FICHES.length);
  });

  it('remplace une fiche de l’appli par celle de Paul, cache les retirées, et s’en souvient', async () => {
    const [une, deux] = FICHES;
    const doc = (fiche: object, retiree = false) => ({
      fields: { json: { stringValue: JSON.stringify(fiche) }, retiree: { booleanValue: retiree } },
    });
    const documents = [
      doc({ ...une, titre: 'De Paul', essai: false }),
      doc(deux, true),
      { fields: {} },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ documents }) }),
    );
    const service = new FichesService();
    await service.recharger();
    vi.unstubAllGlobals();
    expect(service.pourPosition(une.position)?.titre).toBe('De Paul');
    expect(service.parNumero(deux.numero)).toBeNull();
    expect(service.retirees().map((f) => f.numero)).toEqual([deux.numero]);
    expect(service.toutes().length).toBe(FICHES.length - 1);
    expect(new FichesService().parNumero(une.numero)?.titre).toBe('De Paul');
    localStorage.removeItem('kia.fiches');
  });
});
