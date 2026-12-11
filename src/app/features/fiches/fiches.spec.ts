import { TestBed } from '@angular/core/testing';
import { FichesComponent } from './fiches';

describe('FichesComponent', () => {
  it('affiche le titre « Fiches »', async () => {
    await TestBed.configureTestingModule({ imports: [FichesComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FichesComponent);
    await fixture.whenStable();
    const h1 = (fixture.nativeElement as HTMLElement).querySelector('h1');
    expect(h1?.textContent?.trim()).toBe('Fiches');
  });
});
