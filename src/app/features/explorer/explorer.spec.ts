import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideTablerIcons,
  IconArrowDown,
  IconChevronLeft,
  IconChevronRight,
} from '@tabler/icons-angular';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ExplorerComponent } from './explorer';

describe('ExplorerComponent', () => {
  let fixture: ComponentFixture<ExplorerComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ExplorerComponent],
      providers: [provideTablerIcons({ IconArrowDown, IconChevronLeft, IconChevronRight })],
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
    expect(element.querySelector('.bandeau__titre')?.textContent?.trim()).toBe('Coup des Blancs');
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
});
