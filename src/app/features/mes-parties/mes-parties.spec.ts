import { TestBed } from '@angular/core/testing';
import { MesPartiesComponent } from './mes-parties';

describe('MesPartiesComponent', () => {
  it('affiche le titre « Mes parties »', async () => {
    await TestBed.configureTestingModule({ imports: [MesPartiesComponent] }).compileComponents();
    const fixture = TestBed.createComponent(MesPartiesComponent);
    await fixture.whenStable();
    const h1 = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(h1?.textContent?.trim()).toBe('Mes parties');
  });
});
