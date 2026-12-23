import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import {
  provideTablerIcons,
  IconLockFilled,
  IconTrash,
  IconUpload,
  IconX,
} from '@tabler/icons-angular';
import { vi } from 'vitest';
import { PartieRecue } from '../../models/partie.model';
import { ChessService } from '../../services/chess.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ErreurPartage, LichessService } from '../../services/lichess.service';
import { CodeRefuse, PartageService } from '../../services/partage.service';
import { MesPartiesComponent } from './mes-parties';

describe('MesPartiesComponent', () => {
  let fixture: ComponentFixture<MesPartiesComponent>;
  let element: HTMLElement;
  const lirePartie = vi.fn<(texte: string) => Promise<PartieRecue>>();
  const enregistrer = vi.fn();
  const retirer = vi.fn();
  let aUnCode = true;
  let recu: Record<string, string> = {};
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
    enregistrer.mockReset().mockResolvedValue({ partie: 'p1', jeton: 'j1' });
    retirer.mockReset().mockResolvedValue(undefined);
    aUnCode = true;
    recu = {};
    await TestBed.configureTestingModule({
      imports: [MesPartiesComponent],
      providers: [
        provideTablerIcons({ IconLockFilled, IconTrash, IconUpload, IconX }),
        { provide: LichessService, useValue: { lirePartie } },
        { provide: PartageService, useValue: { enregistrer, retirer, aUnCode: () => aUnCode } },
        { provide: Router, useValue: { navigateByUrl } },
        {
          provide: ActivatedRoute,
          useValue: {
            get snapshot() {
              return { queryParamMap: convertToParamMap(recu) };
            },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MesPartiesComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('lit tout de suite une partie reçue par le menu de partage du téléphone', async () => {
    lirePartie.mockResolvedValue(await recue('aaaaaaaa', FICHE_07));
    recu = { text: '[Event "Partie"]\n[Site "https://lichess.org/aaaaaaaa"]\n\n1. Nf3 d5' };
    fixture = TestBed.createComponent(MesPartiesComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;

    expect(lirePartie.mock.calls[0][0]).toContain('https://lichess.org/aaaaaaaa');
    expect(element.querySelector('.partage__question')?.textContent).toContain('Tu jouais qui ?');
  });

  it('colle la partie copiée, ou le dit si le téléphone refuse', async () => {
    lirePartie.mockResolvedValue(await recue('aaaaaaaa', FICHE_07));
    const readText = vi.fn().mockRejectedValueOnce(new Error('refus'));
    readText.mockResolvedValue('https://lichess.org/aaaaaaaa');
    vi.stubGlobal('navigator', { clipboard: { readText } });
    fixture = TestBed.createComponent(MesPartiesComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
    await clic('.partage__bouton');
    await fixture.componentInstance.coller();
    await fixture.whenStable();
    expect(element.querySelector('.partage__erreur')?.textContent).toContain("n'a pas voulu");
    await fixture.componentInstance.coller();
    await fixture.whenStable();
    vi.unstubAllGlobals();
    expect(lirePartie).toHaveBeenCalledWith('https://lichess.org/aaaaaaaa');
    expect(element.querySelector('.partage__question')?.textContent).toContain('Tu jouais qui ?');
  });

  it('demande le camp, puis ouvre la partie au début', async () => {
    lirePartie.mockResolvedValue(await recue('aaaaaaaa', FICHE_07));
    await partager();
    expect(element.querySelector('.partage__question')?.textContent).toContain('Tu jouais qui ?');

    await clic('.camp');
    const nav = TestBed.inject(GameNavigationService);
    expect(nav.index()).toBe(-1);
    expect(nav.partie()).toMatchObject({ adversaire: 'Lou', orientation: 'white' });
    expect(navigateByUrl).toHaveBeenCalledWith('/mes-parties/aaaaaaaa');
    await fixture.whenStable();
    const fiches = [...element.querySelectorAll('.partie__fiche')].map((f) => f.textContent);
    expect(fiches.join()).toContain('Ne donne pas ton adresse');
    expect(element.textContent).toContain("Dans l'arbre du club");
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

  it('demande le code du club, le garde ouvert si ce n’est pas le bon', async () => {
    aUnCode = false;
    localStorage.setItem('kia.pseudo', 'karim');
    lirePartie.mockResolvedValue(await recue('aaaaaaaa', FICHE_07));
    await partager();
    expect(element.querySelector('#code-club')).not.toBeNull();
    expect(enregistrer).not.toHaveBeenCalled();

    enregistrer.mockRejectedValueOnce(new CodeRefuse("Ce n'est pas le code du club."));
    await clic('.partage__envoyer');
    await fixture.whenStable();
    expect(element.querySelector('.partage__erreur')?.textContent).toContain('pas le code');

    await clic('.partage__plus-tard');
    expect(navigateByUrl).toHaveBeenCalledWith('/mes-parties/aaaaaaaa');
    expect(element.querySelector('.partie__rejoindre')).not.toBeNull();
  });

  it('retire aussi la partie de la base, et la garde si ça rate', async () => {
    localStorage.setItem('kia.pseudo', 'karim');
    lirePartie.mockResolvedValue(await recue('aaaaaaaa', FICHE_07));
    await partager();
    await fixture.whenStable();

    retirer.mockRejectedValueOnce(new ErreurPartage('Pas de réseau.'));
    await clic('.partie__retirer');
    await fixture.whenStable();
    expect(element.querySelector('.partie')).not.toBeNull();
    expect(element.querySelector('.souci')?.textContent).toContain('Pas de réseau.');

    await clic('.partie__retirer');
    await fixture.whenStable();
    expect(retirer).toHaveBeenLastCalledWith({ partie: 'p1', jeton: 'j1' });
    expect(element.querySelector('.partie')).toBeNull();
  });
});
