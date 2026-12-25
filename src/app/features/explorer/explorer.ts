import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { Chess } from 'chess.js';
import { Couleur, Coup, FEN_DEPART, Fleche } from '../../models/echecs.model';
import { Partie } from '../../models/partie.model';
import { AccesService } from '../../services/acces.service';
import { ArbreService } from '../../services/arbre.service';
import { dureeEnClair } from '../../services/enregistrement-fichiers';
import { EnregistreurService } from '../../services/enregistreur.service';
import { FichesService } from '../../services/fiches.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { enFrancais, listeCoups, titreCoup } from '../../services/notation';
import { PartiesService } from '../../services/parties.service';
import { BandeauComponent } from '../../shared/bandeau/bandeau';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

export interface CoupAffiche {
  index: number;
  texte: string;
  actif: boolean;
  /** Premier coup de l'essai : c'est là qu'on quitte la partie. */
  bifurcation: boolean;
  fiche: string | null;
}

@Component({
  selector: 'app-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BandeauComponent, RouterLink, TablerIconComponent, EchiquierComponent],
  templateUrl: './explorer.html',
  styleUrl: './explorer.scss',
  host: { '(document:keydown)': 'onTouche($event)' },
})
export class ExplorerComponent {
  readonly nav = inject(GameNavigationService);
  private readonly fiches = inject(FichesService);
  private readonly parties = inject(PartiesService);
  private readonly arbre = inject(ArbreService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  readonly voix = inject(EnregistreurService);
  /** Montré seulement à qui a ouvert le lien de l'enregistreur. */
  readonly enregistreur = inject(AccesService).enregistreur;
  readonly atelier = inject(AccesService).atelier;
  /** Paul ouvre les parties des autres depuis son atelier : la croix l'y ramène. */
  readonly retourPartie = computed(() =>
    this.atelier() && !this.parties.parties().some((p) => p.id === this.nav.partie()?.id)
      ? '/atelier'
      : '/mes-parties',
  );
  readonly tempsVoix = computed(() => dureeEnClair(this.voix.duree() * 1000));

  /** Coups joués depuis la position affichée, dans les parties en base. */
  readonly coupsJoues = resource({
    params: () => this.nav.position(),
    loader: ({ params }) => this.arbre.coupsDepuis(params),
  });

  /** Coups joués, en clair : « Cf3 », 14 parties. */
  readonly coupsAffiches = computed(() =>
    (this.coupsJoues.hasValue() ? this.coupsJoues.value() : []).map((c) => ({
      ...c,
      texte: enFrancais(c.san),
    })),
  );

  /** En exploration, au bout de la ligne : le coup à suivre quand il n'y en a qu'un. */
  readonly seulCoup = computed(() => {
    const coups = this.coupsAffiches();
    return !this.nav.peutAvancer() && !this.suitPartie() && coups.length === 1 ? coups[0] : null;
  });

  /** Flèches de Paul s'il a une fiche ici, sinon celles des parties, plus épaisses quand plus jouées. */
  readonly fleches = computed<Fleche[]>(() => {
    const fiche = this.fiche();
    if (fiche?.fleches.length && (!this.auDepart() || this.ficheVisible())) return fiche.fleches;
    if (this.suitPartie()) {
      const suite = this.nav.suitePartie();
      return suite ? [{ from: suite.from, to: suite.to, color: this.couleur(), opacite: 0.6 }] : [];
    }
    const coups = this.coupsAffiches();
    const max = Math.max(1, ...coups.map((c) => c.parties));
    return coups.map((c) => ({
      from: c.from,
      to: c.to,
      color: this.couleur(),
      opacite: 0.6,
      epaisseur: 0.35 + 0.9 * (c.parties / max),
    }));
  });
  private readonly liste = viewChild.required<ElementRef<HTMLElement>>('liste');

  readonly fiche = computed(() => this.fiches.pourPosition(this.nav.position()));
  /** Une fiche s'ouvre sur demande, et se referme quand on change de position. */
  readonly ficheOuverte = linkedSignal({ source: this.nav.position, computation: () => false });
  /** Dans une partie, la fiche s'ouvre d'elle-même, sauf au départ : elle cacherait la liste des fiches. */
  readonly ficheVisible = computed(
    () => !!this.fiche() && ((!!this.nav.partie() && !this.auDepart()) || this.ficheOuverte()),
  );

  /** Parties du joueur passées par ici, avec le coup qu'il y a vu jouer. */
  readonly mesPassages = computed(() =>
    this.parties.passeesPar(this.nav.position()).map(({ partie, index }) => ({
      partie,
      index,
      adversaire: partie.camp === 'w' ? partie.noirs : partie.blancs,
      suite: this.raconter(partie.coups[index + 1], partie.camp),
    })),
  );

  /** On suit sa partie : ni exploration libre, ni détour. */
  readonly suitPartie = computed(() => !!this.nav.partie() && this.nav.detour() === null);
  /** Au début de sa partie, avant le premier coup : on propose les fiches qu'elle croise. */
  readonly auDepart = computed(() => this.suitPartie() && this.nav.index() === -1);
  /** Coup par coup, comme dans la liste des fiches. La position de départ est donc en haut. */
  readonly fichesPartie = computed(() => {
    if (!this.auDepart()) return [];
    const depart = this.fiches.pourPosition(FEN_DEPART);
    const croisees = [
      ...(depart ? [{ fiche: depart, index: -1 }] : []),
      ...this.fiches.croisees(this.nav.coups()),
    ];
    const coups = croisees.map((c) => Math.floor(c.index / 2) + 1);
    return [...new Set(coups)].map((coup) => ({
      titre: titreCoup(coup),
      fiches: croisees.filter((_, i) => coups[i] === coup),
    }));
  });
  /** Rien d'autre entre les flèches : le bouton prend toute la place. */
  readonly microSeul = computed(() =>
    this.auDepart() ? !this.ficheOuverte() : !this.fiche() && this.nav.detour() === null,
  );
  /** Une fiche en plus de celle du départ, que toutes les parties ont. */
  readonly croiseUneFiche = computed(() =>
    this.fichesPartie().some((g) => g.fiches.some((c) => c.index >= 0)),
  );
  /** Arrivé par la liste des fiches : un bouton y ramène. */
  readonly depuisListe = signal(false);
  /** Titre de la page pour les lecteurs d'écran : le bandeau ne montre que le logo. */
  readonly titre = computed(() => {
    const partie = this.nav.partie();
    if (!partie) return 'Explorer';
    return this.suitPartie()
      ? `Ta partie contre ${partie.adversaire}`
      : 'Explorer à partir de ta partie';
  });
  /** Numéro du coup où on a quitté la partie. */
  readonly coupDepart = computed(() => Math.floor(((this.nav.detour() ?? -1) + 1) / 2) + 1);

  /** Coups numérotés comme dans la maquette : « 1.Cf3 », « 1…d5 ». */
  readonly ligne = computed<CoupAffiche[]>(() => {
    const premier = this.nav.premierNumero();
    const decalage = this.nav.blancsCommencent() ? 0 : 1;
    return this.nav.coups().map((coup, index) => {
      const demiCoup = index + decalage;
      const numero = premier + Math.floor(demiCoup / 2);
      const blanc = demiCoup % 2 === 0;
      return {
        index,
        texte: `${numero}${blanc ? '.' : '…'}${enFrancais(coup.san)}`,
        actif: index === this.nav.index(),
        bifurcation: this.nav.detour() !== null && index === this.nav.detour()! + 1,
        fiche: this.fiches.pourPosition(coup.fen)?.numero ?? null,
      };
    });
  });

  /** Ce qui vient après la position affichée : « 1… ? » ou « 2. ? ». */
  readonly prochain = computed(() => {
    const premier = this.nav.premierNumero();
    const demiCoup = this.nav.index() + 1 + (this.nav.blancsCommencent() ? 0 : 1);
    const numero = premier + Math.floor(demiCoup / 2);
    return demiCoup % 2 === 0 ? `${numero}. ?` : `${numero}… ?`;
  });

  readonly traitAuxBlancs = computed(() => this.nav.position().split(' ')[1] !== 'b');

  private readonly couleur = computed(() =>
    this.traitAuxBlancs() ? 'var(--rouge)' : 'var(--encre)',
  );
  /** Coup suivant de la partie, proposé à la fin de la fiche. */
  readonly suiteJouee = computed(() =>
    this.nav.suitePartie() ? this.ligne()[this.nav.index() + 1].texte : '',
  );

  readonly question = computed(() =>
    this.traitAuxBlancs() ? 'Tu vas faire quoi ?' : 'Réponse des Noirs',
  );

  readonly dernierCoup = computed(() => {
    const coup = this.nav.dernierCoup();
    return coup ? { from: coup.from, to: coup.to } : null;
  });

  readonly label = computed(() => {
    const coup = this.nav.dernierCoup();
    return coup
      ? `Échiquier, position après ${this.ligne()[this.nav.index()].texte}`
      : 'Échiquier, position de départ';
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const numero = params.get('numero');
      this.depuisListe.set(!!numero);
      if (numero) void this.montrerFiche(numero);
      else this.arriver(params.get('id'));
    });
    // Onglet « Explorer » touché alors qu'on y est déjà : l'adresse ne change pas, on repart quand même.
    this.router.events.pipe(takeUntilDestroyed()).subscribe((e) => {
      if (e instanceof NavigationEnd && e.urlAfterRedirects === '/explorer') this.arriver(null);
    });

    // Garde le coup affiché au milieu de la ligne, même dans une longue partie.
    afterRenderEffect(() => {
      this.nav.position();
      const liste = this.liste().nativeElement;
      const actif = liste.querySelector<HTMLElement>('.coups__coup--actif');
      liste.scrollLeft = actif
        ? actif.offsetLeft - liste.offsetLeft - (liste.clientWidth - actif.offsetWidth) / 2
        : 0;
    });
  }

  /** Depuis le début de la partie, va à une fiche et l'ouvre. */
  lireFiche(index: number): void {
    this.nav.allerAuCoup(index);
    this.ficheOuverte.set(true);
  }

  /** Depuis la fiche, passe à une partie du joueur, sur la même position. */
  ouvrirPartie({ partie, index }: { partie: Partie; index: number }): void {
    this.parties.ouvrir(partie, index);
    void this.router.navigateByUrl(`/mes-parties/${partie.id}`);
  }

  async finirVoix(): Promise<void> {
    await this.voix.terminer();
    void this.router.navigateByUrl(this.atelier() ? '/atelier' : '/enregistrements');
  }

  /** Changer d'écran termine l'enregistrement, et le garde. */
  async quitter(): Promise<boolean> {
    await this.voix.terminer();
    return true;
  }

  avancer(): void {
    const seul = this.seulCoup();
    if (seul) this.jouerCoup(seul);
    else this.nav.suivant();
  }

  jouerCoup({ san }: { san: string }): void {
    const { from, to, promotion, after } = new Chess(this.nav.position()).move(san);
    this.nav.jouer({ san, from, to, promotion, fen: after });
  }

  onCoup(coup: Coup): void {
    this.nav.jouer(coup);
  }

  onTouche(event: KeyboardEvent): void {
    const cible = event.target as HTMLElement | null;
    if (cible?.closest('input, textarea, select')) return;
    if (event.key === 'ArrowLeft') this.nav.precedent();
    if (event.key === 'ArrowRight') this.avancer();
  }

  /** Depuis l'atelier, `?coups=Nf3 d5` ouvre l'Explorer sur une position à raconter. */
  private coupsDemandes(): string {
    const coups = this.route.snapshot.queryParamMap.get('coups') ?? '';
    try {
      this.nav.positionApres(coups);
      return coups;
    } catch {
      return '';
    }
  }

  /** L'adresse dit où on est : une partie, ou l'exploration libre, qui repart du début. */
  private arriver(id: string | null): void {
    if (!id) {
      this.nav.reinitialiser();
      this.ficheOuverte.set(false);
      this.jouerLigne(this.coupsDemandes());
      return;
    }
    if (this.nav.partie()?.id === id) return;
    const partie = this.parties.parties().find((p) => p.id === id);
    if (partie) this.parties.ouvrir(partie);
    else void this.router.navigateByUrl(this.retourPartie());
  }

  /** Depuis la liste des fiches : ses coups sont joués, et elle est ouverte. */
  private async montrerFiche(numero: string): Promise<void> {
    // Une fiche publiée à l'instant n'est peut-être pas encore arrivée sur cet appareil.
    if (!this.fiches.parNumero(numero)) await this.fiches.chargees();
    const fiche = this.fiches.parNumero(numero);
    if (!fiche) {
      void this.router.navigateByUrl('/fiches');
      return;
    }
    this.nav.reinitialiser();
    this.jouerLigne(fiche.coups);
    this.ficheOuverte.set(true);
  }

  private jouerLigne(coups: string): void {
    for (const san of listeCoups(coups)) this.jouerCoup({ san });
  }

  private raconter(coup: Coup | undefined, camp: Couleur): string {
    if (!coup) return '';
    const joueur = coup.fen.split(' ')[1] === 'b' ? 'w' : 'b';
    return `${joueur === camp ? 'Tu as joué' : 'En face :'} ${enFrancais(coup.san)}`;
  }
}
