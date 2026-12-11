import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-mes-parties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mes-parties.html',
  styleUrl: './mes-parties.scss',
})
export class MesPartiesComponent {}
