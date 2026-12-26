import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { plafond, verifierPaul } from './droit-paul.js';

afterEach(() => delete process.env.MODE_ESSAI);

test("sans le mode essai, l'atelier reste fermé sans lien", async () => {
  await assert.rejects(verifierPaul(''));
  process.env.MODE_ESSAI = 'non';
  await assert.rejects(verifierPaul(undefined));
  assert.equal(plafond(30), 30);
});

test('le mode essai ouvre sans lien, avec moins d’appels par jour', async () => {
  process.env.MODE_ESSAI = 'oui';
  await verifierPaul('');
  assert.equal(plafond(30), 10);
});
