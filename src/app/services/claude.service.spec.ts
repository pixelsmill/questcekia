import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ClaudeService } from './claude.service';

// Aucun appel réseau : la vraie fonction est en ligne, les tests ne doivent pas la toucher.
const { stream } = vi.hoisted(() => ({ stream: vi.fn() }));
vi.mock('firebase/app', () => ({ getApps: () => [], initializeApp: () => ({}) }));
vi.mock('firebase/functions', () => ({
  getFunctions: () => ({}),
  httpsCallable: () => ({ stream }),
}));

async function* morceaux(...textes: string[]) {
  yield* textes;
}

async function* refus(): AsyncGenerator<string> {
  throw new Error('Accès refusé.');
}

describe('ClaudeService', () => {
  it('assemble le brouillon en flux puis rend la fiche', async () => {
    const fiche = { fiche: 'Le réflexe', tronquee: false };
    stream.mockResolvedValue({ stream: morceaux('Le ', 'réflexe'), data: Promise.resolve(fiche) });
    const service = TestBed.inject(ClaudeService);

    expect(await service.resumerFiche({ cle: 'x', transcription: 'y' })).toEqual(fiche);
    expect(service.brouillon()).toBe('Le réflexe');
    expect(service.enCours()).toBe(false);
  });

  it("remonte le refus d'accès et s'arrête proprement", async () => {
    stream.mockResolvedValue({
      stream: refus(),
      data: Promise.reject(new Error('Accès refusé.')),
    });
    const service = TestBed.inject(ClaudeService);

    await expect(service.resumerFiche({ cle: 'x', transcription: 'y' })).rejects.toThrow(
      'Accès refusé.',
    );
    expect(service.enCours()).toBe(false);
  });
});
