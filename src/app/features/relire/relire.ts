import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { Coup } from '../../models/echecs.model';
import { ContenuFiche, Fiche } from '../../models/fiche.model';
import { AtelierService, Bloc, BlocRedit } from '../../services/atelier.service';
import { dureeEnClair } from '../../services/enregistrement-fichiers';
import { EnregistrementsService } from '../../services/enregistrements.service';
import { EnregistreurService } from '../../services/enregistreur.service';
import { FichesService } from '../../services/fiches.service';
import { GameNavigationService } from '../../services/game-navigation.service';
import { ErreurPartage } from '../../services/lichess.service';
import { ligneEnFrancais, listeCoups } from '../../services/notation';
import { clePosition } from '../../services/position';
import { BandeauComponent } from '../../shared/bandeau/bandeau';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

type FichePleine = Fiche & { contenu: ContenuFiche };

/** Redire un bloc : une phrase ou deux. Le service de voix refuse plus d'une minute. */
const BLOC_MAX = 55_000;

/** Relire un brouillon ou corriger une fiche publiée, un bloc à la fois. Rien ne sort sans « Publier ». */
@Component({
  selector: 'app-relire',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BandeauComponent, EchiquierComponent, RouterLink, TablerIconComponent],
  templateUrl: './relire.html',
  styleUrl: './relire.scss',
})
export class RelireComponent {
  private readonly atelier = inject(AtelierService);
  private readonly fiches = inject(FichesService);
  private readonly nav = inject(GameNavigationService);
  private readonly stock = inject(EnregistrementsService);
  private readonly router = inject(Router);
  readonly voix = inject(EnregistreurService);

  readonly brouillon = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly numero = inject(ActivatedRoute).snapshot.paramMap.get('numero');

  readonly fiche = signal<FichePleine | null>(null);
  readonly doute = signal('');
  readonly extrait = signal('');
  readonly erreur = signal('');
  readonly enCours = signal(false);
  readonly modifiee = signal(false);
  /** Bloc ouvert au clavier. */
  readonly ecrit = signal<Bloc | null>(null);
  /** Bloc que Paul est en train de redire, puis que l'IA met au propre. */
  readonly redit = signal<Bloc | null>(null);
  readonly attente = signal(false);
  readonly propose = signal<(BlocRedit & { bloc: Bloc }) | null>(null);

  readonly temps = computed(() => dureeEnClair(this.voix.duree() * 1000));
  readonly fen = computed(() => `${this.fiche()?.position} 0 1`);
  readonly ligne = computed(
    () => ligneEnFrancais(this.fiche()?.coups ?? '') || 'Position de départ',
  );
  /** Une fiche existe déjà sur cette position : publier la remplace. */
  readonly remplace = computed(() => {
    const fiche = this.fiche();
    return this.brouillon && fiche ? this.fiches.pourPosition(fiche.position) : null;
  });
  readonly peutRevenir = computed(() => this.fiches.aUneVersionAvant(this.numero ?? ''));

  readonly blocs = computed(() => {
    const f = this.fiche();
    if (!f) return [];
    const { reflexe, comprendre, fin } = f.contenu;
    return [
      { id: 'titre' as Bloc, nom: 'Titre', phrases: [f.titre] },
      { id: 'reflexe' as Bloc, nom: 'Le réflexe', phrases: [reflexe] },
      { id: 'comprendre' as Bloc, nom: 'Comprendre', phrases: comprendre },
      { id: 'fin' as Bloc, nom: fin.titre || 'Le mot de la fin', phrases: [fin.texte] },
    ];
  });

  constructor() {
    void this.ouvrir();
  }

  texte(bloc: Bloc): string {
    return this.blocs()
      .find((b) => b.id === bloc)!
      .phrases.join('\n');
  }

  ecrire(bloc: Bloc, texte: string, titre = ''): void {
    this.changer((f) => {
      const propre = texte.trim();
      if (bloc === 'titre') return { ...f, titre: propre };
      const contenu = { ...f.contenu };
      if (bloc === 'reflexe') contenu.reflexe = propre;
      if (bloc === 'comprendre') {
        contenu.comprendre = propre
          .split('\n')
          .map((p) => p.trim())
          .filter(Boolean);
      }
      if (bloc === 'fin') contenu.fin = { titre: titre.trim(), texte: propre };
      return { ...f, contenu };
    });
    this.ecrit.set(null);
  }

  valider(event: Event, bloc: Bloc): void {
    event.preventDefault();
    const saisie = new FormData(event.target as HTMLFormElement);
    this.ecrire(bloc, String(saisie.get('texte') ?? ''), String(saisie.get('titre') ?? ''));
  }

  async commencerRedire(bloc: Bloc): Promise<void> {
    this.erreur.set('');
    this.propose.set(null);
    this.ecrit.set(null);
    this.redit.set(bloc);
    await this.voix.commencer({ max: BLOC_MAX, bloc: true });
    if (this.voix.etat() !== 'actif') this.redit.set(null);
  }

  async finirRedire(): Promise<void> {
    const bloc = this.redit();
    const fiche = this.fiche();
    const e = await this.voix.terminer();
    if (!bloc || !fiche || !e) {
      this.redit.set(null);
      return;
    }
    this.attente.set(true);
    await this.tenter(async () => {
      const rendu = await this.atelier.redire(fiche, bloc, await this.stock.voix(e));
      this.propose.set({ ...rendu, bloc });
      await this.stock.effacer(e);
    });
    this.attente.set(false);
    this.redit.set(null);
  }

  garderNouveau(): void {
    const p = this.propose();
    if (p) this.ecrire(p.bloc, p.texte, p.titre);
    this.propose.set(null);
  }

  /** Dans un brouillon, Paul corrige la position en jouant sur l'échiquier. */
  jouer({ san }: Coup): void {
    this.poser([...listeCoups(this.fiche()!.coups), san]);
  }

  reculer(): void {
    this.poser(listeCoups(this.fiche()!.coups).slice(0, -1));
  }

  async publier(): Promise<void> {
    const fiche = this.fiche();
    if (!fiche) return;
    const remplace = this.remplace();
    if (remplace && !remplace.essai) {
      if (!confirm(`Remplacer la fiche #${remplace.numero}, « ${remplace.titre} » ?`)) return;
    }
    await this.occupe(async () => {
      const numero = remplace?.numero ?? fiche.numero;
      const publiee = await this.atelier.publier({ ...fiche, numero }, this.brouillon ?? undefined);
      this.modifiee.set(false);
      await this.router.navigateByUrl(`/fiches/${publiee}`);
    });
  }

  async jeter(): Promise<void> {
    if (!confirm('Jeter ce brouillon ? La voix reste gardée.')) return;
    await this.occupe(async () => {
      await this.atelier.jeter(this.brouillon!);
      this.modifiee.set(false);
      await this.router.navigateByUrl('/atelier');
    });
  }

  async retirer(): Promise<void> {
    if (!confirm('Retirer cette fiche ? Les joueurs ne la verront plus. Tu pourras la remettre.')) {
      return;
    }
    await this.occupe(async () => {
      await this.atelier.retirer(this.fiche()!, true);
      this.modifiee.set(false);
      await this.router.navigateByUrl('/atelier');
    });
  }

  async revenir(): Promise<void> {
    if (!confirm("Remettre la version d'avant ? Les joueurs la verront tout de suite.")) return;
    await this.occupe(async () => {
      await this.atelier.revenir(this.numero!);
      this.modifiee.set(false);
      await this.router.navigateByUrl(`/fiches/${this.numero}`);
    });
  }

  async quitter(): Promise<boolean> {
    if (this.modifiee() && !confirm('Partir sans publier ? Tes corrections seront perdues.')) {
      return false;
    }
    const e = await this.voix.terminer();
    if (e?.bloc) await this.stock.effacer(e).catch(() => undefined);
    return true;
  }

  private async ouvrir(): Promise<void> {
    await this.tenter(async () => {
      if (this.brouillon) {
        if (!this.atelier.contenu()) await this.atelier.lire();
        const b = this.atelier.contenu()?.brouillons.find((x) => x.id === this.brouillon);
        if (b) {
          const { titre, coups, position, fleches, contenu } = b;
          this.fiche.set({ numero: '', titre, coups, position, fleches, contenu });
          this.doute.set(b.doute);
          this.extrait.set(b.extrait);
        }
      } else {
        await this.fiches.chargees();
        const f = this.fiches.parNumero(this.numero ?? '');
        if (f) {
          const vide = { reflexe: '', comprendre: [], fin: { titre: '', texte: '' } };
          this.fiche.set({ ...f, contenu: f.contenu ?? vide });
        }
      }
      if (!this.fiche()) await this.router.navigateByUrl('/atelier');
    });
  }

  private poser(coups: string[]): void {
    const ligne = coups.join(' ');
    const position = clePosition(this.nav.positionApres(ligne));
    // Les flèches étaient pour l'autre position.
    this.changer((f) => ({ ...f, coups: ligne, position, fleches: [] }));
  }

  private changer(f: (fiche: FichePleine) => FichePleine): void {
    this.fiche.update((fiche) => fiche && f(fiche));
    this.modifiee.set(true);
  }

  private async occupe(action: () => Promise<void>): Promise<void> {
    this.enCours.set(true);
    await this.tenter(action);
    this.enCours.set(false);
  }

  private async tenter(action: () => Promise<void>): Promise<void> {
    this.erreur.set('');
    try {
      await action();
    } catch (e) {
      this.erreur.set(
        e instanceof ErreurPartage ? e.message : 'Quelque chose a raté. Réessaie dans un instant.',
      );
    }
  }
}
