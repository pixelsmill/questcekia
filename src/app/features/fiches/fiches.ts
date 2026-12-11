import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-fiches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fiches.html',
  styleUrl: './fiches.scss',
})
export class FichesComponent {}
