import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideNzIconsTesting } from 'ng-zorro-antd/icon/testing';
import { Header } from './header';
import { Session } from '../../core/session/session';
import { aSession } from '../../core/session/testing';

describe('Header', () => {
  let fixture: ComponentFixture<Header>;
  let element: HTMLElement;

  const menuButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button[aria-label="Abrir o cerrar el menú"]')!;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([]), provideNzIconsTesting()],
    }).compileComponents();
    TestBed.inject(Session).start(aSession());
    fixture = TestBed.createComponent(Header);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('shows the brand name', () => {
    expect(element.querySelector('.header__brand')?.textContent).toBe('Cloud');
  });

  it('shows the logged user full name and username', () => {
    const user = element.querySelector('.header__user')?.textContent;

    expect(user).toContain('Ana Gómez');
    expect(user).toContain('@agomez');
  });

  it('stays fixed at the top of the viewport while the page scrolls', () => {
    const style = getComputedStyle(element);

    expect(style.position).toBe('sticky');
    expect(style.top).toBe('0px');
  });

  it('stays above the page content', () => {
    expect(Number(getComputedStyle(element).zIndex)).toBeGreaterThan(0);
  });

  it('exposes an accessible logout link that goes to the login page', () => {
    const logout = element.querySelector('a[aria-label="Cerrar sesión"]');

    expect(logout).not.toBeNull();
    expect(logout?.getAttribute('href')).toBe('/login');
  });

  it('ends the session when logging out', () => {
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    element.querySelector<HTMLAnchorElement>('a[aria-label="Cerrar sesión"]')?.click();

    expect(TestBed.inject(Session).user()).toBeNull();
  });

  it('starts with the menu open', () => {
    expect(fixture.componentInstance.menuOpen()).toBe(true);
    expect(menuButton().getAttribute('aria-expanded')).toBe('true');
  });

  it('closes and opens the menu when the menu button is clicked', () => {
    menuButton().click();
    fixture.detectChanges();

    expect(fixture.componentInstance.menuOpen()).toBe(false);
    expect(menuButton().getAttribute('aria-expanded')).toBe('false');

    menuButton().click();
    fixture.detectChanges();

    expect(fixture.componentInstance.menuOpen()).toBe(true);
  });

  it('shows the fold icon when open and the unfold icon when closed', async () => {
    const iconType = () =>
      element.querySelector('.header__button nz-icon svg')?.getAttribute('data-icon');
    expect(iconType()).toBe('menu-fold');

    menuButton().click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(iconType()).toBe('menu-unfold');
  });
});
