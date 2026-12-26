import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { AccesService, MODE_ESSAI } from '../../services/acces.service';
import { FichesService } from '../../services/fiches.service';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

/** Pièce noire posée de travers, hors des cases (en % du plateau). */
interface PieceEnDesordre {
  image: string;
  gauche: number;
  haut: number;
  rotation: number;
}

/** Taille du plateau dans la maquette, en px : sert à passer les positions en %. */
const PLATEAU_MAQUETTE = 328;

const enPourcent = (px: number) => Math.round((px / PLATEAU_MAQUETTE) * 10000) / 100;

/** Les Noirs « pris de court après e5 » : positions reprises de AccueilSovietique.dc.html. */
const NOIRS_EN_DESORDRE: [string, number, number, number][] = [
  ['br', -6, -4, -14],
  ['bn', 50, 3, 24],
  ['bb', 78, 6, -20],
  ['bq', 131, -3, 15],
  ['bk', 155, -6, -27],
  ['bb', 211, 4, 19],
  ['bn', 238, -3, -31],
  ['br', 291, 6, 12],
  ['bp', 3, 37, -10],
  ['bp', 35, 44, 17],
  ['bp', 90, 39, -15],
  ['bp', 120, 33, 22],
  ['bp', 197, 45, -19],
  ['bp', 252, 35, 14],
  ['bp', 283, 44, -24],
  ['bp', 168, 120, 10],
];

@Component({
  selector: 'app-accueil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIconComponent, EchiquierComponent],
  templateUrl: './accueil.html',
  styleUrl: './accueil.scss',
})
export class AccueilComponent {
  readonly acces = inject(AccesService);
  readonly essai = MODE_ESSAI;
  readonly vues = [
    { paul: false, libelle: 'Visiteur' },
    { paul: true, libelle: 'Paul' },
  ];
  private readonly fiches = inject(FichesService);
  readonly nombreFiches = computed(() => this.fiches.toutes().length);

  /** La KIA installée : d3, e4, Cf3, Cd2, g3, Fg2, petit roque. */
  readonly fenKia = '8/8/8/8/4P3/3P1NP1/PPPN1PBP/R1BQ1RK1 w - - 0 1';

  readonly labelEchiquier =
    'Les Blancs ont installé la KIA (d3, e4, Cf3, Cd2, g3, Fg2, petit roque) ; ' +
    'les Noirs, pris de court après e5, sont en désordre ; un disque « !! » salue l’excellent coup';

  readonly noirs: PieceEnDesordre[] = NOIRS_EN_DESORDRE.map(([piece, x, y, rotation]) => ({
    image: `/pieces/${piece}.png`,
    gauche: enPourcent(x),
    haut: enPourcent(y),
    rotation,
  }));

  readonly disque = { gauche: enPourcent(46), haut: enPourcent(128), taille: enPourcent(72) };
}
