import { TestBed } from '@angular/core/testing';
import { ProfileCard } from './profile-card';
import { PROFILE_PREVIEW } from '../settings-preview';

describe('ProfileCard', () => {
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ProfileCard] }).compileComponents();
    const fixture = TestBed.createComponent(ProfileCard);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('shows the profile values', () => {
    const value = (id: string) => element.querySelector<HTMLInputElement>(`#${id}`)?.value;

    expect(value('profile-full-name')).toBe(PROFILE_PREVIEW.fullName);
    expect(value('profile-role')).toBe(PROFILE_PREVIEW.roleName);
    expect(value('profile-username')).toBe(PROFILE_PREVIEW.username);
  });

  it('keeps the role read-only', () => {
    expect(element.querySelector<HTMLInputElement>('#profile-role')?.disabled).toBe(true);
  });

  it('offers a save button', () => {
    expect(element.querySelector('button[type="submit"]')?.textContent?.trim()).toBe('Guardar');
  });
});
