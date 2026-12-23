import { dateCourte, estPerdue } from './partie-texte';

describe('partie en clair', () => {
  it('dit si la partie est perdue, du point de vue du joueur', () => {
    expect(estPerdue({ resultat: '1-0', camp: 'w' })).toBe(false);
    expect(estPerdue({ resultat: '1-0', camp: 'b' })).toBe(true);
    expect(estPerdue({ resultat: '½', camp: 'w' })).toBe(false);
  });

  it("ajoute l'année si ce n'est pas celle en cours", () => {
    expect(dateCourte('2019-03-05')).toBe('5 mars 2019');
    expect(dateCourte('?')).toBe('date inconnue');
  });
});
