import { Injectable } from '@angular/core';

/** Une ligne du journal de l'échiquier : ce qui était affiché, et depuis quand. */
export interface Repere {
  /** Millisecondes depuis le début de la voix. */
  t: number;
  fen: string;
  /** Tous les coups depuis le départ, jusqu'à la position affichée. */
  coups: string;
  /** Un essai à côté de la partie ouverte. */
  essai: boolean;
  /** Micro coupé, écran éteint… : la voix peut avoir un trou ici. */
  incident?: string;
}

export interface Enregistrement {
  id: string;
  debut: string;
  /** Format choisi par le téléphone. */
  type: string;
  duree: number;
  /** Identifiant Lichess de la partie ouverte au début, sinon null. */
  partie: string | null;
  titre: string;
  journal: Repere[];
  /** À envoyer au serveur, qui en tirera des fiches. */
  atelier?: boolean;
  /** Un bloc de fiche redit : envoyé aussitôt par l'écran de relecture. */
  bloc?: boolean;
}

const BASE = 'kia-enregistrements';

/** Les enregistrements restent sur le téléphone (IndexedDB). Rien n'est envoyé. */
@Injectable({ providedIn: 'root' })
export class EnregistrementsService {
  private base?: Promise<IDBDatabase>;

  /** Écrit la fiche de l'enregistrement et, s'il y en a un, le nouveau morceau de voix. */
  async garder(e: Enregistrement, morceau?: { n: number; voix: Blob }): Promise<void> {
    const tx = (await this.ouvrir()).transaction(['fiches', 'morceaux'], 'readwrite');
    tx.objectStore('fiches').put(e);
    if (morceau) tx.objectStore('morceaux').put(morceau.voix, [e.id, morceau.n]);
    await fini(tx);
  }

  /** Le plus récent en premier. */
  async tous(): Promise<Enregistrement[]> {
    const tx = (await this.ouvrir()).transaction('fiches');
    const demande = tx.objectStore('fiches').getAll();
    await fini(tx);
    return (demande.result as Enregistrement[]).sort((a, b) => b.debut.localeCompare(a.debut));
  }

  async voix({ id, type }: Enregistrement): Promise<Blob> {
    const tx = (await this.ouvrir()).transaction('morceaux');
    const demande = tx.objectStore('morceaux').getAll(morceauxDe(id));
    await fini(tx);
    return new Blob(demande.result as Blob[], { type });
  }

  async effacer({ id }: Enregistrement): Promise<void> {
    const tx = (await this.ouvrir()).transaction(['fiches', 'morceaux'], 'readwrite');
    tx.objectStore('fiches').delete(id);
    tx.objectStore('morceaux').delete(morceauxDe(id));
    await fini(tx);
  }

  private ouvrir(): Promise<IDBDatabase> {
    this.base ??= new Promise<IDBDatabase>((ok, rate) => {
      const demande = indexedDB.open(BASE, 1);
      demande.onupgradeneeded = () => {
        demande.result.createObjectStore('fiches', { keyPath: 'id' });
        demande.result.createObjectStore('morceaux');
      };
      demande.onsuccess = () => ok(demande.result);
      demande.onerror = () => rate(demande.error);
    }).catch((e) => {
      this.base = undefined;
      throw e;
    });
    return this.base;
  }
}

const morceauxDe = (id: string) => IDBKeyRange.bound([id, 0], [id, Infinity]);

function fini(tx: IDBTransaction): Promise<void> {
  return new Promise((ok, rate) => {
    tx.oncomplete = () => ok();
    tx.onabort = tx.onerror = () => rate(tx.error);
  });
}
