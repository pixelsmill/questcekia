import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Le logo, en haut de chaque page. À droite, ce que la page y met : fermer, revenir… */
@Component({
  selector: 'app-bandeau',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="marque">
      <span class="marque__qu">Qu'est-ce</span><span class="marque__kia">KIA&nbsp;?</span>
    </span>
    <ng-content />
  `,
  styleUrl: './bandeau.scss',
})
export class BandeauComponent {}
