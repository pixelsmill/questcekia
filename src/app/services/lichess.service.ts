import { Injectable, inject } from '@angular/core';
import { PartieRecue } from '../models/partie.model';
import { ChessService } from './chess.service';

/** Erreur dont le message peut être montré tel quel au joueur. */
export class ErreurPartage extends Error {}

const RESULTATS: Record<string, PartieRecue['resultat']> = {
  '1-0': '1-0',
  '0-1': '0-1',
  '1/2-1/2': '½',
};

/**
 * Trouve l'identifiant d'une partie dans un lien Lichess, même entouré de texte.
 * Le lien d'un joueur a 12 caractères : les 4 derniers sont son accès privé, on ne les garde pas.
 */
export function idPartieLichess(texte: string): string | null {
  const trouve = texte.match(
    /lichess\.org\/(?:[a-z]{2}\/)?(?:game\/(?:export\/)?)?([A-Za-z0-9]{8})(?:[A-Za-z0-9]{4})?(?![A-Za-z0-9])/,
  );
  return trouve?.[1] ?? null;
}

/** Lit une partie publique de Lichess. Aucun compte, rien n'est envoyé à part son identifiant. */
@Injectable({ providedIn: 'root' })
export class LichessService {
  private readonly chessService = inject(ChessService);

  async lirePartie(texte: string): Promise<PartieRecue> {
    const id = idPartieLichess(texte);
    if (!id) {
      throw new ErreurPartage("Je n'y trouve pas de partie Lichess.");
    }

    let reponse: Response;
    try {
      reponse = await fetch(
        `https://lichess.org/game/export/${id}?clocks=false&evals=false&literate=false`,
        { headers: { Accept: 'application/x-chess-pgn' } },
      );
    } catch {
      // Pour une partie inconnue, Lichess répond sans autoriser la lecture : même erreur que hors ligne.
      throw new ErreurPartage(
        'Lichess ne trouve pas cette partie. Vérifie le lien, puis ta connexion.',
      );
    }
    if (reponse.status === 404) {
      throw new ErreurPartage('Lichess ne trouve pas cette partie. Vérifie le lien.');
    }
    if (!reponse.ok) {
      throw new ErreurPartage('Lichess est occupé. Réessaie dans une minute.');
    }

    const partie = await this.chessService.chargerPgn(await reponse.text());
    const variante = partie?.entetes['Variant'] ?? 'Standard';
    if (variante !== 'Standard') {
      throw new ErreurPartage('Ici, on ne lit que les parties classiques, pas les variantes.');
    }
    if (!partie || !partie.coups.length) {
      throw new ErreurPartage('Cette partie est vide ou illisible.');
    }
    const resultat = RESULTATS[partie.entetes['Result']];
    if (!resultat) {
      throw new ErreurPartage("Cette partie n'est pas finie. Reviens quand tu l'auras jouée.");
    }

    return {
      id,
      blancs: partie.entetes['White'] ?? '?',
      noirs: partie.entetes['Black'] ?? '?',
      resultat,
      date: (partie.entetes['UTCDate'] ?? partie.entetes['Date'] ?? '').replaceAll('.', '-'),
      coups: partie.coups.map(({ san, from, to, promotion, fen }) => ({
        san,
        from,
        to,
        promotion,
        fen,
      })),
    };
  }
}
