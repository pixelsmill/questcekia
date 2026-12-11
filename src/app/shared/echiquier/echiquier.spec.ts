import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Coup, FEN_DEPART } from '../../models/echecs.model';
import { EchiquierComponent, attribuerIds, coordonneesCase } from './echiquier';

describe('EchiquierComponent', () => {
  let fixture: ComponentFixture<EchiquierComponent>;
  let element: HTMLElement;

  async function creer(entrees: Record<string, unknown> = {}) {
    await TestBed.configureTestingModule({ imports: [EchiquierComponent] }).compileComponents();
    fixture = TestBed.createComponent(EchiquierComponent);
    for (const [cle, valeur] of Object.entries(entrees)) fixture.componentRef.setInput(cle, valeur);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  }

  const clic = async (nom: string) => {
    element.querySelector<HTMLButtonElement>(`button[data-case="${nom}"]`)!.click();
    await fixture.whenStable();
  };

  it('affiche 64 cases et 32 pièces au départ', async () => {
    await creer();
    expect(element.querySelectorAll('button.case').length).toBe(64);
    expect(element.querySelectorAll('img.piece').length).toBe(32);
  });

  it('met a8 en haut à gauche côté Blancs et h1 côté Noirs', async () => {
    await creer();
    expect(element.querySelector('button.case')?.getAttribute('data-case')).toBe('a8');
    fixture.componentRef.setInput('orientation', 'black');
    await fixture.whenStable();
    expect(element.querySelector('button.case')?.getAttribute('data-case')).toBe('h1');
  });

  it('montre les coups possibles puis émet le coup joué', async () => {
    await creer();
    const coups: Coup[] = [];
    fixture.componentInstance.coup.subscribe((c) => coups.push(c));

    await clic('g1');
    expect(element.querySelectorAll('.case__cible').length).toBe(2);

    await clic('f3');
    expect(coups.length).toBe(1);
    expect(coups[0].san).toBe('Nf3');
    expect(coups[0].fen.startsWith('rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b')).toBe(true);
  });

  it('refuse un coup illégal', async () => {
    await creer();
    const coups: Coup[] = [];
    fixture.componentInstance.coup.subscribe((c) => coups.push(c));
    await clic('e2');
    await clic('e5');
    expect(coups.length).toBe(0);
  });

  it("ne bouge pas quand l'échiquier n'est pas interactif", async () => {
    await creer({ interactif: false });
    const coups: Coup[] = [];
    fixture.componentInstance.coup.subscribe((c) => coups.push(c));
    await clic('g1');
    await clic('f3');
    expect(coups.length).toBe(0);
  });

  it('dessine une flèche par entrée', async () => {
    await creer({
      fleches: [
        { from: 'g1', to: 'f3', color: '#CF2318' },
        { from: 'e2', to: 'e4' },
      ],
    });
    expect(element.querySelectorAll('.echiquier__fleches polygon').length).toBe(2);
  });

  it('accepte une position sans rois (maquette)', async () => {
    await creer({ fen: '8/8/8/8/4P3/3P1NP1/PPPN1PBP/R1BQ1RK1 w - - 0 1', interactif: false });
    expect(element.querySelectorAll('img.piece').length).toBe(16);
  });
});

describe('outils échiquier', () => {
  it('place les cases selon l’orientation', () => {
    expect(coordonneesCase('a1', 'white')).toEqual({ col: 0, lig: 7 });
    expect(coordonneesCase('a1', 'black')).toEqual({ col: 7, lig: 0 });
  });

  it('garde l’identifiant de la pièce qui bouge', () => {
    const avant = [
      { id: 'x', square: 'g1', piece: { type: 'n' as const, color: 'w' as const } },
      { id: 'y', square: 'e1', piece: { type: 'k' as const, color: 'w' as const } },
    ];
    const apres = attribuerIds(
      [
        { square: 'f3', piece: { type: 'n', color: 'w' } },
        { square: 'e1', piece: { type: 'k', color: 'w' } },
      ],
      avant,
    );
    expect(apres.map((p) => p.id)).toEqual(['x', 'y']);
  });

  it('part de la position initiale par défaut', () => {
    expect(FEN_DEPART.split(' ')[1]).toBe('w');
  });
});
