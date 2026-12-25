import { DOCUMENT, Injectable, effect, inject, signal, untracked } from '@angular/core';
import { AccesService } from './acces.service';
import { EnregistrementsService, Enregistrement } from './enregistrements.service';
import { GameNavigationService } from './game-navigation.service';

/** Suffisant pour la voix : environ 2,5 Mo pour 10 minutes. */
const DEBIT = 32_000;
/** Un morceau écrit toutes les deux secondes : au pire, c'est ce qu'on perd. */
const MORCEAU = 2000;
const FORMATS = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];

/**
 * Enregistre la voix et, en même temps, ce que montre l'échiquier.
 * La position affichée n'est qu'un repère : celui qui parle peut être plusieurs coups plus loin.
 */
@Injectable({ providedIn: 'root' })
export class EnregistreurService {
  private readonly nav = inject(GameNavigationService);
  private readonly stock = inject(EnregistrementsService);
  private readonly document = inject(DOCUMENT);
  private readonly acces = inject(AccesService);

  private readonly _etat = signal<'repos' | 'demande' | 'actif'>('repos');
  readonly etat = this._etat.asReadonly();
  /** En secondes. */
  readonly duree = signal(0);
  readonly erreur = signal('');

  private enCours: Enregistrement | null = null;
  private micro: MediaRecorder | null = null;
  private depart = 0;
  private ecritures: Promise<void> = Promise.resolve();
  private termine: Promise<Enregistrement | null> = Promise.resolve(null);
  private veille: WakeLockSentinel | null = null;

  constructor() {
    effect(() => {
      this.nav.position();
      this.nav.detour();
      if (this._etat() === 'actif') untracked(() => this.noter());
    });
    this.document.addEventListener('visibilitychange', () => {
      if (!this.enCours) return;
      const visible = this.document.visibilityState === 'visible';
      this.noter(visible ? "retour dans l'appli" : 'appli quittée ou écran éteint');
      if (visible) void this.garderAllume();
    });
  }

  /** `max` : durée au bout de laquelle l'enregistrement s'arrête, et se garde. */
  async commencer({ max = this.max(), bloc = false } = {}): Promise<void> {
    if (this._etat() !== 'repos') return;
    this.erreur.set('');
    this._etat.set('demande');
    let flux: MediaStream | undefined;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = FORMATS.find((f) => MediaRecorder.isTypeSupported(f));
      this.demarrer(
        flux,
        new MediaRecorder(flux, { mimeType: type, audioBitsPerSecond: DEBIT }),
        max,
        bloc,
      );
    } catch (e) {
      flux?.getTracks().forEach((piste) => piste.stop());
      this.enCours = null;
      this._etat.set('repos');
      this.erreur.set(
        (e as Error).name === 'NotAllowedError'
          ? 'Le micro est bloqué. Autorise-le dans les réglages du navigateur, puis réessaie.'
          : 'Impossible de démarrer le micro sur cet appareil.',
      );
    }
  }

  /** Rend la main une fois tout écrit sur le téléphone. */
  async terminer(): Promise<Enregistrement | null> {
    if (this.micro?.state === 'recording') this.micro.stop();
    const e = await this.termine;
    this.termine = Promise.resolve(null);
    return e;
  }

  private demarrer(flux: MediaStream, micro: MediaRecorder, max: number, bloc: boolean): void {
    const partie = this.nav.partie();
    const debut = new Date().toISOString();
    const e: Enregistrement = {
      id: debut,
      debut,
      type: micro.mimeType,
      duree: 0,
      partie: partie?.id ?? null,
      titre: partie ? `Partie contre ${partie.adversaire}` : 'Explorer',
      journal: [],
      ...(bloc ? { bloc } : this.acces.atelier() ? { atelier: true } : {}),
    };
    let n = 0;
    micro.ondataavailable = ({ data }) => {
      e.duree = this.temps();
      if (data.size) this.ecrire(e, { n: n++, voix: data });
    };
    // Aussi quand le téléphone reprend le micro de lui-même : ce qui est dit est gardé.
    this.termine = new Promise((ok) => {
      micro.onstop = async () => {
        clearInterval(horloge);
        flux.getTracks().forEach((piste) => piste.stop());
        e.duree = this.temps();
        this.ecrire(e);
        this.enCours = this.micro = null;
        await this.ecritures;
        void this.veille?.release().catch(() => undefined);
        this.veille = null;
        this._etat.set('repos');
        ok(e);
      };
    });
    for (const piste of flux.getAudioTracks()) {
      piste.onmute = () => this.noter('micro coupé par le téléphone');
      piste.onunmute = () => this.noter('micro revenu');
    }
    micro.start(MORCEAU);
    this.depart = performance.now();
    this.duree.set(0);
    const horloge = setInterval(() => {
      this.duree.set(Math.floor(this.temps() / 1000));
      if (this.temps() > max && micro.state === 'recording') micro.stop();
    }, 250);
    this.micro = micro;
    this.enCours = e;
    this._etat.set('actif');
    void this.garderAllume();
    // Demande au navigateur de ne pas faire le ménage tout seul.
    void navigator.storage?.persist?.().catch(() => false);
  }

  /** Le service qui convertit la voix en texte s'arrête à vingt minutes. */
  private max(): number {
    return this.acces.atelier() ? 19.5 * 60_000 : Infinity;
  }

  private temps(): number {
    return Math.round(performance.now() - this.depart);
  }

  private noter(incident?: string): void {
    const e = this.enCours;
    if (!e) return;
    const coups = this.nav.coups().slice(0, this.nav.index() + 1);
    e.journal.push({
      t: this.temps(),
      fen: this.nav.position(),
      coups: coups.map((c) => c.san).join(' '),
      essai: this.nav.detour() !== null,
      ...(incident ? { incident } : {}),
    });
    this.ecrire(e);
  }

  /** À la file, pour que les morceaux et le journal soient toujours à jour ensemble. */
  private ecrire(e: Enregistrement, morceau?: { n: number; voix: Blob }): void {
    const copie = structuredClone(e);
    this.ecritures = this.ecritures
      .then(() => this.stock.garder(copie, morceau))
      .catch(() =>
        this.erreur.set("Le téléphone n'arrive plus à garder la voix. Vérifie la place libre."),
      );
  }

  private async garderAllume(): Promise<void> {
    try {
      this.veille = await navigator.wakeLock.request('screen');
    } catch {
      // Pas possible sur cet appareil : l'écran peut s'éteindre, le journal le notera.
    }
  }
}
