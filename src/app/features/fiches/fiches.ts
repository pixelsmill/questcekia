import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FichesService } from '../../services/fiches.service';
import { ligneEnFrancais } from '../../services/notation';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

@Component({
  selector: 'app-fiches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EchiquierComponent],
  templateUrl: './fiches.html',
  styleUrl: './fiches.scss',
})
export class FichesComponent {
  readonly fiches = inject(FichesService).toutes.map((f) => ({
    ...f,
    fen: `${f.position} 0 1`,
    ligne: ligneEnFrancais(f.coups),
  }));
}
