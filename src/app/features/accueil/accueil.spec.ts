import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  provideTablerIcons,
  IconArrowRight,
  IconDeviceMobile,
  IconPlayerPlayFilled,
} from '@tabler/icons-angular';
import { FICHES } from '../../data/fiches';
import { AccueilComponent } from './accueil';

describe('AccueilComponent', () => {
  let fixture: ComponentFixture<AccueilComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccueilComponent],
      providers: [
        provideRouter([]),
        provideTablerIcons({ IconArrowRight, IconDeviceMobile, IconPlayerPlayFilled }),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(AccueilComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('porte le titre « Qu’est-ce KIA ? » pour les lecteurs d’écran', () => {
    expect(element.querySelector('.titre')?.getAttribute('aria-label')).toBe("Qu'est-ce KIA ?");
  });

  it('montre la KIA blanche et seize pièces noires en désordre', () => {
    const blanches = Array.from(element.querySelectorAll<HTMLImageElement>('img.piece'));
    expect(blanches.length).toBe(16);
    expect(blanches.every((img) => img.src.includes('/pieces/w'))).toBe(true);
    expect(element.querySelectorAll('.desordre__piece').length).toBe(16);
    expect(element.querySelector('.desordre__disque')?.textContent?.trim()).toBe('!!');
  });

  it('mène vers le mode d’emploi, Explorer, Fiches et Mes parties', () => {
    const liens = Array.from(element.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(liens).toEqual(['/installer', '/explorer', '/fiches', '/mes-parties']);
  });

  it('annonce le vrai nombre de fiches', () => {
    expect(element.querySelector('.tuile-fiches')?.textContent).toContain(String(FICHES.length));
    expect(element.querySelector('.tuile-fiches')?.textContent).toContain('fiches KIA');
  });
});
