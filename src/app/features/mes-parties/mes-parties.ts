import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { Couleur, FEN_DEPART } from '../../models/echecs.model';
import { Partie, PartieRecue } from '../../models/partie.model';
import { FicheCroisee, FichesService, Rencontre } from '../../services/fiches.service';
import { ErreurPartage, LichessService } from '../../services/lichess.service';
import { CodeRefuse, PartageService } from '../../services/partage.service';
import { PartiesService } from '../../services/parties.service';
import { EchiquierComponent } from '../../shared/echiquier/echiquier';

@Component({
  selector: 'app-mes-parties',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIconComponent, EchiquierComponent],
  templateUrl: './mes-parties.html',
  styleUrl: './mes-parties.scss',
})
export class MesPartiesComponent {
  private readonly lichess = inject(LichessService);
  private readonly parties = inject(PartiesService);
  private readonly partage = inject(PartageService);
  private readonly fiches = inject(FichesService);
  private readonly router = inject(Router);

  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('lien');
  private readonly question = viewChild<ElementRef<HTMLElement>>('question');

  readonly peutColler = !!globalThis.navigator?.clipboard?.readText;
  readonly ouvert = signal(false);
  readonly enCours = signal(false);
  readonly erreur = signal('');
  /** Partie reçue, en attente de « Tu jouais qui ? ». */
  readonly aConfirmer = signal<PartieRecue | null>(null);
  /** Partie gardée, en attente du code du club pour rejoindre l'arbre. */
  readonly aCoder = signal<Partie | null>(null);
  /** Souci sur une partie de la liste, hors du panneau de partage. */
  readonly souci = signal('');

  readonly lignes = computed(() =>
    this.parties.parties().map((partie) => {
      const rencontre = this.fiches.rencontre(partie.coups);
      return {
        partie,
        fen: partie.coups[rencontre.index]?.fen ?? FEN_DEPART,
        adversaire: partie.camp === 'w' ? partie.noirs : partie.blancs,
        perdu: partie.resultat === (partie.camp === 'w' ? '0-1' : '1-0'),
        meta: `Lichess · ${this.dateCourte(partie.date)} · ${Math.ceil(partie.coups.length / 2)} coups`,
        note: this.note(rencontre),
        fiches: rencontre.fiches,
        rejoint: this.concerne(rencontre),
      };
    }),
  );

  constructor() {
    this.recevoirPartage();

    // Amène le curseur sur ce qu'il faut remplir ou choisir.
    afterRenderEffect(() => {
      (this.question() ?? this.champ())?.nativeElement.focus();
    });
  }

  basculer(): void {
    this.ouvert.update((o) => !o);
    this.erreur.set('');
    this.aConfirmer.set(null);
    this.aCoder.set(null);
    this.souci.set('');
  }

  envoyer(event: Event, texte: string): void {
    event.preventDefault();
    void this.lire(texte);
  }

  /**
   * Arrivée par le menu de partage du téléphone (`share_target` du manifeste) : Lichess y envoie
   * le lien de la partie ou son PGN, qui contient ce lien.
   */
  private recevoirPartage(): void {
    const recu = inject(ActivatedRoute).snapshot.queryParamMap;
    const texte = ['url', 'text', 'title'].map((cle) => recu.get(cle) ?? '').join('\n');
    if (!texte.trim()) return;
    // Recharger la page ne doit pas repartager la partie.
    inject(Location).replaceState('/mes-parties');
    this.ouvert.set(true);
    void this.lire(texte);
  }

  /** Un seul geste pour ce que Lichess vient de copier : surtout utile sur iPhone. */
  async coller(): Promise<void> {
    this.erreur.set('');
    let texte = '';
    try {
      texte = await navigator.clipboard.readText();
    } catch {
      this.erreur.set("Ton téléphone n'a pas voulu. Colle ta partie dans la case.");
      return;
    }
    await this.lire(texte);
  }

  private async lire(texte: string): Promise<void> {
    if (this.enCours()) return;
    this.erreur.set('');
    this.enCours.set(true);
    try {
      const partie = await this.lichess.lirePartie(texte);
      // Panneau refermé pendant l'attente : le joueur a changé d'avis.
      if (!this.ouvert()) return;
      const camp = this.parties.campConnu(partie);
      if (camp) this.garder(partie, camp);
      else this.aConfirmer.set(partie);
    } catch (e) {
      this.erreur.set(this.message(e));
    } finally {
      this.enCours.set(false);
    }
  }

  choisir(camp: Couleur): void {
    const partie = this.aConfirmer();
    if (partie) this.garder(partie, camp);
  }

  /** Le joueur donne le code du club, une seule fois. */
  async envoyerCode(event: Event, code: string): Promise<void> {
    event.preventDefault();
    const partie = this.aCoder();
    if (!partie || this.enCours()) return;
    this.erreur.set('');
    this.enCours.set(true);
    try {
      this.parties.noterEnBase(partie.id, await this.partage.enregistrer(partie, code));
      if (this.aCoder() === partie) this.terminer(partie);
    } catch (e) {
      this.erreur.set(this.message(e));
    } finally {
      this.enCours.set(false);
    }
  }

  /** Ferme le panneau ; une partie qui croise une fiche s'ouvre tout de suite dessus. */
  terminer(partie: Partie): void {
    this.ouvert.set(false);
    this.aCoder.set(null);
    this.erreur.set('');
    if (this.fiches.rencontre(partie.coups).fiches.length) this.ouvrir(partie);
  }

  /** Depuis la liste : ajoute à l'arbre une partie qui n'y est pas encore. */
  rejoindre(partie: Partie): void {
    this.souci.set('');
    if (this.partage.aUnCode()) void this.enregistrer(partie);
    else this.demanderCode(partie);
  }

  ouvrir(partie: Partie, croisee?: FicheCroisee): void {
    this.parties.ouvrir(partie, croisee?.index);
    void this.router.navigateByUrl(`/mes-parties/${partie.id}`);
  }

  async retirer(partie: Partie): Promise<void> {
    this.souci.set('');
    try {
      if (partie.enBase) await this.partage.retirer(partie.enBase);
      this.parties.retirer(partie.id);
    } catch (e) {
      this.souci.set(`La partie n'est pas retirée. ${this.message(e)}`);
    }
  }

  private garder(recue: PartieRecue, camp: Couleur): void {
    const partie = this.parties.ajouter(recue, camp);
    this.aConfirmer.set(null);
    const attend = !partie.enBase && this.concerne(this.fiches.rencontre(partie.coups));
    if (attend && !this.partage.aUnCode()) {
      this.demanderCode(partie);
      return;
    }
    // En arrière-plan : le joueur lit sa fiche sans attendre.
    if (attend) void this.enregistrer(partie);
    this.terminer(partie);
  }

  private async enregistrer(partie: Partie): Promise<void> {
    try {
      this.parties.noterEnBase(partie.id, await this.partage.enregistrer(partie));
    } catch (e) {
      if (e instanceof CodeRefuse) this.demanderCode(partie);
      this.souci.set(this.message(e));
    }
  }

  private demanderCode(partie: Partie): void {
    this.ouvert.set(true);
    this.aCoder.set(partie);
  }

  /** Seules les parties qui parlent de la KIA rejoignent l'arbre du club. */
  private concerne({ fiches, kia }: Rencontre): boolean {
    return kia || fiches.length > 0;
  }

  private message(e: unknown): string {
    return e instanceof ErreurPartage ? e.message : 'Ça a raté. Réessaie dans un instant.';
  }

  private note({ fiches, kia }: Rencontre): string {
    if (fiches.length > 1) return `${fiches.length} fiches à lire dans ta partie`;
    if (fiches.length) return 'Une fiche à lire dans ta partie';
    if (kia) return "C'est bien une KIA, mais il n'y a pas encore de fiche par ici";
    return "Pas de KIA dans cette partie : elle ne rejoint pas l'arbre du club";
  }

  private dateCourte(date: string): string {
    const jour = new Date(`${date}T12:00:00`);
    if (Number.isNaN(jour.getTime())) return 'date inconnue';
    const annee = jour.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
    return jour.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: annee });
  }
}
