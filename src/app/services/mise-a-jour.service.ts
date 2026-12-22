import { DOCUMENT, Injectable, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';

/** Écrans où recharger ne fait rien perdre : ils repartent du début à chaque arrivée. */
const ECRANS_SURS = ['/', '/fiches', '/explorer'];

/**
 * Passe à la nouvelle version publiée sans attendre que l'appli soit fermée puis rouverte.
 * Elle se télécharge en fond, et s'affiche au prochain changement d'onglet : jamais en pleine lecture.
 */
@Injectable({ providedIn: 'root' })
export class MiseAJourService {
  private readonly document = inject(DOCUMENT);
  private readonly maj = inject(SwUpdate, { optional: true });
  private prete = false;

  constructor() {
    const maj = this.maj;
    if (!maj?.isEnabled) return;
    maj.versionUpdates.subscribe((e) => {
      if (e.type === 'VERSION_READY') this.prete = true;
    });
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationEnd && this.prete && ECRANS_SURS.includes(e.urlAfterRedirects)) {
        this.recharger();
      }
    });
    // Sur téléphone, l'appli reste ouverte des jours : on regarde à chaque retour dessus.
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') maj.checkForUpdate().catch(() => false);
    });
  }

  recharger(): void {
    this.document.defaultView?.location.reload();
  }
}
