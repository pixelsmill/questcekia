import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Enregistrement, EnregistrementsService } from './enregistrements.service';
import { EnregistreurService } from './enregistreur.service';
import { GameNavigationService } from './game-navigation.service';

class FauxMicro {
  static isTypeSupported = () => true;
  state = 'inactive';
  mimeType = 'audio/webm';
  ondataavailable!: (e: { data: Blob }) => void;
  onstop!: () => void;
  start() {
    this.state = 'recording';
  }
  stop() {
    this.state = 'inactive';
    this.ondataavailable({ data: new Blob(['voix']) });
    this.onstop();
  }
}

describe('EnregistreurService', () => {
  const garder = vi.fn<(e: Enregistrement, m?: unknown) => Promise<void>>();
  const getUserMedia = vi.fn();
  const stop = vi.fn();
  let enregistreur: EnregistreurService;

  beforeEach(() => {
    garder.mockReset().mockResolvedValue(undefined);
    stop.mockReset();
    getUserMedia.mockReset().mockResolvedValue({
      getTracks: () => [{ stop }],
      getAudioTracks: () => [{}],
    });
    vi.stubGlobal('MediaRecorder', FauxMicro);
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
    TestBed.configureTestingModule({
      providers: [{ provide: EnregistrementsService, useValue: { garder } }],
    });
    enregistreur = TestBed.inject(EnregistreurService);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("garde la voix et note chaque position de l'échiquier", async () => {
    const nav = TestBed.inject(GameNavigationService);
    await enregistreur.commencer();
    TestBed.tick();
    expect(enregistreur.etat()).toBe('actif');
    await nav.chargerPgn('1. Nf3 d5');
    TestBed.tick();
    nav.precedent();
    TestBed.tick();
    await enregistreur.terminer();

    const fin = garder.mock.lastCall![0];
    expect(fin.journal.map((r) => r.coups)).toEqual(['', 'Nf3 d5', 'Nf3']);
    expect(garder.mock.calls.filter(([, morceau]) => morceau).length).toBe(1);
    expect(stop).toHaveBeenCalled();
    expect(enregistreur.etat()).toBe('repos');
  });

  it('explique quand le micro est bloqué', async () => {
    getUserMedia.mockRejectedValue(Object.assign(new Error(), { name: 'NotAllowedError' }));
    await enregistreur.commencer();
    expect(enregistreur.etat()).toBe('repos');
    expect(enregistreur.erreur()).toContain('micro est bloqué');
  });
});
