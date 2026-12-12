import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { PublicProfile } from '../../domain/public-profile';
import { aPhoto, anEmptyPublicProfile, aPublicProfile } from '../../testing/a-public-profile';
import { FakePublicProfileRepository } from '../../testing/fake-public-profile-repository';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { PublicProfileCard } from './public-profile-card';

describe('PublicProfileCard', () => {
  let repository: FakePublicProfileRepository;
  let fixture: ComponentFixture<PublicProfileCard>;
  let element: HTMLElement;

  const text = () => element.textContent ?? '';
  const field = (id: string) => element.querySelector<HTMLInputElement>(`#public-profile-${id}`);
  const buttonNamed = (label: string) =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );
  const photoButton = (label: string, index = 0) =>
    element.querySelectorAll<HTMLButtonElement>(`button[aria-label="${label}"]`)[index];
  const photoCount = () => element.querySelectorAll('figure.photo').length;
  const alertText = () => element.querySelector('p.failure')?.textContent ?? '';

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  function create(initial: PublicProfile): void {
    repository = new FakePublicProfileRepository(initial);
    TestBed.configureTestingModule({
      imports: [PublicProfileCard],
      providers: provideSettingsTesting({ ...createSettingsFakes(), publicProfile: repository }),
    });
    fixture = TestBed.createComponent(PublicProfileCard);
    element = fixture.nativeElement;
  }

  async function render(initial: PublicProfile): Promise<void> {
    create(initial);
    await settle();
  }

  async function type(id: string, value: string): Promise<void> {
    const input = field(id) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  async function submitForm(): Promise<void> {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await settle();
  }

  async function chooseFile(file: File): Promise<void> {
    const input = element.querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await settle();
  }

  it('shows a skeleton while the profile loads', async () => {
    create(aPublicProfile());

    fixture.detectChanges();

    expect(element.querySelector('nz-skeleton')).not.toBeNull();
    await settle();
    expect(element.querySelector('nz-skeleton')).toBeNull();
  });

  it('explains what the directory is', async () => {
    await render(aPublicProfile());

    expect(text()).toContain(
      'Así te verán los jugadores en el directorio de Malla. Tu perfil se publica solo después de que lo revisemos.',
    );
  });

  it('fills the form with the saved profile', async () => {
    await render(aPublicProfile());

    expect(field('city')?.value).toBe('Medellín');
    expect(field('department')?.value).toBe('Antioquia');
    expect(field('address')?.value).toBe('Calle 10 # 20-30');
    expect(field('description')?.value).toBe('Canchas sintéticas con parqueadero.');
    expect(field('whatsapp')?.value).toBe('3001234567');
    expect(text()).toContain('Fútbol 5');
  });

  it('shows the description counter', async () => {
    await render(aPublicProfile({ description: 'Hola' }));

    expect(element.querySelector('#public-profile-description-counter')?.textContent?.trim()).toBe(
      '4/1000',
    );
  });

  it('hints how players will use the whatsapp number', async () => {
    await render(aPublicProfile());

    expect(text()).toContain('Con este número los jugadores te escribirán para reservar');
  });

  it('labels a draft', async () => {
    await render(aPublicProfile({ status: 'draft' }));
    expect(element.querySelector('#public-profile-status')?.textContent).toContain('Borrador');
  });

  it('labels a profile in review', async () => {
    await render(aPublicProfile({ status: 'pending_review' }));

    expect(element.querySelector('#public-profile-status')?.textContent).toContain('En revisión');
    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(true);
  });

  it('shows the public link when published', async () => {
    await render(
      aPublicProfile({ status: 'published', publicUrl: 'https://malla.test/club-malla' }),
    );

    const link = element.querySelector<HTMLAnchorElement>(
      'a[href="https://malla.test/club-malla"]',
    );
    expect(element.querySelector('#public-profile-status')?.textContent).toContain('Publicado');
    expect(link?.textContent).toContain('Ver mi página pública');
  });

  it('does not show the public link before publishing', async () => {
    await render(aPublicProfile({ status: 'draft', publicUrl: 'https://malla.test/club-malla' }));

    expect(text()).not.toContain('Ver mi página pública');
  });

  it('shows the rejection reason when rejected', async () => {
    await render(aPublicProfile({ status: 'rejected', rejectionReason: 'Las fotos son borrosas' }));

    expect(element.querySelector('#public-profile-status')?.textContent).toContain('Rechazado');
    expect(element.querySelector('nz-alert')?.textContent).toContain('Las fotos son borrosas');
  });

  it('does not show a rejection alert for a draft', async () => {
    await render(aPublicProfile({ status: 'draft' }));

    expect(element.querySelector('nz-alert')).toBeNull();
  });

  it('lists what is missing in plain Spanish', async () => {
    await render(anEmptyPublicProfile());

    const missing = element.querySelector('#public-profile-missing')?.textContent ?? '';
    expect(missing).toContain('Ciudad');
    expect(missing).toContain('Dirección');
    expect(missing).toContain('Descripción');
    expect(missing).toContain('WhatsApp');
    expect(missing).toContain('Al menos un deporte');
    expect(missing).toContain('Al menos una foto');
    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(true);
  });

  it('enables the review request for a complete draft', async () => {
    await render(aPublicProfile({ status: 'draft', canSubmit: true }));

    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(false);
    expect(element.querySelector('#public-profile-missing')).toBeNull();
  });

  it('enables the review request for a rejected profile', async () => {
    await render(aPublicProfile({ status: 'rejected', canSubmit: true }));

    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(false);
  });

  it('disables the review request for a published profile', async () => {
    await render(aPublicProfile({ status: 'published', canSubmit: true }));

    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(true);
  });

  it('sends the profile to review', async () => {
    await render(aPublicProfile({ status: 'draft', canSubmit: true }));

    buttonNamed('Enviar a revisión')?.click();
    await settle();

    expect(element.querySelector('#public-profile-status')?.textContent).toContain('En revisión');
  });

  it('blocks the review request while there are unsaved changes', async () => {
    await render(aPublicProfile({ status: 'draft', canSubmit: true }));

    await type('city', 'Cali');

    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(true);
  });

  it('disables saving while a required field is empty', async () => {
    await render(aPublicProfile());

    await type('city', '');

    expect(buttonNamed('Guardar')?.disabled).toBe(true);
  });

  it('disables saving when the whatsapp number is not 10 to 15 digits', async () => {
    await render(aPublicProfile());

    await type('whatsapp', '300 123');

    expect(buttonNamed('Guardar')?.disabled).toBe(true);
  });

  it('keeps the saved values after saving', async () => {
    await render(aPublicProfile());
    await type('city', 'Cali');

    await submitForm();

    const saved = await repository.get();
    expect(saved.city).toBe('Cali');
    expect(field('city')?.value).toBe('Cali');
    expect(buttonNamed('Enviar a revisión')?.disabled).toBe(false);
  });

  it('explains why the profile could not be sent', async () => {
    await render(aPublicProfile({ status: 'draft', canSubmit: true }));
    repository.rejection = 'PROFILE_INCOMPLETE';

    buttonNamed('Enviar a revisión')?.click();
    await settle();

    expect(alertText()).toContain('Completa los datos obligatorios');
  });

  it('shows the photos with the cover tag on the first one only', async () => {
    const photos = [aPhoto({ id: 'a', position: 0 }), aPhoto({ id: 'b', position: 1 })];

    await render(aPublicProfile({ photos }));

    const images = Array.from(element.querySelectorAll<HTMLImageElement>('figure.photo img'));
    expect(images.map((image) => image.getAttribute('src'))).toEqual([
      'https://cdn.test/a-400.webp',
      'https://cdn.test/b-400.webp',
    ]);
    expect(element.querySelectorAll('.photo__cover')).toHaveLength(1);
    expect(element.querySelector('figure.photo .photo__cover')?.textContent).toContain('Portada');
    expect(text()).toContain('Fotos (2/8)');
  });

  it('moves a photo to the cover position', async () => {
    const photos = [aPhoto({ id: 'a', position: 0 }), aPhoto({ id: 'b', position: 1 })];
    await render(aPublicProfile({ photos }));

    photoButton('Mover antes', 1).click();
    await settle();

    const images = Array.from(element.querySelectorAll<HTMLImageElement>('figure.photo img'));
    expect(images[0].getAttribute('src')).toBe('https://cdn.test/b-400.webp');
    expect(repository.reorders).toEqual([['b', 'a']]);
  });

  it('cannot move the cover earlier nor the last photo later', async () => {
    const photos = [aPhoto({ id: 'a', position: 0 }), aPhoto({ id: 'b', position: 1 })];
    await render(aPublicProfile({ photos }));

    expect(photoButton('Mover antes', 0).disabled).toBe(true);
    expect(photoButton('Mover después', 1).disabled).toBe(true);
    expect(photoButton('Mover después', 0).disabled).toBe(false);
  });

  it('asks for confirmation before deleting a photo', async () => {
    await render(aPublicProfile());

    photoButton('Eliminar foto').click();
    await settle();

    expect(document.body.querySelector('.ant-modal')?.textContent).toContain('dejará de mostrarse');
    expect(photoCount()).toBe(1);
  });

  it('keeps the photo when the confirmation is cancelled', async () => {
    await render(aPublicProfile());

    photoButton('Eliminar foto').click();
    await settle();
    confirmDialogCancelButton().click();
    await settle();

    expect(photoCount()).toBe(1);
  });

  it('deletes the photo once confirmed and asks for a new one', async () => {
    await render(aPublicProfile({ status: 'draft', canSubmit: true }));

    photoButton('Eliminar foto').click();
    await settle();
    confirmDialogConfirmButton().click();
    await settle();

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(photoCount()).toBe(0);
    });
    expect(element.querySelector('#public-profile-missing')?.textContent).toContain(
      'Al menos una foto',
    );
  });

  it('uploads a photo through the repository', async () => {
    await render(anEmptyPublicProfile());
    const file = new File(['x'], 'cancha.jpg', { type: 'image/jpeg' });

    await chooseFile(file);

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(repository.uploads).toEqual([file]);
      expect(photoCount()).toBe(1);
    });
  });

  it('explains a file that is not a valid image', async () => {
    await render(anEmptyPublicProfile());

    await chooseFile(new File(['x'], 'doc.pdf', { type: 'application/pdf' }));

    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(alertText()).toContain('La imagen no es válida. Usa JPG, PNG o WebP.');
    });
    expect(repository.uploads).toHaveLength(0);
  });

  it('disables the upload at the photo limit', async () => {
    const photos = Array.from({ length: 8 }, (_, index) =>
      aPhoto({ id: `p${index}`, position: index }),
    );

    await render(aPublicProfile({ photos }));

    expect(buttonNamed('Subir fotos')?.disabled).toBe(true);
    expect(text()).toContain('Fotos (8/8)');
  });

  it('shows the API error when the profile cannot be loaded', async () => {
    repository = new FakePublicProfileRepository();
    repository.isDown = true;
    TestBed.configureTestingModule({
      imports: [PublicProfileCard],
      providers: provideSettingsTesting({ ...createSettingsFakes(), publicProfile: repository }),
    });
    fixture = TestBed.createComponent(PublicProfileCard);
    element = fixture.nativeElement;

    await settle();

    expect(element.querySelector('nz-skeleton')).toBeNull();
    expect(alertText()).toContain('No fue posible completar la acción');
  });
});
