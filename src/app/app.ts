import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { filter } from 'rxjs';
import { AccesService } from './services/acces.service';
import { FichesService } from './services/fiches.service';
import { InstallationService } from './services/installation.service';
import { LieuService } from './services/lieu.service';
import { MiseAJourService } from './services/mise-a-jour.service';

interface Onglet {
  lien: string;
  libelle: string;
  /** Réservé à Paul et Hubert : en vert. */
  admin?: boolean;
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink],
  template: `
    <a class="skip-link" href="#main-skip-target">Aller au contenu</a>
    <div class="appli">
      <main class="appli__contenu">
        <div id="main-skip-target" tabindex="-1"></div>
        <router-outlet />
      </main>
      <nav class="barre" aria-label="Navigation">
        @for (o of onglets(); track o.lien) {
          <a
            class="barre__onglet"
            [class.barre__onglet--admin]="o.admin"
            [routerLink]="o.lien"
            [class.barre__onglet--actif]="o.lien === actif()"
            [attr.aria-current]="o.lien === actif() ? 'page' : null"
            >{{ o.libelle }}</a
          >
        }
      </nav>
    </div>
  `,
  styleUrl: './app.scss',
})
export class App {
  private readonly document = inject(DOCUMENT);

  private readonly atelier = inject(AccesService).atelier;
  readonly onglets = computed<Onglet[]>(() => [
    { lien: '/', libelle: 'Accueil' },
    { lien: '/fiches', libelle: 'Fiches' },
    { lien: '/explorer', libelle: 'Explorer' },
    { lien: '/mes-parties', libelle: 'Mes parties' },
    ...(this.atelier() ? [{ lien: '/atelier', libelle: 'Atelier', admin: true }] : []),
  ]);

  private readonly detour = inject(LieuService).detour;
  private readonly chemin = signal('/');
  /** Un essai qui part d'une partie, c'est déjà explorer. */
  readonly actif = computed(() => {
    const [page, detail] = this.chemin().split(/[?#]/)[0].split('/').slice(1);
    return page === 'mes-parties' && detail && this.detour() !== null ? '/explorer' : `/${page}`;
  });

  constructor() {
    // Dès le démarrage, pour ne pas rater la proposition d'installation de Chrome.
    inject(InstallationService);
    inject(MiseAJourService);
    void inject(FichesService).recharger();
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.chemin.set(e.urlAfterRedirects);
        this.document.defaultView?.scrollTo(0, 0);
        const target = this.document.getElementById('main-skip-target');
        target?.focus({ preventScroll: true });
      });
  }
}
