import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { TablerIconComponent } from '@tabler/icons-angular';
import { Coup } from '../../models/echecs.model';
import { FichesService } from '../../services/fiches.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { PartiesService } from '../../services/parties.service';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

export interface CoupAffiche {
  index: number;
  texte: string;
  actif: boolean;
}

@Component({
  selector: 'app-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIconComponent, EchiquierComponent],
  templateUrl: './explorer.html',
  styleUrl: './explorer.scss',
  host: { '(document:keydown)': 'onTouche($event)' },
})
export class ExplorerComponent {
  readonly nav = inject(GameNavigationService);
  private readonly fiches = inject(FichesService);
  private readonly parties = inject(PartiesService);
  private readonly liste = viewChild.required<ElementRef<HTMLElement>>('liste');

  readonly fiche = computed(() => this.fiches.pourPosition(this.nav.position()));
  /** Une fiche s'ouvre sur demande, et se referme quand on change de position. */
  readonly ficheOuverte = linkedSignal({ source: this.nav.position, computation: () => false });
  readonly vues = computed(
    () =>
      this.parties
        .parties()
        .filter((p) => p.coups.some((c) => this.fiches.pourPosition(c.fen) === this.fiche()))
        .length,
  );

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
        texte: `${numero}${blanc ? '.' : '…'}${this.enFrancais(coup.san)}`,
        actif: index === this.nav.index(),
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

  onCoup(coup: Coup): void {
    this.nav.jouer(coup);
  }

  onTouche(event: KeyboardEvent): void {
    const cible = event.target as HTMLElement | null;
    if (cible?.closest('input, textarea, select')) return;
    if (event.key === 'ArrowLeft') this.nav.precedent();
    if (event.key === 'ArrowRight') this.nav.suivant();
  }

  /** Notation française : C (cavalier), F (fou), T (tour), D (dame), R (roi). */
  private enFrancais(san: string): string {
    const lettres: Record<string, string> = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
    return san.replace(/[NBRQK]/g, (l) => lettres[l]);
  }
}
