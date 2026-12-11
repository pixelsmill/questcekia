/**
 * Configuration web Firebase (publique par nature : ce n'est pas un secret).
 * À remplir quand le projet Firebase existera : console Firebase > Paramètres du projet > Vos applications.
 * La clé Anthropic, elle, n'est jamais ici : elle vit dans les secrets des Cloud Functions.
 */
export const firebaseConfig = {
  apiKey: 'AIzaSyBIB_tG2-1AkY8Qcvfemrs006MLa2aP-U8',
  authDomain: 'questcekia.firebaseapp.com',
  projectId: 'questcekia',
  storageBucket: 'questcekia.firebasestorage.app',
  messagingSenderId: '902702157419',
  appId: '1:902702157419:web:08f864575bb3cbcf43eb2e',
};

/** Région des Cloud Functions (voir functions/src/index.ts). */
export const REGION_FONCTIONS = 'europe-west1';

export const firebaseConfigure = () => firebaseConfig.projectId !== 'A-REMPLIR';
