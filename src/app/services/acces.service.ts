import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

const CLE_CODE = 'kia.code';
const CLE_ATELIER = 'kia.atelier';
/** `#acces=…` pour un joueur, `#paul=…` pour celui qui écrit les fiches. */
const DANS_LE_LIEN = /^#(acces|paul)=(.+)$/;

/** Pendant le développement, l'accueil laisse passer de visiteur à Paul. À enlever avant l'ouverture. */
export const MODE_ESSAI = true;

/**
 * Le lien d'invitation (`/#acces=…`) donne le droit d'ajouter ses parties à l'arbre.
 * Retenu en silence sur l'appareil, puis effacé de l'adresse : l'écran n'en parle jamais.
 * Créé au démarrage, à part du partage, pour ne pas charger les règles du jeu.
 */
@Injectable({ providedIn: 'root' })
export class AccesService {
  private readonly fenetre = inject(DOCUMENT).defaultView;
  private readonly router = inject(Router);
  private readonly _code = signal(this.lire(CLE_CODE));
  readonly code = this._code.asReadonly();
  private readonly _atelier = signal(!!this.lire(CLE_ATELIER));
  /** Montre l'atelier de Paul et le micro. Seul le serveur donne vraiment le droit d'écrire. */
  readonly atelier = this._atelier.asReadonly();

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

  /** Voir l'appli comme Paul, ou comme un simple visiteur. */
  passerEnPaul(oui: boolean): void {
    this._atelier.set(oui);
    this.ecrire(CLE_ATELIER, oui ? 'oui' : '');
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
      this.retenir(decodeURIComponent(trouve[2]).trim().toLowerCase());
      this.passerEnPaul(trouve[1] === 'paul');
    } catch {
      // Lien abîmé : on garde l'accès qu'on avait.
    }
    return true;
  }

  private lire(cle: string): string {
    try {
      return localStorage.getItem(cle) ?? '';
    } catch {
      return '';
    }
  }

  private retenir(code: string): void {
    this._code.set(code);
    this.ecrire(CLE_CODE, code);
  }

  private ecrire(cle: string, valeur: string): void {
    try {
      localStorage.setItem(cle, valeur);
    } catch {
      // Navigation privée : l'accès vaut jusqu'à la fermeture.
    }
  }
}
