import type { FirebaseApp } from 'firebase/app';
import { firebaseConfig } from './firebase.config';

let app: Promise<FirebaseApp> | undefined;

/** L'application Firebase, créée une seule fois et chargée à la demande. */
export function appFirebase(): Promise<FirebaseApp> {
  app ??= import('firebase/app').then(
    ({ getApps, initializeApp }) => getApps()[0] ?? initializeApp(firebaseConfig),
  );
  return app;
}
