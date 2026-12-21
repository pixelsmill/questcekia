import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

/** Événement de Chrome qui permet d'installer l'appli d'un bouton. */
interface PropositionInstallation extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export type Appareil = 'android' | 'iphone' | 'ordinateur';

export function reconnaitreAppareil(agent: string, pointsTactiles = 0): Appareil {
  // Un iPad récent se présente comme un Mac, mais avec un écran tactile.
  if (/iPad|iPhone|iPod/.test(agent) || (/Macintosh/.test(agent) && pointsTactiles > 1)) {
    return 'iphone';
  }
  return /Android/.test(agent) ? 'android' : 'ordinateur';
}

/** Installation sur l'écran d'accueil. Créé au démarrage : Chrome ne propose qu'une fois. */
@Injectable({ providedIn: 'root' })
export class InstallationService {
  private readonly fenetre = inject(DOCUMENT).defaultView;
  private proposition: PropositionInstallation | null = null;

  readonly appareil = reconnaitreAppareil(
    this.fenetre?.navigator.userAgent ?? '',
    this.fenetre?.navigator.maxTouchPoints,
  );
  readonly peutInstaller = signal(false);
  readonly installee = signal(
    !!this.fenetre?.matchMedia?.('(display-mode: standalone)').matches ||
      (this.fenetre?.navigator as { standalone?: boolean } | undefined)?.standalone === true,
  );

  constructor() {
    this.fenetre?.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.proposition = e as PropositionInstallation;
      this.peutInstaller.set(true);
    });
    this.fenetre?.addEventListener('appinstalled', () => {
      this.oublier();
      this.installee.set(true);
    });
  }

  async installer(): Promise<void> {
    if (!this.proposition) return;
    await this.proposition.prompt();
    await this.proposition.userChoice;
    this.oublier();
  }

  private oublier(): void {
    this.proposition = null;
    this.peutInstaller.set(false);
  }
}
