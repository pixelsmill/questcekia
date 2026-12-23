import { dateCourte, issue } from './partie-texte';

describe('partie en clair', () => {
  it("dit l'issue du point de vue du joueur", () => {
    expect(issue({ resultat: '1-0', camp: 'w' })).toBe('gagnée 1-0');
    expect(issue({ resultat: '1-0', camp: 'b' })).toBe('perdue 1-0');
    expect(issue({ resultat: '½', camp: 'w' })).toBe('nulle');
  });

  it("ajoute l'année si ce n'est pas celle en cours", () => {
    expect(dateCourte('2019-03-05')).toBe('5 mars 2019');
    expect(dateCourte('?')).toBe('date inconnue');
  });
});
