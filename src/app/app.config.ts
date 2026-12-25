import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideRouter, withRouterConfig } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import {
  provideTablerIcons,
  IconArrowBackUp,
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconCopy,
  IconDeviceMobile,
  IconHandClick,
  IconMicrophone,
  IconPencil,
  IconPlayerPlayFilled,
  IconTrash,
  IconUpload,
  IconX,
} from '@tabler/icons-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // « reload » : toucher un onglet où l'on est déjà compte comme une nouvelle arrivée.
    provideRouter(routes, withRouterConfig({ onSameUrlNavigation: 'reload' })),
    provideTablerIcons({
      IconArrowBackUp,
      IconArrowLeft,
      IconArrowRight,
      IconCheck,
      IconCopy,
      IconDeviceMobile,
      IconHandClick,
      IconMicrophone,
      IconPencil,
      IconPlayerPlayFilled,
      IconTrash,
      IconUpload,
      IconX,
    }),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
