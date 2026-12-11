import { TestBed } from '@angular/core/testing';
import { ClaudeService } from './claude.service';

describe('ClaudeService', () => {
  it("refuse d'appeler tant que le projet Firebase n'est pas configuré", async () => {
    const service = TestBed.inject(ClaudeService);
    await expect(service.resumerFiche({ cle: 'x', transcription: 'y' })).rejects.toThrow(
      /pas encore configuré/,
    );
    expect(service.enCours()).toBe(false);
  });
});
