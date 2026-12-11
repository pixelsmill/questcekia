import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import {
  provideTablerIcons,
  IconArrowDown,
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconPlayerPlayFilled,
} from '@tabler/icons-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideTablerIcons({
      IconArrowDown,
      IconArrowRight,
      IconChevronLeft,
      IconChevronRight,
      IconPlayerPlayFilled,
    }),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
