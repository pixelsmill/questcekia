import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FichesService, OrdreFiches } from '../../services/fiches.service';
import { ligneEnFrancais, listeCoups, titreCoup } from '../../services/notation';
import { BandeauComponent } from '../../shared/bandeau/bandeau';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

@Component({
  selector: 'app-fiches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BandeauComponent, RouterLink, EchiquierComponent],
  templateUrl: './fiches.html',
  styleUrl: './fiches.scss',
})
export class FichesComponent {
  private readonly service = inject(FichesService);
  readonly ordre = this.service.ordre;
  readonly ordres: { id: OrdreFiches; libelle: string }[] = [
    { id: 'coup', libelle: 'Coup par coup' },
    { id: 'dernieres', libelle: 'Les dernières' },
  ];

  readonly fiches = computed(() =>
    this.service.toutes().map((f) => ({
      ...f,
      fen: `${f.position} 0 1`,
      ligne: ligneEnFrancais(f.coups) || 'Position de départ',
      /** Numéro du dernier coup joué : 4 après « 4.O-O » comme après « 4…Cc6 ». */
      coup: Math.ceil(listeCoups(f.coups).length / 2),
    })),
  );

  /** Un seul groupe sans titre, ou un groupe par coup ; la plus récente en haut de chacun. */
  readonly groupes = computed(() => {
    if (this.ordre() === 'dernieres') return [{ coup: -1, titre: '', fiches: this.fiches() }];
    const coups = [...new Set(this.fiches().map((f) => f.coup))].sort((a, b) => a - b);
    return coups.map((coup) => ({
      coup,
      titre: titreCoup(coup),
      fiches: this.fiches().filter((f) => f.coup === coup),
    }));
  });
}
