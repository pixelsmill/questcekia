import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { AccesService } from '../../services/acces.service';
import { Enregistrement, EnregistrementsService } from '../../services/enregistrements.service';
import { dureeEnClair, fichiers } from '../../services/enregistrement-fichiers';
import { BandeauComponent } from '../../shared/bandeau/bandeau';

interface Ligne {
  e: Enregistrement;
  quand: string;
  meta: string;
  url: string;
  fichiers: File[];
}

/** Les voix gardées sur ce téléphone : réécouter, récupérer, effacer. */
@Component({
  selector: 'app-enregistrements',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BandeauComponent, RouterLink, TablerIconComponent],
  templateUrl: './enregistrements.html',
  styleUrl: './enregistrements.scss',
})
export class EnregistrementsComponent {
  private readonly stock = inject(EnregistrementsService);
  private readonly router = inject(Router);
  readonly atelier = inject(AccesService).atelier;

  readonly lignes = signal<Ligne[] | null>(null);
  readonly message = signal('');

  constructor() {
    void this.lire();
    inject(DestroyRef).onDestroy(() => this.lignes()?.forEach((l) => URL.revokeObjectURL(l.url)));
  }

  /** Le menu de partage du téléphone (Drive, message…), sinon un téléchargement. */
  async recuperer({ fichiers: files, e }: Ligne): Promise<void> {
    this.message.set('');
    if (navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files, title: e.titre });
        return;
      } catch (erreur) {
        if ((erreur as Error).name === 'AbortError') return;
      }
    }
    for (const f of files) {
      const url = URL.createObjectURL(f);
      Object.assign(document.createElement('a'), { href: url, download: f.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
    this.message.set('Deux fichiers sont dans tes téléchargements : la voix et le journal.');
  }

  /** Une voix faite avant d'avoir le lien de l'atelier : on peut encore l'y envoyer. */
  async versAtelier({ e }: Ligne): Promise<void> {
    await this.stock.garder({ ...e, atelier: true });
    void this.router.navigateByUrl('/atelier');
  }

  async effacer(ligne: Ligne): Promise<void> {
    if (!confirm('Effacer cette voix ? Si tu ne l’as pas récupérée, elle est perdue.')) return;
    try {
      await this.stock.effacer(ligne.e);
      URL.revokeObjectURL(ligne.url);
      this.lignes.update((l) => l?.filter((x) => x !== ligne) ?? null);
    } catch {
      this.message.set("Impossible d'effacer cette voix.");
    }
  }

  private async lire(): Promise<void> {
    try {
      const lignes: Ligne[] = [];
      for (const e of await this.stock.tous()) {
        const voix = await this.stock.voix(e);
        const mo = Math.max(0.1, voix.size / 1e6).toLocaleString('fr-FR', {
          maximumFractionDigits: 1,
        });
        lignes.push({
          e,
          quand: new Date(e.debut).toLocaleString('fr-FR', {
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
          }),
          meta: `${dureeEnClair(e.duree)} · ${mo} Mo`,
          url: URL.createObjectURL(voix),
          fichiers: fichiers(e, voix),
        });
      }
      this.lignes.set(lignes);
    } catch {
      this.lignes.set([]);
      this.message.set('Impossible de lire les voix gardées sur ce téléphone.');
    }
  }
}
