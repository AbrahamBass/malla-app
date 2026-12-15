import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideNzIcons } from 'ng-zorro-antd/icon';
import { Session } from '../../core/session/session';
import { aSession } from '../../core/session/testing';
import { NAV_ICONS } from './nav-icons';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class BlankPage {}

describe('Sidebar', () => {
  let fixture: ComponentFixture<Sidebar>;
  let element: HTMLElement;

  const items = (): HTMLElement[] => Array.from(element.querySelectorAll('li[nz-menu-item]'));
  const labels = (): (string | undefined)[] => items().map((item) => item.textContent?.trim());
  const aside = (): HTMLElement => element.querySelector('aside')!;

  async function render(isOpen = true, isOverlay = false): Promise<void> {
    fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('isOpen', isOpen);
    fixture.componentRef.setInput('isOverlay', isOverlay);
    element = fixture.nativeElement;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [
        provideRouter([
          { path: 'availability', component: BlankPage },
          { path: 'calendar', component: BlankPage },
          { path: 'classes', component: BlankPage },
          { path: 'dynamic-rates', component: BlankPage },
          { path: 'cash-report', component: BlankPage },
          { path: 'settings', component: BlankPage },
          { path: 'subscription', component: BlankPage },
          { path: 'platform', component: BlankPage },
        ]),
        provideNzIcons(NAV_ICONS),
      ],
    }).compileComponents();
  });

  it('hides the administration pages from a receptionist', async () => {
    TestBed.inject(Session).start(aSession('receptionist'));

    await render();

    expect(labels()).toEqual(['Calendario', 'Clases', 'Reporte de caja']);
    TestBed.inject(Session).end();
  });

  it('shows the classes to an administrator', async () => {
    TestBed.inject(Session).start(aSession('admin'));

    await render();

    expect(labels()).toContain('Clases');
    TestBed.inject(Session).end();
  });

  it('shows the subscription to an administrator', async () => {
    TestBed.inject(Session).start(aSession('admin'));

    await render();

    expect(labels()).toContain('Suscripción');
    TestBed.inject(Session).end();
  });

  it('hides the subscription from a receptionist', async () => {
    TestBed.inject(Session).start(aSession('receptionist'));

    await render();

    expect(labels()).not.toContain('Suscripción');
    TestBed.inject(Session).end();
  });

  it('shows only the businesses item to the platform owner', async () => {
    TestBed.inject(Session).start(aSession('platform'));

    await render();

    expect(labels()).toEqual(['Negocios']);
    expect(element.querySelector('li[nz-menu-item] a')?.getAttribute('href')).toBe('/platform');
    TestBed.inject(Session).end();
  });

  it('draws the custom icon of the businesses item', async () => {
    TestBed.inject(Session).start(aSession('platform'));

    await render();

    expect(items()[0].querySelector('nz-icon svg')).not.toBeNull();
    TestBed.inject(Session).end();
  });

  it.each(['admin', 'receptionist'] as const)('never shows businesses to a %s', async (role) => {
    TestBed.inject(Session).start(aSession(role));

    await render();

    expect(labels()).not.toContain('Negocios');
    TestBed.inject(Session).end();
  });

  it('exposes a navigation landmark with an accessible name', async () => {
    await render();

    expect(element.querySelector('nav')?.getAttribute('aria-label')).toBe('Navegación principal');
  });

  it('lists the navigation items in order', async () => {
    await render();

    expect(labels()).toEqual([
      'Calendario',
      'Clases',
      'Disponibilidad',
      'Tarifas dinámicas',
      'Reporte de caja',
      'Configuración',
      'Suscripción',
    ]);
  });

  it('links every item to its route', async () => {
    await render();

    const hrefs = Array.from(element.querySelectorAll('li[nz-menu-item] a')).map((link) =>
      link.getAttribute('href'),
    );

    expect(hrefs).toEqual([
      '/calendar',
      '/classes',
      '/availability',
      '/dynamic-rates',
      '/cash-report',
      '/settings',
      '/subscription',
    ]);
  });

  it('draws a custom svg icon for every item', async () => {
    await render();

    expect(items().every((item) => item.querySelector('nz-icon svg') !== null)).toBe(true);
  });

  it('marks the item of the current route as selected', async () => {
    await TestBed.inject(Router).navigateByUrl('/settings');
    await render();

    const selected = items().map((item) => item.classList.contains('ant-menu-item-selected'));

    expect(selected).toEqual([false, false, false, false, false, true, false]);
  });

  it('moves the selection when the route changes', async () => {
    await TestBed.inject(Router).navigateByUrl('/settings');
    await render();

    await TestBed.inject(Router).navigateByUrl('/dynamic-rates');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const selected = items().map((item) => item.classList.contains('ant-menu-item-selected'));
    expect(selected).toEqual([false, false, false, true, false, false, false]);
  });

  it('is reachable when open', async () => {
    await render(true);

    expect(aside().hasAttribute('inert')).toBe(false);
    expect(element.classList.contains('sidebar-host--open')).toBe(true);
  });

  it('is hidden from keyboard and assistive tech when closed', async () => {
    await render(false);

    expect(aside().hasAttribute('inert')).toBe(true);
    expect(element.classList.contains('sidebar-host--open')).toBe(false);
  });

  it('uses the overlay mode when requested', async () => {
    await render(true, true);

    expect(element.classList.contains('sidebar-host--overlay')).toBe(true);
  });

  it('stays fixed below the header while the page scrolls', async () => {
    await render();

    const style = getComputedStyle(element);

    expect(style.position).toBe('sticky');
    expect(style.top).toBe('48px');
  });

  it('is fixed to the viewport in overlay mode', async () => {
    await render(true, true);

    expect(getComputedStyle(element).position).toBe('fixed');
  });

  it('is part of the layout by default', async () => {
    await render();

    expect(element.classList.contains('sidebar-host--overlay')).toBe(false);
  });
});
