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

  it("montre l'enregistreur avec son lien, sans toucher à l'accès", () => {
    localStorage.setItem('kia.code', 'exemple');
    history.replaceState(null, '', '/#enregistreur');
    const acces = TestBed.inject(AccesService);
    expect(acces.enregistreur()).toBe(true);
    expect(acces.code()).toBe('exemple');
    expect(location.hash).toBe('');
  });

  it("garde l'accès déjà donné quand on ouvre l'appli sans le lien", () => {
    localStorage.setItem('kia.code', 'exemple');
    expect(TestBed.inject(AccesService).code()).toBe('exemple');
  });
});
