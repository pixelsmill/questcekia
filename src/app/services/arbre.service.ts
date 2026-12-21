import { Injectable } from '@angular/core';
import { Chess } from 'chess.js';
import type { Firestore } from 'firebase/firestore';
import { appFirebase } from '../firebase';
import { hashPosition } from './position';

/** Un coup joué depuis une position, dans les parties en base. */
export interface CoupJoue {
  san: string;
  from: string;
  to: string;
  /** Nombre de parties qui l'ont joué ici. */
  parties: number;
}

/**
 * Lit l'arbre des coups joués, à partir des lignes `passages` de Firestore
 * (une ligne par position traversée dans une partie : position, partie, demiCoup, coup).
 */
@Injectable({ providedIn: 'root' })
export class ArbreService {
  private base?: Promise<Firestore>;

  /** Coups joués depuis cette position, les plus fréquents d'abord. */
  async coupsDepuis(fen: string): Promise<CoupJoue[]> {
    const [{ collection, getDocs, query, where }, base] = await Promise.all([
      import('firebase/firestore'),
      this.chargerBase(),
    ]);
    const lignes = await getDocs(
      query(collection(base, 'passages'), where('position', '==', hashPosition(fen))),
    );

    // Une partie qui repasse par la même position ne compte qu'une fois par coup.
    const parCoup = new Map<string, Set<string>>();
    for (const ligne of lignes.docs) {
      const { coup, partie } = ligne.data() as { coup: string | null; partie: string };
      if (!coup) continue;
      if (!parCoup.has(coup)) parCoup.set(coup, new Set());
      parCoup.get(coup)!.add(partie);
    }

    const coups: CoupJoue[] = [];
    for (const [san, parties] of parCoup) {
      try {
        const { from, to } = new Chess(fen).move(san);
        coups.push({ san, from, to, parties: parties.size });
      } catch {
        // Coup impossible ici : collision de hash ou ligne abîmée, on l'ignore.
      }
    }
    return coups.sort((a, b) => b.parties - a.parties || a.san.localeCompare(b.san));
  }

  private chargerBase(): Promise<Firestore> {
    this.base ??= Promise.all([appFirebase(), import('firebase/firestore')]).then(
      ([app, { getFirestore }]) => getFirestore(app),
    );
    return this.base;
  }
}
