import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Chess } from 'chess.js';
import { FICHES } from '../../data/fiches';
import { clePosition } from '../../services/position';
import { FichesComponent } from './fiches';

describe('FichesComponent', () => {
  it('liste toutes les fiches, la dernière en premier, chacune avec son lien', async () => {
    await TestBed.configureTestingModule({
      imports: [FichesComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(FichesComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toContain(String(FICHES.length));
    const liens = [...element.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(liens).toEqual(FICHES.map((f) => `/fiches/${f.numero}`).reverse());
    expect(element.textContent).toContain('1.Cf3 d5 2.g3 Cf6 3.Fg2 c5 4.O-O Cc6');
    expect(element.querySelectorAll('.fiche__essai').length).toBe(
      FICHES.filter((f) => f.essai).length,
    );
  });

  it.each(FICHES)('fiche $numero : ses coups mènent à sa position', (fiche) => {
    const chess = new Chess();
    for (const san of fiche.coups.split(' ')) chess.move(san);
    expect(clePosition(chess.fen())).toBe(fiche.position);
  });
});
