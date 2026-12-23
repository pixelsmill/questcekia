import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { ADRESSE, RACCOURCI_IPHONE } from '../../config';
import { Appareil, InstallationService } from '../../services/installation.service';
import { BandeauComponent } from '../../shared/bandeau/bandeau';

/** Mode d'emploi : installer l'appli, puis partager une partie depuis Lichess. */
@Component({
  selector: 'app-installer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BandeauComponent, RouterLink, TablerIconComponent],
  templateUrl: './installer.html',
  styleUrl: './installer.scss',
})
export class InstallerComponent {
  readonly installation = inject(InstallationService);
  readonly adresse = ADRESSE;
  readonly raccourci = RACCOURCI_IPHONE;
  readonly adresseRaccourci = `${ADRESSE}/mes-parties?text=`;
  readonly message = signal('');

  /** L'appareil du joueur d'abord. */
  readonly appareils: Appareil[] = [
    this.installation.appareil,
    ...(['android', 'iphone', 'ordinateur'] as const).filter(
      (a) => a !== this.installation.appareil,
    ),
  ];

  async copier(texte: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(texte);
      this.message.set('Copié.');
    } catch {
      this.message.set('Impossible de copier : sélectionne le texte à la main.');
    }
  }
}
