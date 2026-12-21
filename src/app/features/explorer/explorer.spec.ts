import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideTablerIcons,
  IconArrowDown,
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
  IconHandClick,
  IconX,
} from '@tabler/icons-angular';
import { ArbreService } from '../../services/arbre.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ExplorerComponent } from './explorer';

describe('ExplorerComponent', () => {
  let fixture: ComponentFixture<ExplorerComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExplorerComponent],
      providers: [
        { provide: ArbreService, useValue: { coupsDepuis: async () => [] } },
        provideTablerIcons({
          IconArrowDown,
          IconArrowLeft,
          IconChevronLeft,
          IconChevronRight,
          IconHandClick,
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

  it('attend le premier coup des Blancs', () => {
    expect(element.querySelector('.coups__prochain')?.textContent?.trim()).toBe('1. ?');
    expect(element.querySelector('.bandeau__titre')?.textContent?.trim()).toBe(
      'Tu vas faire quoi ?',
    );
  });

  it('écrit le coup joué en notation française puis attend les Noirs', async () => {
    await clic('button[data-case="g1"]');
    await clic('button[data-case="f3"]');

    expect(element.querySelector('.coups__coup--actif')?.textContent?.trim()).toBe('1.Cf3');
    expect(element.querySelector('.coups__prochain')?.textContent?.trim()).toBe('1… ?');
    expect(element.querySelector('.bandeau__titre')?.textContent?.trim()).toBe('Réponse des Noirs');
  });

  it('revient en arrière avec le chevron', async () => {
    await clic('button[data-case="g1"]');
    await clic('button[data-case="f3"]');
    await clic('button[aria-label="Coup précédent"]');

    expect(element.querySelector('.coups__coup--actif')).toBeNull();
    expect(
      element.querySelector<HTMLButtonElement>('button[aria-label="Coup suivant"]')?.disabled,
    ).toBe(false);
  });

  it('propose la fiche de la position, l’ouvre, puis la referme', async () => {
    await TestBed.inject(GameNavigationService).chargerPgn(
      '1. g3 d5 2. Bg2 c5 3. Nf3 Nc6 4. O-O Nf6',
    );
    await fixture.whenStable();
    expect(element.querySelector('.onglets__titre')?.textContent).toContain('faire quoi');
    expect(element.querySelectorAll('.echiquier__fleches g').length).toBe(4);

    await clic('button.onglets__fiche');
    expect(element.querySelector('.fiche__titre')?.textContent).toBe('Ne donne pas ton adresse');

    await clic('.onglets__retour');
    expect(element.querySelector('.fiche')).toBeNull();
  });
});
