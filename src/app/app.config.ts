import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import {
  provideTablerIcons,
  IconArrowDown,
  IconArrowLeft,
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconHandClick,
  IconLockFilled,
  IconPlayerPlayFilled,
  IconUpload,
  IconX,
} from '@tabler/icons-angular';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideTablerIcons({
      IconArrowDown,
      IconArrowLeft,
      IconArrowRight,
      IconChevronLeft,
      IconChevronRight,
      IconHandClick,
      IconLockFilled,
      IconPlayerPlayFilled,
      IconUpload,
      IconX,
    }),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
