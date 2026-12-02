import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Session } from '../../../../core/session/session';
import { aSession } from '../../../../core/session/testing';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { ProfileCard } from './profile-card';

describe('ProfileCard', () => {
  let fakes: ReturnType<typeof createSettingsFakes>;
  let fixture: ComponentFixture<ProfileCard>;
  let element: HTMLElement;

  const rows = () => Array.from(element.querySelectorAll('tbody tr'));
  const alert = () => element.querySelector('[role="alert"]')?.textContent?.trim();

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function type(id: string, value: string): Promise<void> {
    const input = element.querySelector<HTMLInputElement>(`#${id}, #${id} input`);
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    }
    await settle();
  }

  async function submit(): Promise<void> {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await settle();
  }

  beforeEach(async () => {
    sessionStorage.clear();
    fakes = createSettingsFakes();
    TestBed.configureTestingModule({
      imports: [ProfileCard],
      providers: provideSettingsTesting(fakes),
    });
    TestBed.inject(Session).start(aSession());
    fixture = TestBed.createComponent(ProfileCard);
    element = fixture.nativeElement;
    await settle();
  });

  const value = (id: string) => element.querySelector<HTMLInputElement>(`#${id}`)?.value;

  it('shows the signed in employee', () => {
    expect(value('profile-full-name')).toBe('Ana Gómez');
    expect(value('profile-role')).toBe('Administrador');
    expect(value('profile-username')).toBe('agomez');
  });

  it('keeps the role read-only', () => {
    expect(element.querySelector<HTMLInputElement>('#profile-role')?.disabled).toBe(true);
  });

  it('saves the new name in the session', async () => {
    await type('profile-full-name', 'Ana María');

    await submit();

    expect(TestBed.inject(Session).user()?.fullName).toBe('Ana María');
  });
});
