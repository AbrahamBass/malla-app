import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  aBlockedBusiness,
  aBusiness,
  aPaidBusiness,
  aSuspendedBusiness,
  someCredentials,
} from '../../testing/a-business';
import { FakePlatformRepository } from '../../testing/fake-platform-repository';
import { providePlatformTesting } from '../../testing/provide-platform-testing';
import { BusinessListPage } from './business-list-page';

@Component({ template: '' })
class BlankPage {}

describe('BusinessListPage', () => {
  let repository: FakePlatformRepository;
  let fixture: ComponentFixture<BusinessListPage>;
  let element: HTMLElement;
  let writeText: ReturnType<typeof vi.fn>;

  const text = (): string => element.textContent ?? '';
  const modalBody = (): string => document.body.querySelector('.ant-modal-body')?.textContent ?? '';
  const modalTitle = (): string =>
    document.body.querySelector('.ant-modal-title')?.textContent?.trim() ?? '';
  const modalOk = (): HTMLButtonElement =>
    document.body.querySelector<HTMLButtonElement>('.ant-modal-footer button.ant-btn-primary')!;
  const field = (id: string): HTMLInputElement => document.body.querySelector(`#${id}`)!;
  const rows = (): string[][] =>
    Array.from(element.querySelectorAll('nz-table tbody tr')).map((row) =>
      Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim() ?? ''),
    );
  const buttonNamed = (label: string): HTMLButtonElement | undefined =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );
  const searchBox = (): HTMLInputElement => element.querySelector('input[type="search"]')!;

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  function create(): void {
    TestBed.configureTestingModule({
      imports: [BusinessListPage],
      providers: [
        provideRouter([{ path: 'platform/:id', component: BlankPage }]),
        ...providePlatformTesting(repository),
      ],
    });
    fixture = TestBed.createComponent(BusinessListPage);
    element = fixture.nativeElement;
  }

  async function render(): Promise<void> {
    create();
    await settle();
  }

  async function type(input: HTMLInputElement, value: string): Promise<void> {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  async function fillNewBusiness(username = 'nuevo.admin'): Promise<void> {
    await type(field('new-business-name'), 'Canchas Nuevas');
    await type(field('new-business-owner'), 'Ana Gómez');
    await type(field('new-business-username'), username);
  }

  async function openNewBusiness(): Promise<void> {
    buttonNamed('Nuevo negocio')?.click();
    await settle();
  }

  beforeEach(() => {
    repository = new FakePlatformRepository();
    repository.businesses = [
      aBusiness({ id: 'b1', name: 'Canchas El Golazo', ownerUsername: 'golazo' }),
      aPaidBusiness({ id: 'b2', name: 'Pádel Norte', ownerUsername: 'norte' }),
      aBusiness({ id: 'b3', name: 'La Esquina', ownerUsername: 'esquina', access: 'grace' }),
      aBlockedBusiness({ id: 'b4', name: 'Fútbol Sur', ownerUsername: 'sur' }),
      aSuspendedBusiness({ id: 'b5', name: 'Tenis Club', ownerUsername: 'tenis' }),
    ];
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('shows a skeleton while the businesses load', async () => {
    create();

    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();
    await settle();
    expect(element.querySelector('nz-skeleton')).toBeNull();
  });

  it('titles the card and offers to create a business', async () => {
    await render();

    expect(element.querySelector('.ant-card-head-title')?.textContent?.trim()).toBe('Negocios');
    expect(buttonNamed('Nuevo negocio')).toBeDefined();
  });

  it('lists every business with its data', async () => {
    await render();

    expect(rows()[0]).toEqual([
      'Canchas El Golazo',
      'golazo',
      'Prueba',
      'Sin publicar',
      '10',
      '17 de enero de 2026',
      'No',
    ]);
    expect(rows()).toHaveLength(5);
  });

  it('shows the listing state of each business', async () => {
    repository.businesses = [
      aBusiness({ id: 'b1', name: 'Uno', listing: 'published' }),
      aBusiness({ id: 'b2', name: 'Dos', listing: 'hidden' }),
      aBusiness({ id: 'b3', name: 'Tres', listing: 'not_published' }),
    ];

    await render();

    expect(rows().map((row) => row[3])).toEqual(['Publicada', 'Oculta', 'Sin publicar']);
  });

  it('colors the access of each business', async () => {
    await render();

    const tags = Array.from(element.querySelectorAll('tbody tr td:nth-child(3) nz-tag')).map(
      (tag) => tag.textContent?.trim(),
    );
    expect(tags).toEqual(['Prueba', 'Activo', 'En gracia', 'Bloqueado', 'Suspendido']);
    expect(element.querySelector('.ant-tag-green')?.textContent?.trim()).toBe('Activo');
    expect(element.querySelector('.ant-tag-orange')?.textContent?.trim()).toBe('En gracia');
    expect(element.querySelector('.ant-tag-red')?.textContent?.trim()).toBe('Bloqueado');
  });

  it('shows a message when there are no businesses yet', async () => {
    repository.businesses = [];

    await render();

    expect(text()).toContain('No hay negocios todavía');
    expect(element.querySelector('nz-table')).toBeNull();
    expect(element.querySelector('input[type="search"]')).toBeNull();
  });

  it('explains when the businesses cannot be loaded and offers to retry', async () => {
    repository.isDown = true;
    await render();

    expect(text()).toContain('No fue posible cargar los negocios.');

    repository.isDown = false;
    buttonNamed('Reintentar')?.click();
    await settle();

    expect(rows()).toHaveLength(5);
  });

  it('searches by business name', async () => {
    await render();

    await type(searchBox(), 'padel');

    expect(rows().map((row) => row[0])).toEqual(['Pádel Norte']);
  });

  it('searches by username', async () => {
    await render();

    await type(searchBox(), 'tenis');

    expect(rows().map((row) => row[0])).toEqual(['Tenis Club']);
  });

  it('says so when nothing matches the search', async () => {
    await render();

    await type(searchBox(), 'zzz');

    expect(text()).toContain('Ningún negocio coincide con la búsqueda.');
    expect(rows()).toEqual([]);
  });

  it('shows everything again when the search is cleared', async () => {
    await render();
    await type(searchBox(), 'zzz');

    await type(searchBox(), '');

    expect(rows()).toHaveLength(5);
  });

  it('filters the businesses in grace', async () => {
    await render();

    const radios = Array.from(element.querySelectorAll<HTMLLabelElement>('label[nz-radio-button]'));
    radios.find((radio) => radio.textContent?.includes('En gracia'))?.click();
    await settle();

    expect(rows().map((row) => row[0])).toEqual(['La Esquina']);
  });

  it('filters the blocked and suspended businesses', async () => {
    await render();

    const radios = Array.from(element.querySelectorAll<HTMLLabelElement>('label[nz-radio-button]'));
    radios.find((radio) => radio.textContent?.includes('Bloqueados'))?.click();
    await settle();

    expect(rows().map((row) => row[0])).toEqual(['Fútbol Sur', 'Tenis Club']);
  });

  it('labels the three quick filters', async () => {
    await render();

    const labels = Array.from(element.querySelectorAll('label[nz-radio-button]')).map((label) =>
      label.textContent?.trim(),
    );
    expect(labels).toEqual(['Todos', 'En gracia', 'Bloqueados']);
  });

  it('opens the detail when a row is clicked', async () => {
    await render();

    element.querySelector<HTMLElement>('nz-table tbody tr')?.click();
    await settle();

    expect(TestBed.inject(Router).url).toBe('/platform/b1');
  });

  it('links the business name to its detail', async () => {
    await render();

    const link = element.querySelector('nz-table tbody tr a');

    expect(link?.getAttribute('href')).toBe('/platform/b1');
  });

  describe('new business', () => {
    it('opens a form for the business, the owner and the username', async () => {
      await render();

      await openNewBusiness();

      expect(modalTitle()).toBe('Nuevo negocio');
      expect(field('new-business-name')).not.toBeNull();
      expect(field('new-business-owner')).not.toBeNull();
      expect(field('new-business-username')).not.toBeNull();
    });

    it('does not create anything with an empty form', async () => {
      await render();
      await openNewBusiness();

      modalOk().click();
      await settle();

      expect(repository.created).toEqual([]);
      expect(modalTitle()).toBe('Nuevo negocio');
      expect(modalBody()).toContain('Ingresa el nombre del negocio');
    });

    it('does not create a business with an invalid username', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness('no valido');

      modalOk().click();
      await settle();

      expect(repository.created).toEqual([]);
      expect(modalBody()).toContain('El usuario debe tener de 3 a 60 caracteres válidos');
    });

    it('creates the business with the data typed', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness();

      modalOk().click();
      await settle();

      expect(repository.created).toEqual([
        { businessName: 'Canchas Nuevas', fullName: 'Ana Gómez', username: 'nuevo.admin' },
      ]);
    });

    it('reloads the list after creating', async () => {
      await render();
      const before = repository.listCalls;
      await openNewBusiness();
      await fillNewBusiness();

      modalOk().click();
      await settle();

      expect(repository.listCalls).toBe(before + 1);
    });

    it('shows the credentials once with a warning', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness();

      modalOk().click();
      await settle();

      const credentials = someCredentials();
      expect(modalTitle()).toBe('Negocio creado');
      expect(modalBody()).toContain('Guarda estos datos: no se volverán a mostrar');
      expect(field('credential-username').value).toBe(credentials.username);
      expect(field('credential-temporaryPassword').value).toBe(credentials.temporaryPassword);
      expect(field('credential-agentToken').value).toBe(credentials.agentToken);
      expect(modalBody()).toContain('La prueba gratis termina el 30 de enero de 2026.');
    });

    it('copies each credential to the clipboard', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness();
      modalOk().click();
      await settle();

      const copyButtons = Array.from(
        document.body.querySelectorAll<HTMLButtonElement>('.ant-modal-body button'),
      );
      copyButtons[1].click();
      await settle();

      expect(writeText).toHaveBeenCalledWith(someCredentials().temporaryPassword);
      expect(copyButtons[1].textContent?.trim()).toBe('Copiado');
    });

    it('explains how to copy by hand when the clipboard is not available', async () => {
      writeText.mockRejectedValue(new Error('denied'));
      await render();
      await openNewBusiness();
      await fillNewBusiness();
      modalOk().click();
      await settle();

      document.body.querySelector<HTMLButtonElement>('.ant-modal-body button')?.click();
      await settle();

      expect(modalBody()).toContain('No se pudo copiar');
    });

    it('closes the credentials and forgets them once saved', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness();
      modalOk().click();
      await settle();

      modalOk().click();
      await settle();

      expect(modalBody()).toBe('');
      expect(document.body.textContent).not.toContain(someCredentials().temporaryPassword);
    });

    it('cannot be closed by accident while showing the credentials', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness();
      modalOk().click();
      await settle();

      expect(document.body.querySelector('.ant-modal-close')).toBeNull();
      expect(
        document.body.querySelector('.ant-modal-footer button:not(.ant-btn-primary)'),
      ).toBeNull();
    });

    it('explains when the username is already taken and keeps the form open', async () => {
      repository.rejection = 'USERNAME_TAKEN';
      await render();
      await openNewBusiness();
      await fillNewBusiness();

      modalOk().click();
      await settle();

      expect(modalTitle()).toBe('Nuevo negocio');
      expect(modalBody()).toContain('Ese usuario ya existe. Elige otro.');
      expect(document.body.querySelector('#credential-username')).toBeNull();
    });

    it('closes the form without creating when cancelled', async () => {
      await render();
      await openNewBusiness();

      document.body
        .querySelector<HTMLButtonElement>('.ant-modal-footer button:not(.ant-btn-primary)')
        ?.click();
      await settle();

      expect(modalBody()).toBe('');
      expect(repository.created).toEqual([]);
    });

    it('starts with an empty form every time it opens', async () => {
      await render();
      await openNewBusiness();
      await fillNewBusiness();
      document.body
        .querySelector<HTMLButtonElement>('.ant-modal-footer button:not(.ant-btn-primary)')
        ?.click();
      await settle();

      await openNewBusiness();

      expect(field('new-business-name').value).toBe('');
    });
  });
});
