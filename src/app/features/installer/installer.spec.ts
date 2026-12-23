import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTablerIcons, IconArrowBackUp, IconCheck, IconCopy } from '@tabler/icons-angular';
import { vi } from 'vitest';
import { InstallationService, reconnaitreAppareil } from '../../services/installation.service';
import { InstallerComponent } from './installer';

describe('reconnaitreAppareil', () => {
  it('distingue Android, iPhone, iPad et ordinateur', () => {
    expect(reconnaitreAppareil('Mozilla/5.0 (Linux; Android 16; Pixel 9)')).toBe('android');
    expect(reconnaitreAppareil('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0)')).toBe('iphone');
    expect(reconnaitreAppareil('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5)).toBe('iphone');
    expect(reconnaitreAppareil('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0)).toBe('ordinateur');
    expect(reconnaitreAppareil('Mozilla/5.0 (Windows NT 10.0)')).toBe('ordinateur');
  });
});

describe('InstallerComponent', () => {
  let fixture: ComponentFixture<InstallerComponent>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstallerComponent],
      providers: [provideRouter([]), provideTablerIcons({ IconArrowBackUp, IconCheck, IconCopy })],
    }).compileComponents();
    fixture = TestBed.createComponent(InstallerComponent);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('ouvre d’abord les explications de l’appareil utilisé', () => {
    const noms = [...element.querySelectorAll('.appareil__nom')].map((n) => n.textContent);
    expect(noms).toEqual(['Ordinateur', 'Android', 'iPhone']);
    expect(element.querySelectorAll('.appareil[open]').length).toBe(1);
  });

  it('installe d’un bouton quand le navigateur le permet', async () => {
    expect(element.querySelector('.bouton')).toBeNull();
    const prompt = vi.fn().mockResolvedValue(undefined);
    const userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(
      Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice }),
    );
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('.bouton')!.click();
    await fixture.whenStable();
    expect(prompt).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(TestBed.inject(InstallationService).peutInstaller()).toBe(false));
  });
});
