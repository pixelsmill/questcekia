import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('hors ligne')));
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('se crée', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('affiche la barre du bas avec ses quatre onglets', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const liens = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('nav.barre a'),
    ).map((a) => a.textContent?.trim());
    expect(liens).toEqual(['Accueil', 'Fiches', 'Explorer', 'Mes parties']);
  });

  it("propose un lien d'évitement vers le contenu", async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const lien = (fixture.nativeElement as HTMLElement).querySelector('.skip-link');
    expect(lien?.getAttribute('href')).toBe('#main-skip-target');
  });
});
