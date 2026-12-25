import { Routes } from '@angular/router';
import type { ExplorerComponent } from './features/explorer/explorer';
import type { RelireComponent } from './features/relire/relire';

/** On ne quitte pas l'échiquier avant que la voix soit entièrement écrite. */
const voixGardee = [(ecran: ExplorerComponent) => ecran.quitter()];
const rienPerdre = [(ecran: RelireComponent) => ecran.quitter()];
const relire = () => import('./features/relire/relire').then((m) => m.RelireComponent);

export const routes: Routes = [
  {
    path: '',
    title: "Qu'est-ce KIA ?",
    loadComponent: () => import('./features/accueil/accueil').then((m) => m.AccueilComponent),
  },
  {
    path: 'fiches',
    title: "Fiches · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/fiches/fiches').then((m) => m.FichesComponent),
  },
  {
    // L'Explorer, posé sur la position de la fiche.
    path: 'fiches/:numero',
    title: "Fiche · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/explorer/explorer').then((m) => m.ExplorerComponent),
    canDeactivate: voixGardee,
  },
  {
    path: 'explorer',
    title: "Explorer · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/explorer/explorer').then((m) => m.ExplorerComponent),
    canDeactivate: voixGardee,
  },
  {
    path: 'mes-parties',
    title: "Mes parties · Qu'est-ce KIA ?",
    loadComponent: () =>
      import('./features/mes-parties/mes-parties').then((m) => m.MesPartiesComponent),
  },
  {
    // Même écran que l'Explorer, habillé pour une partie.
    path: 'mes-parties/:id',
    title: "Ma partie · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/explorer/explorer').then((m) => m.ExplorerComponent),
    canDeactivate: voixGardee,
  },
  {
    path: 'atelier',
    title: "L'atelier · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/atelier/atelier').then((m) => m.AtelierComponent),
  },
  {
    path: 'atelier/brouillon/:id',
    title: "À relire · Qu'est-ce KIA ?",
    loadComponent: relire,
    canDeactivate: rienPerdre,
  },
  {
    path: 'atelier/fiche/:numero',
    title: "Modifier une fiche · Qu'est-ce KIA ?",
    loadComponent: relire,
    canDeactivate: rienPerdre,
  },
  {
    path: 'enregistrements',
    title: "Les voix · Qu'est-ce KIA ?",
    loadComponent: () =>
      import('./features/enregistrements/enregistrements').then((m) => m.EnregistrementsComponent),
  },
  {
    path: 'installer',
    title: "Mode d'emploi · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/installer/installer').then((m) => m.InstallerComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
