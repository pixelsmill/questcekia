import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Chess } from 'chess.js';
import { FICHES } from '../../data/fiches';
import { listeCoups } from '../../services/notation';
import { clePosition } from '../../services/position';
import { FichesComponent } from './fiches';

describe('FichesComponent', () => {
  it('avec « Les dernières », liste toutes les fiches, la plus récente en haut, chacune avec son lien', async () => {
    await TestBed.configureTestingModule({
      imports: [FichesComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(FichesComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    element.querySelectorAll<HTMLButtonElement>('.ordre__choix')[1].click();
    await fixture.whenStable();
    expect(element.querySelector('h1')?.textContent).toContain(String(FICHES.length));
    const liens = [...element.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(liens).toEqual(FICHES.map((f) => `/fiches/${f.numero}`).reverse());
    expect(element.textContent).toContain('1.Cf3 d5 2.g3 Cf6 3.Fg2 c5 4.O-O Cc6');
    expect(element.querySelectorAll('.fiche__essai').length).toBe(
      FICHES.filter((f) => f.essai).length,
    );
  });

  it('range d’abord les fiches coup par coup, la plus récente en haut de chaque coup', async () => {
    await TestBed.configureTestingModule({
      imports: [FichesComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(FichesComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('.ordre__choix--actif')?.textContent).toContain('Coup par coup');
    const textes = (s: string) =>
      [...element.querySelectorAll(s)].map((e) => e.textContent?.trim());
    expect(textes('h2')).toEqual(['Départ', '2e coup', '3e coup', '4e coup', '5e coup', '7e coup']);
    expect(textes('.fiche__numero')).toEqual([
      '01',
      '04',
      '03',
      '07',
      '05',
      '10',
      '09',
      '08',
      '06',
    ]);
  });

  it.each(FICHES)('fiche $numero : ses coups mènent à sa position', (fiche) => {
    const chess = new Chess();
    for (const san of listeCoups(fiche.coups)) chess.move(san);
    expect(clePosition(chess.fen())).toBe(fiche.position);
  });
});
