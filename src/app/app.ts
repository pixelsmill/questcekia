import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DOCUMENT } from '@angular/common';
import { filter } from 'rxjs';

interface Onglet {
  lien: string;
  libelle: string;
  exact: boolean;
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="skip-link" href="#main-skip-target">Aller au contenu</a>
    <div class="appli">
      <main class="appli__contenu">
        <div id="main-skip-target" tabindex="-1"></div>
        <router-outlet />
      </main>
      <nav class="barre" aria-label="Navigation">
        @for (o of onglets; track o.lien) {
          <a
            class="barre__onglet"
            [routerLink]="o.lien"
            routerLinkActive="barre__onglet--actif"
            [routerLinkActiveOptions]="{ exact: o.exact }"
            ariaCurrentWhenActive="page"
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

  readonly onglets: Onglet[] = [
    { lien: '/', libelle: 'Accueil', exact: true },
    { lien: '/fiches', libelle: 'Fiches', exact: false },
    { lien: '/explorer', libelle: 'Explorer', exact: false },
    { lien: '/mes-parties', libelle: 'Mes parties', exact: false },
  ];

  constructor() {
    inject(Router)
      .events.pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.document.defaultView?.scrollTo(0, 0);
        const target = this.document.getElementById('main-skip-target');
        target?.focus({ preventScroll: true });
      });
  }
}
