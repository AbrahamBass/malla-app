import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Session } from '../../../../core/session/session';
import { aSession } from '../../../../core/session/testing';
import { createClassesFakes, provideClassesTesting } from '../../testing/provide-classes-testing';
import { ClassesPage } from './classes-page';

describe('ClassesPage', () => {
  let fixture: ComponentFixture<ClassesPage>;
  let element: HTMLElement;

  const tabLabels = () =>
    Array.from(element.querySelectorAll('.ant-tabs-tab')).map((tab) => tab.textContent?.trim());

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  async function render(role: 'admin' | 'receptionist'): Promise<void> {
    TestBed.inject(Session).start(aSession(role));
    fixture = TestBed.createComponent(ClassesPage);
    element = fixture.nativeElement;
    await settle();
  }

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [ClassesPage],
      providers: provideClassesTesting(createClassesFakes()),
    });
  });

  afterEach(() => {
    TestBed.inject(Session).end();
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('shows the Clases and Profes tabs to an administrator', async () => {
    await render('admin');

    expect(tabLabels()).toEqual(['Clases', 'Profes']);
  });

  it('shows only the Clases tab to a receptionist', async () => {
    await render('receptionist');

    expect(tabLabels()).toEqual(['Clases']);
  });

  it('opens on the week of classes', async () => {
    await render('admin');

    expect(element.querySelector('app-class-week')).not.toBeNull();
    expect(element.textContent).toContain('Clases de la semana');
  });

  it('shows the instructors when the Profes tab is chosen', async () => {
    await render('admin');

    element.querySelectorAll<HTMLElement>('.ant-tabs-tab')[1].click();
    await settle();

    expect(element.querySelector('app-instructor-list')).not.toBeNull();
    expect(element.textContent).toContain('Carlos Peña');
  });

  it('does not render the instructors for a receptionist', async () => {
    await render('receptionist');

    expect(element.querySelector('app-instructor-list')).toBeNull();
    expect(element.textContent).not.toContain('Nuevo profe');
  });
});
