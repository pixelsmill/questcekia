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
import { Router } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { Couleur, FEN_DEPART } from '../../models/echecs.model';
import { Partie, PartieRecue } from '../../models/partie.model';
import { FichesService, Rencontre } from '../../services/fiches.service';
import { ErreurPartage, LichessService } from '../../services/lichess.service';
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
  private readonly fiches = inject(FichesService);
  private readonly router = inject(Router);

  private readonly champ = viewChild<ElementRef<HTMLInputElement>>('lien');
  private readonly question = viewChild<ElementRef<HTMLElement>>('question');

  readonly ouvert = signal(false);
  readonly enCours = signal(false);
  readonly erreur = signal('');
  /** Partie reçue, en attente de « Tu jouais qui ? ». */
  readonly aConfirmer = signal<PartieRecue | null>(null);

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
        fiche: !!rencontre.fiche?.contenu,
      };
    }),
  );

  constructor() {
    // Amène le curseur sur ce qu'il faut remplir ou choisir.
    afterRenderEffect(() => {
      (this.question() ?? this.champ())?.nativeElement.focus();
    });
  }

  basculer(): void {
    this.ouvert.update((o) => !o);
    this.erreur.set('');
    this.aConfirmer.set(null);
  }

  async envoyer(event: Event, texte: string): Promise<void> {
    event.preventDefault();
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
      this.erreur.set(
        e instanceof ErreurPartage ? e.message : 'Ça a raté. Réessaie dans un instant.',
      );
    } finally {
      this.enCours.set(false);
    }
  }

  choisir(camp: Couleur): void {
    const partie = this.aConfirmer();
    if (partie) this.garder(partie, camp);
  }

  ouvrir(partie: Partie): void {
    this.parties.ouvrir(partie);
    void this.router.navigateByUrl('/explorer');
  }

  retirer(partie: Partie): void {
    this.parties.retirer(partie.id);
  }

  /** Une partie qui croise une fiche s'ouvre tout de suite dessus. */
  private garder(recue: PartieRecue, camp: Couleur): void {
    const partie = this.parties.ajouter(recue, camp);
    this.aConfirmer.set(null);
    this.ouvert.set(false);
    if (this.fiches.rencontre(partie.coups).fiche) this.ouvrir(partie);
  }

  private note({ fiche, kia }: Rencontre): string {
    if (fiche?.contenu) return `Passe par la fiche ${fiche.numero}, ${fiche.titre}`;
    if (fiche) return `Passe par la fiche ${fiche.numero}, que Paul n'a pas encore racontée`;
    if (kia) return "C'est bien une KIA, mais Paul n'a pas encore de fiche par ici";
    return 'Pas de KIA dans cette partie';
  }

  private dateCourte(date: string): string {
    const jour = new Date(`${date}T12:00:00`);
    if (Number.isNaN(jour.getTime())) return 'date inconnue';
    const annee = jour.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
    return jour.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: annee });
  }
}
