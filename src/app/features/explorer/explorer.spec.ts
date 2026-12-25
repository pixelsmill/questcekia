import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import {
  provideTablerIcons,
  IconArrowBackUp,
  IconArrowLeft,
  IconArrowRight,
  IconHandClick,
  IconMicrophone,
  IconX,
} from '@tabler/icons-angular';
import { PartiesService } from '../../services/parties.service';
import { AccesService } from '../../services/acces.service';
import { ArbreService, CoupJoue } from '../../services/arbre.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ExplorerComponent } from './explorer';

describe('ExplorerComponent', () => {
  let fixture: ComponentFixture<ExplorerComponent>;
  let element: HTMLElement;
  let arbre: Record<string, CoupJoue[]>;
  const enregistreur = signal(false);

  beforeEach(async () => {
    arbre = {};
    enregistreur.set(false);
    await TestBed.configureTestingModule({
      imports: [ExplorerComponent],
      providers: [
        provideRouter(
          [
            { path: 'explorer', children: [] },
            { path: 'fiches', children: [] },
            { path: 'fiches/:numero', component: ExplorerComponent },
          ],
          withRouterConfig({ onSameUrlNavigation: 'reload' }),
        ),
        { provide: AccesService, useValue: { enregistreur, atelier: signal(false) } },
        {
          provide: ArbreService,
          useValue: { coupsDepuis: async (fen: string) => arbre[fen] ?? [] },
        },
        provideTablerIcons({
          IconArrowBackUp,
          IconArrowLeft,
          IconArrowRight,
          IconHandClick,
          IconMicrophone,
          IconX,
        }),
      ],
    }).compileComponents();
    TestBed.inject(GameNavigationService).reinitialiser();
    fixture = TestBed.createComponent(ExplorerComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  const clic = async (selecteur: string) => {
    element.querySelector<HTMLButtonElement>(selecteur)!.click();
    await fixture.whenStable();
  };

  it('ouvre une fiche venue de la liste, sur sa position', async () => {
    const harnais = await RouterTestingHarness.create('/fiches/07');
    await harnais.fixture.whenStable();
    const page = harnais.routeNativeElement!;
    expect(page.querySelector('.fiche__titre')?.textContent).toContain('Ne donne pas ton adresse');
    expect(page.querySelector('.coups__coup--actif')?.textContent).toContain('4…Cc6');
    const retour = page.querySelector('app-bandeau a');
    expect(retour?.textContent).toContain('Les fiches');
    expect(retour?.getAttribute('href')).toBe('/fiches');
  });

  it('renvoie à la liste quand la fiche n’existe pas', async () => {
    await RouterTestingHarness.create('/fiches/99');
    await fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/fiches');
  });

  it("ne montre le micro qu'avec le lien de l'enregistreur", async () => {
    expect(element.querySelector('.navigation__micro')).toBeNull();
    enregistreur.set(true);
    await fixture.whenStable();
    expect(element.querySelector('.navigation__micro')).not.toBeNull();
  });

  it('attend le premier coup des Blancs', () => {
    expect(element.querySelector('.coups__prochain')?.textContent?.trim()).toBe('1. ?');
    expect(element.querySelector('.navigation__centre')?.textContent).toContain('#01');
    expect(element.querySelector('.consigne')?.textContent).toContain('Tu vas faire quoi ?');
  });

  it('écrit le coup joué en notation française puis attend les Noirs', async () => {
    await clic('button[data-case="g1"]');
    await clic('button[data-case="f3"]');

    expect(element.querySelector('.coups__coup--actif')?.textContent?.trim()).toBe('1.Cf3');
    expect(element.querySelector('.coups__prochain')?.textContent?.trim()).toBe('1… ?');
    expect(element.querySelector('.navigation__centre')?.textContent?.trim()).toBe(
      'Réponse des Noirs',
    );
  });

  it('revient en arrière avec la flèche', async () => {
    await clic('button[data-case="g1"]');
    await clic('button[data-case="f3"]');
    await clic('button[aria-label="Coup précédent"]');

    expect(element.querySelector('.coups__coup--actif')).toBeNull();
    expect(
      element.querySelector<HTMLButtonElement>('button[aria-label="Coup suivant"]')?.disabled,
    ).toBe(false);
  });

  it('repart du début quand on revient par le menu, même déjà sur la page', async () => {
    const nav = TestBed.inject(GameNavigationService);
    const router = TestBed.inject(Router);
    for (let i = 0; i < 2; i++) {
      await clic('button[data-case="g1"]');
      await clic('button[data-case="f3"]');
      expect(nav.coups().length).toBe(1);
      await router.navigateByUrl('/explorer');
      expect(nav.coups().length).toBe(0);
      await fixture.whenStable();
    }
  });

  it('suit le coup des parties avec « suivant » seulement s’il n’y en a qu’un', async () => {
    const suivant = () =>
      element.querySelector<HTMLButtonElement>('button[aria-label="Coup suivant"]')!;
    expect(suivant().disabled).toBe(true);

    const apresCf3 = 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1';
    const apresD5 = 'rnbqkbnr/ppp1pppp/8/3p4/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2';
    arbre[apresCf3] = [{ san: 'd5', from: 'd7', to: 'd5', parties: 3 }];
    arbre[apresD5] = [
      { san: 'g3', from: 'g2', to: 'g3', parties: 2 },
      { san: 'd4', from: 'd2', to: 'd4', parties: 1 },
    ];
    await clic('button[data-case="g1"]');
    await clic('button[data-case="f3"]');
    expect(suivant().disabled).toBe(false);

    await clic('button[aria-label="Coup suivant"]');
    expect(element.querySelector('.coups__coup--actif')?.textContent).toContain('1…d5');
    expect(suivant().disabled).toBe(true);
  });

  it('propose la fiche de la position, l’ouvre, puis la referme', async () => {
    await TestBed.inject(GameNavigationService).chargerPgn(
      '1. g3 d5 2. Bg2 c5 3. Nf3 Nc6 4. O-O Nf6',
    );
    await fixture.whenStable();
    expect(element.querySelector('.consigne')?.textContent).toContain('faire quoi');
    expect(element.querySelectorAll('.echiquier__fleches g').length).toBe(4);

    await clic('.navigation__centre--fiche');
    expect(element.querySelector('.fiche__titre')?.textContent).toBe('Ne donne pas ton adresse');

    await clic('.navigation__centre--fiche');
    expect(element.querySelector('.fiche')).toBeNull();
  });

  describe('dans une partie', () => {
    const haut = () => element.querySelector('app-bandeau')?.textContent;
    const titre = () => element.querySelector('h1')?.textContent;
    const infos = () => element.querySelector('.navigation__infos')?.textContent;
    beforeEach(async () => {
      localStorage.clear();
      const nav = TestBed.inject(GameNavigationService);
      await nav.chargerPgn('1. Nf3 d5 2. g3 Nf6 3. Bg2 c5 4. O-O Nc6 5. d3 e5');
      const parties = TestBed.inject(PartiesService);
      const partie = parties.ajouter(
        {
          id: 'aaaaaaaa',
          blancs: 'Karim',
          noirs: 'Lou',
          resultat: '1-0',
          date: '2026-12-15',
          coups: nav.coups(),
        },
        'w',
      );
      parties.ouvrir(partie);
      expect(nav.index()).toBe(-1);
      nav.allerAuCoup(7);
      await fixture.whenStable();
    });

    it('ouvre la fiche d’office, entre les flèches précédent et suivant', async () => {
      const suivant = '.navigation button[aria-label="Coup suivant"]';
      const precedent = '.navigation button[aria-label="Coup précédent"]';
      expect(titre()).toBe('Ta partie contre Lou');
      expect(element.querySelector('app-bandeau a')?.getAttribute('aria-label')).toBe(
        'Fermer la partie',
      );
      expect(infos()).toBeUndefined();
      const rappel = element.querySelector('app-bandeau .rappel')?.textContent;
      expect(rappel).toContain('Lou');
      expect(rappel).toContain('15 déc. · 1-0');
      expect(element.querySelector('.fiche__titre')).not.toBeNull();
      expect(element.querySelector('.navigation__centre--fiche, .joues, .consigne')).toBeNull();
      expect(element.querySelector('.passage__bouton')?.textContent).toContain('5.d3');

      await clic(suivant);
      expect(element.querySelector('.coups__coup--actif')?.textContent).toContain('5.d3');
      expect(element.querySelector('.fiche, .navigation__centre, .joues')).toBeNull();
      expect(infos()).toBeUndefined();

      await clic(precedent);
      expect(element.querySelector('.fiche__titre')).not.toBeNull();
    });

    it('propose au départ les fiches de la partie, et y mène', async () => {
      const nav = TestBed.inject(GameNavigationService);
      expect(element.querySelector('.passage--depart')).toBeNull();
      nav.allerAuDebut();
      await fixture.whenStable();
      const boutons = [...element.querySelectorAll('.passage--depart button')];
      expect(boutons.map((b) => b.textContent?.trim().slice(0, 3))).toEqual(['#01', '#07', '#09']);
      const titres = [...element.querySelectorAll('.passage--depart h2')];
      expect(titres.map((t) => t.textContent)).toEqual(['Départ', '4e coup', '5e coup']);

      // La fiche du départ s'ouvre sur place, et se referme sur la liste.
      await clic('.passage--depart button');
      expect(element.querySelector('.fiche__titre')?.textContent).toBe('Par quoi commencer ?');
      await clic('.navigation__centre--fiche');
      expect(element.querySelectorAll('.passage--depart button').length).toBe(3);

      element.querySelectorAll<HTMLElement>('.passage--depart button')[1].click();
      await fixture.whenStable();
      expect(nav.index()).toBe(7);
      expect(element.querySelector('.fiche__titre')?.textContent).toBe('Ne donne pas ton adresse');
    });

    it("dit au départ qu'aucune autre fiche ne correspond", async () => {
      const nav = TestBed.inject(GameNavigationService);
      nav.ouvrirPartie(nav.coups().slice(0, 3), -1, {
        id: 'b',
        resultat: '1-0',
        adversaire: 'Lou',
        date: '',
        orientation: 'white',
      });
      await fixture.whenStable();
      expect(element.querySelector('.passage--depart')?.textContent).toContain(
        'Aucune autre fiche',
      );
    });

    it('part explorer quand on joue autre chose, et revient d’un geste', async () => {
      await clic('button[data-case="d2"]');
      await clic('button[data-case="d4"]');
      expect(haut()).toContain('Ma partie');
      expect(infos()).toContain('depuis le coup 5');
      expect(element.querySelector('.coups__coup--actif')?.textContent).toContain('↳');

      await clic('app-bandeau button');
      expect(titre()).toBe('Ta partie contre Lou');
    });

    it('depuis l’exploration, la fiche ramène à la partie', async () => {
      const nav = TestBed.inject(GameNavigationService);
      await nav.chargerPgn('1. g3 d5 2. Bg2 c5 3. Nf3 Nc6 4. O-O Nf6');
      await fixture.whenStable();
      await clic('.navigation__centre--fiche');
      expect(element.querySelector('.passage__bouton')?.textContent).toContain('Contre Lou');
    });
  });
});
