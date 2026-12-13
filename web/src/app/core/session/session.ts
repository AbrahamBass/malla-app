import { computed, Injectable, signal } from '@angular/core';
import { SessionUser, UserSession } from './user-session';

export const SESSION_KEY = 'sportta.session';

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly current = signal<UserSession | null>(restore());

  readonly user = computed(() => this.current()?.user ?? null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');
  readonly isPlatform = computed(() => this.user()?.role === 'platform');
  readonly mustChangePassword = computed(() => this.user()?.mustChangePassword === true);

  start(session: UserSession): void {
    this.current.set(session);
    persist(() => sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)));
  }

  updateUser(user: SessionUser): void {
    const session = this.current();
    if (session) {
      this.start({ ...session, user });
    }
  }

  completePasswordChange(): void {
    this.setMustChangePassword(false);
  }

  requirePasswordChange(): void {
    this.setMustChangePassword(true);
  }

  end(): void {
    this.current.set(null);
    persist(() => sessionStorage.removeItem(SESSION_KEY));
  }

  token(): string | null {
    const session = this.current();
    return session && !isExpired(session) ? session.token : null;
  }

  private setMustChangePassword(mustChangePassword: boolean): void {
    const user = this.user();
    if (user) {
      this.updateUser({ ...user, mustChangePassword });
    }
  }
}

function isExpired(session: UserSession): boolean {
  return Date.parse(session.expiresAt) <= Date.now();
}

function restore(): UserSession | null {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    const session: UserSession | null = saved ? JSON.parse(saved) : null;
    return session && !isExpired(session) ? session : null;
  } catch {
    return null;
  }
}

function persist(write: () => void): boolean {
  try {
    write();
    return true;
  } catch {
    return false;
  }
}
