import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  CloudFill,
  LogoutOutline,
  MenuFoldOutline,
  MenuUnfoldOutline,
} from '@ant-design/icons-angular/icons';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { NAV_ICONS } from '../sidebar/nav-icons';
import { Viewport } from '../viewport';
import { Shell } from './shell';

@Component({ template: '' })
class BlankPage {}

describe('Shell', () => {
  let fixture: ComponentFixture<Shell>;
  let element: HTMLElement;
  let isCompact: ReturnType<typeof signal<boolean>>;

  const menuButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button[aria-label="Abrir o cerrar el menú"]')!;
  const sidebar = (): HTMLElement => element.querySelector('app-sidebar')!;
  const backdrop = (): HTMLElement | null => element.querySelector('.shell__backdrop');

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(compact: boolean): Promise<void> {
    isCompact = signal(compact);
    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([{ path: 'settings', component: BlankPage }]),
        provideNzIcons([
          CloudFill,
          LogoutOutline,
          MenuFoldOutline,
          MenuUnfoldOutline,
          ...NAV_ICONS,
        ]),
        { provide: Viewport, useValue: { isCompact } },
      ],
    });
    fixture = TestBed.createComponent(Shell);
    element = fixture.nativeElement;
    await settle();
  }

  it('renders the header and the sidebar', async () => {
    await render(false);

    expect(element.querySelector('app-header')).not.toBeNull();
    expect(sidebar()).not.toBeNull();
  });

  it('renders the router outlet inside the content area', async () => {
    await render(false);

    expect(element.querySelector('nz-content router-outlet')).not.toBeNull();
  });

  describe('on desktop', () => {
    beforeEach(() => render(false));

    it('starts with the sidebar open and in the layout', () => {
      expect(sidebar().classList.contains('sidebar-host--open')).toBe(true);
      expect(sidebar().classList.contains('sidebar-host--overlay')).toBe(false);
    });

    it('never shows a backdrop', () => {
      expect(backdrop()).toBeNull();
    });

    it('closes and reopens the sidebar with the header button', async () => {
      menuButton().click();
      await settle();
      expect(sidebar().classList.contains('sidebar-host--open')).toBe(false);

      menuButton().click();
      await settle();
      expect(sidebar().classList.contains('sidebar-host--open')).toBe(true);
    });

    it('keeps the sidebar open after navigating', async () => {
      await TestBed.inject(Router).navigateByUrl('/settings');
      await settle();

      expect(sidebar().classList.contains('sidebar-host--open')).toBe(true);
    });
  });

  describe('on tablet and phone', () => {
    beforeEach(() => render(true));

    it('starts with the sidebar closed and overlapping', () => {
      expect(sidebar().classList.contains('sidebar-host--open')).toBe(false);
      expect(sidebar().classList.contains('sidebar-host--overlay')).toBe(true);
    });

    it('opens the sidebar with a backdrop', async () => {
      menuButton().click();
      await settle();

      expect(sidebar().classList.contains('sidebar-host--open')).toBe(true);
      expect(backdrop()).not.toBeNull();
    });

    it('closes the sidebar when the backdrop is clicked', async () => {
      menuButton().click();
      await settle();

      backdrop()!.click();
      await settle();

      expect(sidebar().classList.contains('sidebar-host--open')).toBe(false);
      expect(backdrop()).toBeNull();
    });

    it('closes the sidebar after navigating', async () => {
      menuButton().click();
      await settle();

      await TestBed.inject(Router).navigateByUrl('/settings');
      await settle();

      expect(sidebar().classList.contains('sidebar-host--open')).toBe(false);
    });
  });

  it('follows the viewport when it becomes compact', async () => {
    await render(false);

    isCompact.set(true);
    await settle();

    expect(sidebar().classList.contains('sidebar-host--open')).toBe(false);
    expect(sidebar().classList.contains('sidebar-host--overlay')).toBe(true);
  });

  it('opens the sidebar again when the viewport becomes wide', async () => {
    await render(true);

    isCompact.set(false);
    await settle();

    expect(sidebar().classList.contains('sidebar-host--open')).toBe(true);
    expect(sidebar().classList.contains('sidebar-host--overlay')).toBe(false);
  });
});
