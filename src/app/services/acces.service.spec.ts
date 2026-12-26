import { TestBed } from '@angular/core/testing';
import { AccesService } from './acces.service';

describe('AccesService', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => history.replaceState(null, '', '/'));

  it("retient l'accès du lien d'invitation et l'efface de l'adresse", () => {
    history.replaceState(null, '', '/fiches#acces=Exemple%20Un');
    expect(TestBed.inject(AccesService).code()).toBe('exemple un');
    expect(location.pathname + location.hash).toBe('/fiches');
    expect(localStorage.getItem('kia.code')).toBe('exemple un');
  });

  it("ouvre l'atelier avec le lien de Paul", () => {
    history.replaceState(null, '', '/#paul=Exemple');
    const acces = TestBed.inject(AccesService);
    expect(acces.code()).toBe('exemple');
    expect(acces.atelier()).toBe(true);
    expect(location.hash).toBe('');
  });

  it('passe de visiteur à Paul et revient, sans aucun lien', () => {
    const acces = TestBed.inject(AccesService);
    expect(acces.atelier()).toBe(false);
    acces.passerEnPaul(true);
    expect(acces.atelier()).toBe(true);
    expect(localStorage.getItem('kia.atelier')).toBe('oui');
    acces.passerEnPaul(false);
    expect(acces.atelier()).toBe(false);
  });

  it("garde l'accès déjà donné quand on ouvre l'appli sans le lien", () => {
    localStorage.setItem('kia.code', 'exemple');
    expect(TestBed.inject(AccesService).code()).toBe('exemple');
  });
});
