import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { MiseAJourService } from './mise-a-jour.service';

describe('MiseAJourService', () => {
  it('attend un changement d’onglet pour afficher la nouvelle version', async () => {
    const versionUpdates = new Subject<{ type: string }>();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'fiches', children: [] },
          { path: 'mes-parties', children: [] },
        ]),
        {
          provide: SwUpdate,
          useValue: { isEnabled: true, versionUpdates, checkForUpdate: async () => false },
        },
      ],
    });
    const recharger = vi
      .spyOn(TestBed.inject(MiseAJourService), 'recharger')
      .mockImplementation(() => undefined);
    const router = TestBed.inject(Router);

    await router.navigateByUrl('/fiches');
    versionUpdates.next({ type: 'VERSION_READY' });
    await router.navigateByUrl('/mes-parties');
    expect(recharger).not.toHaveBeenCalled();

    await router.navigateByUrl('/fiches');
    expect(recharger).toHaveBeenCalledOnce();
  });
});
