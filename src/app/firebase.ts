import type { FirebaseApp } from 'firebase/app';
import type { Functions } from 'firebase/functions';
import { REGION_FONCTIONS, firebaseConfig } from './firebase.config';

let app: Promise<FirebaseApp> | undefined;
let fonctions: Promise<Functions> | undefined;

/** L'application Firebase, créée une seule fois et chargée à la demande. */
export function appFirebase(): Promise<FirebaseApp> {
  app ??= import('firebase/app').then(
    ({ getApps, initializeApp }) => getApps()[0] ?? initializeApp(firebaseConfig),
  );
  return app;
}

/** Les Cloud Functions, chargées au premier appel. */
export function fonctionsFirebase(): Promise<Functions> {
  fonctions ??= Promise.all([appFirebase(), import('firebase/functions')]).then(
    ([a, { getFunctions }]) => getFunctions(a, REGION_FONCTIONS),
  );
  return fonctions;
}
