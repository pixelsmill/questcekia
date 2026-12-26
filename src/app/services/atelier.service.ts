import { Injectable, inject, signal } from '@angular/core';
import { Fiche } from '../models/fiche.model';
import { PartieRecue } from '../models/partie.model';
import { Couleur } from '../models/echecs.model';
import { AccesService } from './acces.service';
import { Enregistrement, EnregistrementsService } from './enregistrements.service';
import { FichesService } from './fiches.service';
import { AccesRefuse, appelerFonction } from './fonctions';
import { ErreurPartage } from './lichess.service';

export interface VoixRecue {
  id: string;
  duree: number;
  etat: 'recue' | 'enCours' | 'prete' | 'erreur';
  erreur: string;
  fiches: number;
  aCote: string[];
}
export interface Brouillon extends Omit<Fiche, 'numero' | 'contenu'> {
  id: string;
  contenu: NonNullable<Fiche['contenu']>;
  doute: string;
  extrait: string;
}
export type PartieAtelier = Omit<PartieRecue, 'coups'> & {
  camp: Couleur;
  pgn: string;
  commentee: boolean;
};
export interface Atelier {
  voix: VoixRecue[];
  brouillons: Brouillon[];
  parties: PartieAtelier[];
  positions: { coups: string; parties: number }[];
}
export type Bloc = 'titre' | 'reflexe' | 'comprendre' | 'fin';
export interface BlocRedit {
  dit: string;
  texte: string;
  titre: string;
  doute: string;
}

/** Le tri d'une longue séance prend plusieurs minutes. */
const PATIENCE = 545_000;

/** Ce que Paul fait avec le serveur. C'est lui qui vérifie le droit : ici, on ne fait que demander. */
@Injectable({ providedIn: 'root' })
export class AtelierService {
  private readonly acces = inject(AccesService);
  private readonly stock = inject(EnregistrementsService);
  private readonly fiches = inject(FichesService);

  readonly contenu = signal<Atelier | null>(null);
  /** Voix pas encore arrivées au serveur. */
  readonly enAttente = signal(0);
  private envoi: Promise<void> | null = null;

  async lire(): Promise<void> {
    this.contenu.set(await this.agir<Atelier>('lire'));
  }

  /**
   * Envoie les voix gardées sur le téléphone, puis lance leur tri.
   * Chacune n'est effacée d'ici qu'une fois rangée par le serveur.
   */
  envoyerVoix(): Promise<void> {
    this.envoi ??= this.toutEnvoyer().finally(() => (this.envoi = null));
    return this.envoi;
  }

  /** Le serveur note l'état lui-même : une réponse perdue en route n'est pas un échec. */
  async trier(id: string): Promise<void> {
    await this.appeler('traiterVoix', { id }, PATIENCE).catch(() => undefined);
    await this.lire().catch(() => undefined);
  }

  async redire(fiche: Fiche, bloc: Bloc, voix: Blob): Promise<BlocRedit> {
    const type = voix.type.split(';')[0];
    return this.appeler('redireBloc', { fiche, bloc, type, audio: await enBase64(voix) }, 125_000);
  }

  async publier(fiche: Fiche, brouillon?: string): Promise<string> {
    const { numero } = await this.agir<{ numero: string }>('publier', { fiche, brouillon });
    await this.fiches.recharger();
    return numero;
  }

  async retirer(fiche: Fiche, retiree: boolean): Promise<void> {
    await this.agir('retirer', { fiche, retiree });
    await this.fiches.recharger();
  }

  async revenir(numero: string): Promise<void> {
    await this.agir('revenir', { numero });
    await this.fiches.recharger();
  }

  jeter(id: string): Promise<void> {
    return this.agir('jeter', { id });
  }

  effacer(id: string): Promise<void> {
    return this.agir('effacer', { id });
  }

  private async toutEnvoyer(): Promise<void> {
    const attente = (await this.stock.tous()).filter((e) => e.atelier);
    this.enAttente.set(attente.length);
    for (const e of attente) {
      const id = await this.envoyer(e);
      await this.stock.effacer(e);
      this.enAttente.update((n) => n - 1);
      void this.trier(id);
    }
  }

  private async envoyer(e: Enregistrement): Promise<string> {
    const { id } = await this.appeler<{ id: string }>(
      'envoyerVoix',
      {
        id: e.id.replace(/[:.]/g, '-'),
        audio: await enBase64(await this.stock.voix(e)),
        type: e.type.split(';')[0],
        duree: e.duree,
        partie: e.partie,
        journal: e.journal.map(({ t, coups, essai, incident }) => ({ t, coups, essai, incident })),
      },
      125_000,
    );
    return id;
  }

  private agir<T = void>(action: string, donnees = {}): Promise<T> {
    return this.appeler('atelier', { action, ...donnees });
  }

  private async appeler<T>(nom: string, donnees: object, timeout?: number): Promise<T> {
    try {
      return await appelerFonction<T>(nom, { cle: this.acces.code(), ...donnees }, { timeout });
    } catch (e) {
      if (e instanceof AccesRefuse) {
        throw new ErreurPartage("L'atelier n'est pas encore ouvert sur le serveur.");
      }
      throw e;
    }
  }
}

function enBase64(voix: Blob): Promise<string> {
  return new Promise((ok, rate) => {
    const lecteur = new FileReader();
    lecteur.onload = () => ok((lecteur.result as string).split(',')[1] ?? '');
    lecteur.onerror = () => rate(lecteur.error);
    lecteur.readAsDataURL(voix);
  });
}
