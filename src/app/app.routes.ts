import { Routes } from '@angular/router';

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
  },
  {
    path: 'explorer',
    title: "Explorer · Qu'est-ce KIA ?",
    loadComponent: () => import('./features/explorer/explorer').then((m) => m.ExplorerComponent),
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
