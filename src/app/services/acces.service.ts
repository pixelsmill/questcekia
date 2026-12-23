import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

const CLE_CODE = 'kia.code';
const DANS_LE_LIEN = /^#acces=(.+)$/;

/**
 * Le lien d'invitation (`/#acces=…`) donne le droit d'ajouter ses parties à l'arbre.
 * Retenu en silence sur l'appareil, puis effacé de l'adresse : l'écran n'en parle jamais.
 * Créé au démarrage, à part du partage, pour ne pas charger les règles du jeu.
 */
@Injectable({ providedIn: 'root' })
export class AccesService {
  private readonly fenetre = inject(DOCUMENT).defaultView;
  private readonly router = inject(Router);
  private readonly _code = signal(this.lire());
  readonly code = this._code.asReadonly();

  constructor() {
    this.recevoir();
    // Lien ouvert alors que l'appli l'est déjà : la page ne se recharge pas.
    // Le routeur remettrait l'adresse complète : c'est lui qui l'efface, après son propre passage.
    this.fenetre?.addEventListener('hashchange', () => {
      const { pathname, search } = this.fenetre!.location;
      if (!this.recevoir()) return;
      setTimeout(() => this.router.navigateByUrl(pathname + search, { replaceUrl: true }));
    });
  }

  oublier(): void {
    this.retenir('');
  }

  /** Vrai si l'adresse contenait un accès. */
  private recevoir(): boolean {
    const { location, history } = this.fenetre ?? {};
    const trouve = location?.hash.match(DANS_LE_LIEN);
    if (!trouve || !location || !history) return false;
    history.replaceState(history.state, '', location.pathname + location.search);
    try {
      this.retenir(decodeURIComponent(trouve[1]).trim().toLowerCase());
    } catch {
      // Lien abîmé : on garde l'accès qu'on avait.
    }
    return true;
  }

  private lire(): string {
    try {
      return localStorage.getItem(CLE_CODE) ?? '';
    } catch {
      return '';
    }
  }

  private retenir(code: string): void {
    this._code.set(code);
    try {
      localStorage.setItem(CLE_CODE, code);
    } catch {
      // Navigation privée : l'accès vaut jusqu'à la fermeture.
    }
  }
}
