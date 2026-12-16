import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideTablerIcons, IconLockFilled, IconUpload, IconX } from '@tabler/icons-angular';
import { vi } from 'vitest';
import { PartieRecue } from '../../models/partie.model';
import { ChessService } from '../../services/chess.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ErreurPartage, LichessService } from '../../services/lichess.service';
import { MesPartiesComponent } from './mes-parties';

describe('MesPartiesComponent', () => {
  let fixture: ComponentFixture<MesPartiesComponent>;
  let element: HTMLElement;
  const lirePartie = vi.fn<(texte: string) => Promise<PartieRecue>>();
  const navigateByUrl = vi.fn().mockResolvedValue(true);

  const recue = async (id: string, coups: string): Promise<PartieRecue> => ({
    id,
    blancs: 'Karim',
    noirs: 'Lou',
    resultat: '0-1',
    date: '2026-12-15',
    coups: (await new ChessService().chargerPgn(coups))!.coups,
  });
  const FICHE_07 = '1. Nf3 d5 2. g3 Nf6 3. Bg2 c5 4. O-O Nc6 5. d3 e5 0-1';

  const clic = async (selecteur: string) => {
    element.querySelector<HTMLElement>(selecteur)!.click();
    await fixture.whenStable();
  };
  const partager = async () => {
    await clic('.partage__bouton');
    await clic('.partage__envoyer');
    await fixture.whenStable();
  };

  beforeEach(async () => {
    localStorage.clear();
    lirePartie.mockReset();
    navigateByUrl.mockClear();
    await TestBed.configureTestingModule({
      imports: [MesPartiesComponent],
      providers: [
        provideTablerIcons({ IconLockFilled, IconUpload, IconX }),
        { provide: LichessService, useValue: { lirePartie } },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MesPartiesComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('demande le camp, puis ouvre la partie là où Paul a une fiche', async () => {
    lirePartie.mockResolvedValue(await recue('aaaaaaaa', FICHE_07));
    await partager();
    expect(element.querySelector('.partage__question')?.textContent).toContain('Tu jouais qui ?');

    await clic('.camp');
    const nav = TestBed.inject(GameNavigationService);
    expect(nav.dernierCoup()?.san).toBe('Nc6');
    expect(nav.partie()).toEqual({ adversaire: 'Lou', orientation: 'white' });
    expect(navigateByUrl).toHaveBeenCalledWith('/explorer');
    expect(element.querySelector('.partie__note')?.textContent).toContain(
      'Passe par la fiche 07, Ne donne pas ton adresse',
    );
  });

  it('se souvient du pseudo et reste sur la liste sans fiche', async () => {
    localStorage.setItem('kia.pseudo', 'karim');
    lirePartie.mockResolvedValue(await recue('bbbbbbbb', '1. d4 d5 2. c4 0-1'));
    await partager();
    expect(element.querySelector('.partage__question')).toBeNull();
    expect(navigateByUrl).not.toHaveBeenCalled();
    expect(element.querySelector('.partie__note')?.textContent).toContain('Pas de KIA');
    expect(element.querySelector('.partie__resultat--perdu')).not.toBeNull();

    await clic('.partie__retirer');
    expect(element.querySelector('.partie')).toBeNull();
  });

  it("affiche l'erreur et garde le lien", async () => {
    lirePartie.mockRejectedValue(new ErreurPartage('Lichess ne trouve pas cette partie.'));
    await partager();
    expect(element.querySelector('.partage__erreur')?.textContent).toContain('ne trouve pas');
    expect(element.querySelector('#lien-partie')).not.toBeNull();
  });
});
