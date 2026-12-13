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
import { Session } from '../../core/session/session';
import { aSession } from '../../core/session/testing';
import { UserRole } from '../../core/session/user-session';
import { SubscriptionNotice } from '../../core/subscription-notice';
import { FakeSubscriptionNotice } from '../../core/testing/fake-subscription-notice';
import { provideUiTesting } from '../../shared/testing/provide-ui-testing';
import { NAV_ICONS } from '../sidebar/nav-icons';
import { Viewport } from '../viewport';
import { Shell } from './shell';

@Component({ template: '' })
class BlankPage {}

describe('Shell', () => {
  let fixture: ComponentFixture<Shell>;
  let element: HTMLElement;
  let isCompact: ReturnType<typeof signal<boolean>>;
  let notice: FakeSubscriptionNotice;

  const menuButton = (): HTMLButtonElement =>
    element.querySelector<HTMLButtonElement>('button[aria-label="Abrir o cerrar el menú"]')!;
  const sidebar = (): HTMLElement => element.querySelector('app-sidebar')!;
  const backdrop = (): HTMLElement | null => element.querySelector('.shell__backdrop');

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(compact: boolean, role: UserRole | null = null): Promise<void> {
    isCompact = signal(compact);
    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([
          { path: 'settings', component: BlankPage },
          { path: 'subscription', component: BlankPage },
        ]),
        ...provideUiTesting(),
        { provide: SubscriptionNotice, useValue: notice },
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
    if (role) {
      TestBed.inject(Session).start(aSession(role));
    }
    fixture = TestBed.createComponent(Shell);
    element = fixture.nativeElement;
    await settle();
  }

  beforeEach(() => {
    sessionStorage.clear();
    notice = new FakeSubscriptionNotice();
  });

  afterEach(() => sessionStorage.clear());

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

  describe('subscription', () => {
    it('loads the subscription for an administrator', async () => {
      await render(false, 'admin');

      expect(notice.refreshCalls).toBe(1);
    });

    it('loads the subscription for a receptionist', async () => {
      await render(false, 'receptionist');

      expect(notice.refreshCalls).toBe(1);
    });

    it('does not load the subscription for the platform owner', async () => {
      await render(false, 'platform');

      expect(notice.refreshCalls).toBe(0);
    });

    it('does not load the subscription without a user', async () => {
      await render(false);

      expect(notice.refreshCalls).toBe(0);
    });

    it('stays on the page when access is not blocked', async () => {
      await render(false, 'admin');

      expect(TestBed.inject(Router).url).toBe('/');
    });

    it('opens the subscription page when access is blocked', async () => {
      notice.isBlocked.set(true);

      await render(false, 'admin');

      expect(TestBed.inject(Router).url).toBe('/subscription');
    });

    it('shows no banner without a notice', async () => {
      await render(false, 'admin');

      expect(element.querySelector('nz-content nz-alert')).toBeNull();
    });

    it('shows the banner above the page content when there is a notice', async () => {
      notice.notice.set({ kind: 'grace', daysLeft: 3, deadline: null, canPay: true });

      await render(false, 'admin');

      const content = element.querySelector('nz-content')!;
      expect(content.firstElementChild?.tagName).toBe('APP-SUBSCRIPTION-BANNER');
      expect(content.querySelector('nz-alert')).not.toBeNull();
      expect(content.querySelector('router-outlet')).not.toBeNull();
    });
  });
});
