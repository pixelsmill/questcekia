import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { AccesService } from '../../services/acces.service';
import { AtelierService, PartieAtelier, VoixRecue } from '../../services/atelier.service';
import { ChessService } from '../../services/chess.service';
import { dureeEnClair } from '../../services/enregistrement-fichiers';
import { FichesService } from '../../services/fiches.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ErreurPartage } from '../../services/lichess.service';
import { ligneEnFrancais } from '../../services/notation';
import { dateCourte } from '../../services/partie-texte';
import { PartiesService } from '../../services/parties.service';
import { BandeauComponent } from '../../shared/bandeau/bandeau';

const ETATS: Record<VoixRecue['etat'], string> = {
  recue: 'Reçue, pas encore triée',
  enCours: "On écoute et on trie. Tu peux fermer l'appli.",
  prete: '',
  erreur: '',
};
/** Pendant un tri, on regarde régulièrement où il en est. */
const RYTHME = 8000;

/** La page de Paul : ce qu'il a à relire et à raconter. */
@Component({
  selector: 'app-atelier',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BandeauComponent, RouterLink, TablerIconComponent],
  templateUrl: './atelier.html',
  styleUrl: './atelier.scss',
})
export class AtelierComponent {
  readonly service = inject(AtelierService);
  private readonly fiches = inject(FichesService);
  private readonly parties = inject(PartiesService);
  private readonly chess = inject(ChessService);
  private readonly nav = inject(GameNavigationService);
  private readonly router = inject(Router);

  readonly erreur = signal('');
  readonly retirees = this.fiches.retirees;

  readonly brouillons = computed(() =>
    (this.service.contenu()?.brouillons ?? []).map((b) => ({
      ...b,
      ligne: ligneEnFrancais(b.coups) || 'Position de départ',
    })),
  );
  readonly voix = computed(() =>
    (this.service.contenu()?.voix ?? []).map((v) => ({
      ...v,
      // « 2026-12-25T10-00-00-000Z » : l'heure du téléphone, notée au début.
      quand: new Date(v.id.replace(/T(\d+)-(\d+)-(\d+)-(\d+)Z/, 'T$1:$2:$3.$4Z')).toLocaleString(
        'fr-FR',
        {
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit',
        },
      ),
      temps: dureeEnClair(v.duree),
      message:
        v.erreur ||
        ETATS[v.etat] ||
        (v.fiches
          ? `${v.fiches} fiche${v.fiches > 1 ? 's' : ''} proposée${v.fiches > 1 ? 's' : ''}`
          : "Pas de conseil sur une position précise : aucune fiche n'en sort."),
      aRelancer: v.etat === 'erreur' || v.etat === 'recue',
    })),
  );
  readonly aRaconter = computed(() =>
    (this.service.contenu()?.parties ?? []).map((p) => ({
      ...p,
      quand: dateCourte(p.date),
    })),
  );
  /** Seulement celles qui n'ont pas de fiche, ou une fiche d'essai. */
  readonly positions = computed(() =>
    (this.service.contenu()?.positions ?? [])
      .filter(({ coups }) => {
        const fiche = this.fiches.pourPosition(this.nav.positionApres(coups));
        return !fiche || fiche.essai;
      })
      .slice(0, 8)
      .map((p) => ({ ...p, ligne: ligneEnFrancais(p.coups) })),
  );

  constructor() {
    // Lien ouvert à l'instant ou oublié depuis : sans droit, rien à voir ici.
    if (!inject(AccesService).atelier()) {
      void this.router.navigateByUrl('/');
      return;
    }
    void this.rafraichir();
    const horloge = setInterval(() => {
      if (this.service.contenu()?.voix.some((v) => v.etat === 'enCours')) {
        void this.service.lire().catch(() => undefined);
      }
    }, RYTHME);
    inject(DestroyRef).onDestroy(() => clearInterval(horloge));
  }

  async rafraichir(): Promise<void> {
    this.erreur.set('');
    await this.tenter(async () => {
      await this.service.lire();
      await this.service.envoyerVoix();
    });
  }

  relancer(id: string): void {
    this.service.contenu.update(
      (c) =>
        c && {
          ...c,
          voix: c.voix.map((v) => (v.id === id ? { ...v, etat: 'enCours', erreur: '' } : v)),
        },
    );
    void this.service.trier(id);
  }

  async effacer(id: string): Promise<void> {
    if (!confirm('Effacer cette voix et son texte ? Les fiches publiées restent.')) return;
    await this.tenter(async () => {
      await this.service.effacer(id);
      await this.service.lire();
    });
  }

  async ouvrirPartie(p: PartieAtelier): Promise<void> {
    const lue = await this.chess.chargerPgn(p.pgn);
    if (!lue) {
      this.erreur.set('Cette partie est illisible.');
      return;
    }
    this.parties.ouvrir({ ...p, coups: lue.coups });
    void this.router.navigateByUrl(`/mes-parties/${p.id}`);
  }

  async retablir(numero: string): Promise<void> {
    const fiche = this.retirees().find((f) => f.numero === numero);
    if (fiche) await this.tenter(() => this.service.retirer(fiche, false));
  }

  private async tenter(action: () => Promise<void>): Promise<void> {
    try {
      await action();
    } catch (e) {
      this.erreur.set(
        e instanceof ErreurPartage ? e.message : 'Quelque chose a raté. Réessaie dans un instant.',
      );
    }
  }
}
