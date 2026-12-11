/**
 * Configuration web Firebase (publique par nature : ce n'est pas un secret).
 * À remplir quand le projet Firebase existera : console Firebase > Paramètres du projet > Vos applications.
 * La clé Anthropic, elle, n'est jamais ici : elle vit dans les secrets des Cloud Functions.
 */
export const firebaseConfig = {
  apiKey: 'A-REMPLIR',
  authDomain: 'A-REMPLIR.firebaseapp.com',
  projectId: 'A-REMPLIR',
  storageBucket: 'A-REMPLIR.firebasestorage.app',
  messagingSenderId: 'A-REMPLIR',
  appId: 'A-REMPLIR',
};

/** Région des Cloud Functions (voir functions/src/index.ts). */
export const REGION_FONCTIONS = 'europe-west1';

export const firebaseConfigure = () => firebaseConfig.projectId !== 'A-REMPLIR';
