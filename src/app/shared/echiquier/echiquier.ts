import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Chess, Square } from 'chess.js';
import {
  Coup,
  FEN_DEPART,
  Fleche,
  Orientation,
  Piece,
  PiecePlacee,
} from '../../models/echecs.model';
import { ChessService } from '../../services/chess.service';

const COLONNES = 'abcdefgh';
const SEUIL_GLISSER_PX = 4;

export interface CaseAffichee {
  nom: string;
  claire: boolean;
  selectionnee: boolean;
  destination: boolean;
  prise: boolean;
  dernierCoup: boolean;
  echec: boolean;
  label: string;
}

export interface FlecheAffichee {
  d: string;
  tete: string;
  couleur: string;
  largeur: number;
  opacite: number;
}

interface Glisse {
  id: string;
  case: string;
  departX: number;
  departY: number;
  dx: number;
  dy: number;
  bouge: boolean;
}

/** Colonne (0-7) et rangée affichée (0 = haut) d'une case, selon l'orientation. */
export function coordonneesCase(
  nom: string,
  orientation: Orientation,
): { col: number; lig: number } {
  const colonne = COLONNES.indexOf(nom[0]);
  const rangee = Number(nom[1]) - 1;
  return orientation === 'white'
    ? { col: colonne, lig: 7 - rangee }
    : { col: 7 - colonne, lig: rangee };
}

/** Garde l'identifiant d'une pièce d'une position à l'autre, pour animer son déplacement. */
export function attribuerIds(
  nouvelles: Omit<PiecePlacee, 'id'>[],
  anciennes: PiecePlacee[],
): PiecePlacee[] {
  const memePiece = (a: Piece, b: Piece) => a.type === b.type && a.color === b.color;
  const pris = new Set<string>();
  const resultat: (PiecePlacee | null)[] = nouvelles.map((n) => {
    const restee = anciennes.find((a) => a.square === n.square && memePiece(a.piece, n.piece));
    if (restee) pris.add(restee.id);
    return restee ? { ...n, id: restee.id } : null;
  });
  let compteur = anciennes.length;
  return resultat.map((r, i) => {
    if (r) return r;
    const n = nouvelles[i];
    const deplacee = anciennes.find((a) => !pris.has(a.id) && memePiece(a.piece, n.piece));
    let id = deplacee?.id;
    while (!id || pris.has(id)) id = `p${compteur++}`;
    pris.add(id);
    return { ...n, id };
  });
}

/**
 * Échiquier piloté par sa position (`fen`).
 * Il vérifie les coups avec chess.js et émet `coup` ; c'est au parent de lui donner la nouvelle position.
 * Porté de chess-outpost (echiquier, chess-square, chess-piece), avec des flèches en plus.
 */
@Component({
  selector: 'app-echiquier',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './echiquier.html',
  styleUrl: './echiquier.scss',
})
export class EchiquierComponent {
  private readonly chessService = inject(ChessService);
  private readonly plateau = viewChild.required<ElementRef<HTMLElement>>('plateau');

  readonly fen = input(FEN_DEPART);
  readonly interactif = input(true);
  readonly orientation = input<Orientation>('white');
  readonly fleches = input<Fleche[]>([]);
  readonly dernierCoup = input<{ from: string; to: string } | null>(null);
  readonly coordonnees = input(true);
  readonly label = input('Échiquier');

  readonly coup = output<Coup>();

  private readonly chess = computed(() => {
    try {
      return new Chess(this.fen());
    } catch {
      return new Chess(this.fen(), { skipValidation: true });
    }
  });

  readonly selection = linkedSignal<string, string | null>({
    source: this.fen,
    computation: () => null,
  });
  readonly glisse = signal<Glisse | null>(null);

  private readonly destinations = computed(() => {
    const depart = this.selection();
    if (!depart) return [];
    return this.chess()
      .moves({ square: depart as Square, verbose: true })
      .map((m) => m.to as string);
  });

  readonly cases = computed<CaseAffichee[]>(() => {
    const chess = this.chess();
    const selection = this.selection();
    const destinations = this.destinations();
    const dernier = this.dernierCoup();
    const enEchec = chess.inCheck();
    const trait = chess.turn();
    const cases: CaseAffichee[] = [];

    for (let lig = 0; lig < 8; lig++) {
      for (let col = 0; col < 8; col++) {
        const nom =
          this.orientation() === 'white'
            ? COLONNES[col] + (8 - lig)
            : COLONNES[7 - col] + (lig + 1);
        const piece = chess.get(nom as Square);
        const destination = destinations.includes(nom);
        cases.push({
          nom,
          claire: (lig + col) % 2 === 0,
          selectionnee: selection === nom,
          destination,
          prise: destination && !!piece,
          dernierCoup: !!dernier && (dernier.from === nom || dernier.to === nom),
          echec: enEchec && piece?.type === 'k' && piece.color === trait,
          label: piece ? `${nom}, ${this.chessService.nomPiece(piece as Piece)}` : nom,
        });
      }
    }
    return cases;
  });

  private readonly piecesBrutes = computed(() => {
    const brutes: Omit<PiecePlacee, 'id'>[] = [];
    for (const rangee of this.chess().board()) {
      for (const p of rangee) {
        if (p) brutes.push({ square: p.square, piece: { type: p.type, color: p.color } });
      }
    }
    return brutes;
  });

  readonly pieces = linkedSignal<Omit<PiecePlacee, 'id'>[], PiecePlacee[]>({
    source: this.piecesBrutes,
    computation: (nouvelles, precedent) => attribuerIds(nouvelles, precedent?.value ?? []),
  });

  readonly flechesAffichees = computed<FlecheAffichee[]>(() =>
    this.fleches().map((f) => this.dessinerFleche(f)),
  );

  readonly rangees = computed(() =>
    this.orientation() === 'white'
      ? ['8', '7', '6', '5', '4', '3', '2', '1']
      : ['1', '2', '3', '4', '5', '6', '7', '8'],
  );
  readonly colonnes = computed(() =>
    this.orientation() === 'white' ? [...COLONNES] : [...COLONNES].reverse(),
  );

  gauche(nom: string): number {
    return coordonneesCase(nom, this.orientation()).col * 12.5;
  }

  haut(nom: string): number {
    return coordonneesCase(nom, this.orientation()).lig * 12.5;
  }

  image(piece: Piece): string {
    return this.chessService.imagePiece(piece);
  }

  onCaseClic(nom: string): void {
    if (!this.interactif()) return;
    this.choisir(nom);
  }

  onPointerDown(event: PointerEvent, p: PiecePlacee): void {
    if (!this.interactif() || event.button !== 0) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.glisse.set({
      id: p.id,
      case: p.square,
      departX: event.clientX,
      departY: event.clientY,
      dx: 0,
      dy: 0,
      bouge: false,
    });
  }

  onPointerMove(event: PointerEvent): void {
    const g = this.glisse();
    if (!g) return;
    const dx = event.clientX - g.departX;
    const dy = event.clientY - g.departY;
    const bouge = g.bouge || Math.abs(dx) > SEUIL_GLISSER_PX || Math.abs(dy) > SEUIL_GLISSER_PX;
    const piece = this.chess().get(g.case as Square);
    if (bouge && !g.bouge) {
      if (piece?.color !== this.chess().turn()) return;
      this.selection.set(g.case);
    }
    this.glisse.set({ ...g, dx, dy, bouge });
  }

  onPointerUp(event: PointerEvent): void {
    const g = this.glisse();
    if (!g) return;
    this.glisse.set(null);
    if (!g.bouge) {
      this.choisir(g.case);
      return;
    }
    const arrivee = this.caseSous(event.clientX, event.clientY);
    if (arrivee && arrivee !== g.case) {
      this.tenter(g.case, arrivee);
    }
  }

  onPointerCancel(): void {
    this.glisse.set(null);
  }

  /** Sélectionne une pièce, ou joue vers la case si une pièce est déjà choisie. */
  private choisir(nom: string): void {
    const depart = this.selection();
    if (depart === nom) {
      this.selection.set(null);
      return;
    }
    if (depart) {
      this.tenter(depart, nom);
      return;
    }
    const piece = this.chess().get(nom as Square);
    if (piece && piece.color === this.chess().turn()) this.selection.set(nom);
  }

  private tenter(from: string, to: string): void {
    const essai = new Chess(this.chess().fen());
    try {
      const joue = essai.move({ from, to, promotion: 'q' });
      this.selection.set(null);
      this.coup.emit({
        san: joue.san,
        from: joue.from,
        to: joue.to,
        promotion: joue.promotion,
        fen: essai.fen(),
      });
    } catch {
      const piece = this.chess().get(to as Square);
      this.selection.set(piece && piece.color === this.chess().turn() ? to : null);
    }
  }

  private caseSous(x: number, y: number): string | null {
    const rect = this.plateau().nativeElement.getBoundingClientRect();
    const col = Math.floor(((x - rect.left) / rect.width) * 8);
    const lig = Math.floor(((y - rect.top) / rect.height) * 8);
    if (col < 0 || col > 7 || lig < 0 || lig > 7) return null;
    return this.orientation() === 'white'
      ? COLONNES[col] + (8 - lig)
      : COLONNES[7 - col] + (lig + 1);
  }

  /** Flèche en unités de case (le plateau fait 8 × 8). */
  private dessinerFleche(f: Fleche): FlecheAffichee {
    const a = coordonneesCase(f.from, this.orientation());
    const b = coordonneesCase(f.to, this.orientation());
    const x1 = a.col + 0.5;
    const y1 = a.lig + 0.5;
    const longueur = Math.hypot(b.col - a.col, b.lig - a.lig);
    const ux = (b.col - a.col) / longueur;
    const uy = (b.lig - a.lig) / longueur;
    const bout = longueur - 0.15;
    const e = f.epaisseur ?? 1;
    const tete = 0.42 * Math.max(0.6, Math.sqrt(e));
    const demiLargeur = 0.28 * Math.max(0.6, Math.sqrt(e));
    const xb = x1 + ux * bout;
    const yb = y1 + uy * bout;
    const xt = x1 + ux * (bout - tete);
    const yt = y1 + uy * (bout - tete);
    const r = (n: number) => Math.round(n * 1000) / 1000;
    return {
      d: `M${r(x1)} ${r(y1)}L${r(xt)} ${r(yt)}`,
      tete: [
        [xb, yb],
        [xt - uy * demiLargeur, yt + ux * demiLargeur],
        [xt + uy * demiLargeur, yt - ux * demiLargeur],
      ]
        .map(([x, y]) => `${r(x)},${r(y)}`)
        .join(' '),
      couleur: f.color ?? 'var(--rouge)',
      opacite: f.opacite ?? 1,
      largeur: Math.round(0.2 * e * 1000) / 1000,
    };
  }
}
