import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  confirmDialogCancelButton,
  confirmDialogConfirmButton,
} from '../../../../shared/ui/confirm-dialog/confirm-dialog-buttons';
import { PublicProfile } from '../../domain/public-profile';
import {
  aCourtListing,
  anEmptyPublicProfile,
  anImage,
  aPublicProfile,
} from '../../testing/a-public-profile';
import { FakePublicProfileRepository } from '../../testing/fake-public-profile-repository';
import {
  createSettingsFakes,
  provideSettingsTesting,
} from '../../testing/provide-settings-testing';
import { PublicProfileCard } from './public-profile-card';

const MEGABYTE = 1024 * 1024;

describe('PublicProfileCard', () => {
  let repository: FakePublicProfileRepository;
  let fixture: ComponentFixture<PublicProfileCard>;
  let element: HTMLElement;
  let writeText: ReturnType<typeof vi.fn>;

  const text = () => element.textContent ?? '';
  const field = (id: string) => element.querySelector<HTMLInputElement>(`#public-profile-${id}`);
  const publishSwitch = () => element.querySelector<HTMLButtonElement>('#public-profile-published');
  const courtSwitch = (courtId: string) =>
    element.querySelector<HTMLButtonElement>(`#court-switch-${courtId}`);
  const buttonNamed = (label: string) =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );
  const galleries = () => Array.from(element.querySelectorAll('app-image-gallery'));
  const gallery = (index: number) => galleries()[index] as HTMLElement;
  const photos = (index: number) => gallery(index).querySelectorAll('li.photo');
  const photoButton = (galleryIndex: number, label: string, photoIndex = 0) =>
    gallery(galleryIndex).querySelectorAll<HTMLButtonElement>(`button[aria-label="${label}"]`)[
      photoIndex
    ];
  const galleryAlert = (index: number) =>
    gallery(index).querySelector('[role="alert"]')?.textContent ?? '';
  const cardAlert = () => element.querySelector('p.failure')?.textContent ?? '';
  const missingList = () => element.querySelector('#public-profile-missing');

  async function settle(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
    fixture.detectChanges();
  }

  function create(initial: PublicProfile): void {
    createWith(new FakePublicProfileRepository(initial));
  }

  function createWith(fake: FakePublicProfileRepository): void {
    repository = fake;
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

  async function chooseFiles(galleryIndex: number, files: File[]): Promise<void> {
    const input = gallery(galleryIndex).querySelector<HTMLInputElement>('input[type="file"]');
    Object.defineProperty(input, 'files', { value: files, configurable: true });
    input?.dispatchEvent(new Event('change'));
    await settle();
  }

  const aJpeg = (size = 1000) =>
    new File([new Uint8Array(size)], 'cancha.jpg', { type: 'image/jpeg' });

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  describe('loading', () => {
    it('shows a skeleton while the profile loads', async () => {
      create(aPublicProfile());

      fixture.detectChanges();

      expect(element.querySelector('nz-skeleton')).not.toBeNull();
      await settle();
      expect(element.querySelector('nz-skeleton')).toBeNull();
    });

    it('shows the API error when the profile cannot be loaded', async () => {
      const down = new FakePublicProfileRepository();
      down.isDown = true;
      createWith(down);

      await settle();

      expect(element.querySelector('nz-skeleton')).toBeNull();
      expect(cardAlert()).toContain('No fue posible completar la acción');
      expect(element.querySelector('form')).toBeNull();
    });
  });

  describe('form', () => {
    it('fills the form with the saved profile', async () => {
      await render(aPublicProfile());

      expect(field('city')?.value).toBe('Medellín');
      expect(field('address')?.value).toBe('Calle 10 # 20-30');
      expect(field('description')?.value).toBe('Canchas sintéticas con parqueadero y cafetería.');
      expect(field('whatsapp')?.value).toBe('573001234567');
    });

    it('shows the description counter', async () => {
      await render(aPublicProfile({ description: 'Hola' }));

      expect(
        element.querySelector('#public-profile-description-counter')?.textContent?.trim(),
      ).toBe('4/1000');
    });

    it('updates the counter while typing', async () => {
      await render(aPublicProfile({ description: '' }));

      await type('description', 'Una descripción');

      expect(
        element.querySelector('#public-profile-description-counter')?.textContent?.trim(),
      ).toBe('15/1000');
    });

    it('explains that the whatsapp number needs the country code', async () => {
      await render(aPublicProfile());

      expect(text()).toContain('código de país');
    });

    it('disables saving when the whatsapp number is not 10 to 15 digits', async () => {
      await render(aPublicProfile());

      await type('whatsapp', '300 123');

      expect(buttonNamed('Guardar')?.disabled).toBe(true);
    });

    it('allows saving an empty whatsapp number while drafting', async () => {
      await render(anEmptyPublicProfile());

      expect(buttonNamed('Guardar')?.disabled).toBe(false);
    });

    it('saves the edited fields without publishing', async () => {
      await render(aPublicProfile());
      await type('city', '  Cali ');

      await submitForm();

      expect(repository.saved).toEqual([
        {
          city: 'Cali',
          address: 'Calle 10 # 20-30',
          description: 'Canchas sintéticas con parqueadero y cafetería.',
          whatsapp: '573001234567',
          isPublished: false,
        },
      ]);
      expect(field('city')?.value).toBe('Cali');
    });

    it('can save the other fields while the profile is incomplete', async () => {
      await render(anEmptyPublicProfile());
      await type('city', 'Cali');

      await submitForm();

      expect(repository.saved).toHaveLength(1);
      expect(repository.saved[0].city).toBe('Cali');
    });
  });

  describe('publishing', () => {
    it('lists what is missing to publish', async () => {
      await render(anEmptyPublicProfile());

      const missing = missingList()?.textContent ?? '';
      expect(missing).toContain('Para publicar te falta:');
      expect(missing).toContain('Escribe la ciudad de tu centro.');
      expect(missing).toContain('Agrega una foto a la cancha Cancha 1.');
    });

    it('shows no checklist when nothing is missing', async () => {
      await render(aPublicProfile());

      expect(missingList()).toBeNull();
    });

    it('disables the switch while the profile cannot be published', async () => {
      await render(anEmptyPublicProfile());

      expect(publishSwitch()?.disabled).toBe(true);
    });

    it('enables the switch when the profile can be published', async () => {
      await render(aPublicProfile());

      expect(publishSwitch()?.disabled).toBe(false);
    });

    it('publishes after turning the switch on and saving', async () => {
      await render(aPublicProfile());

      publishSwitch()?.click();
      await settle();
      await submitForm();

      expect(repository.saved[0].isPublished).toBe(true);
      expect(publishSwitch()?.classList).toContain('ant-switch-checked');
    });

    it('does not publish until the form is saved', async () => {
      await render(aPublicProfile());

      publishSwitch()?.click();
      await settle();

      expect(repository.saved).toEqual([]);
    });

    it('shows the public link with a copy button once published', async () => {
      await render(aPublicProfile({ isPublished: true, publicUrl: 'https://malla.test/club' }));

      const link = element.querySelector<HTMLAnchorElement>('#public-profile-link a');
      expect(link?.getAttribute('href')).toBe('https://malla.test/club');
      expect(buttonNamed('Copiar enlace')).toBeDefined();
    });

    it('copies the public link', async () => {
      await render(aPublicProfile({ isPublished: true, publicUrl: 'https://malla.test/club' }));

      buttonNamed('Copiar enlace')?.click();
      await settle();

      expect(writeText).toHaveBeenCalledWith('https://malla.test/club');
      expect(buttonNamed('Copiado')).toBeDefined();
    });

    it('reports when the link cannot be copied', async () => {
      writeText.mockRejectedValue(new Error('denied'));
      await render(aPublicProfile({ isPublished: true, publicUrl: 'https://malla.test/club' }));

      buttonNamed('Copiar enlace')?.click();
      await settle();

      expect(buttonNamed('No se pudo copiar')).toBeDefined();
    });

    it('shows no public link before publishing', async () => {
      await render(aPublicProfile({ isPublished: false, publicUrl: null }));

      expect(element.querySelector('#public-profile-link')).toBeNull();
    });

    it('shows the list the API sent when publishing is refused with 409', async () => {
      await render(aPublicProfile({ canPublish: true, description: 'Muy corta' }));
      publishSwitch()?.click();
      await settle();

      await submitForm();

      expect(cardAlert()).toContain('Aún faltan datos para publicar tu centro');
      expect(missingList()?.textContent).toContain(
        'Escribe una descripción de al menos 20 caracteres.',
      );
    });

    it('turns the switch back off and disables it after a refused publication', async () => {
      await render(aPublicProfile({ canPublish: true, description: 'Muy corta' }));
      publishSwitch()?.click();
      await settle();

      await submitForm();

      expect(publishSwitch()?.classList).not.toContain('ant-switch-checked');
      expect(publishSwitch()?.disabled).toBe(true);
    });

    it('lets the owner turn off a published listing that is no longer complete', async () => {
      await render(
        aPublicProfile({
          isPublished: true,
          canPublish: false,
          publicUrl: 'https://malla.test/club',
        }),
      );

      expect(publishSwitch()?.disabled).toBe(false);
    });
  });

  describe('hidden by the platform', () => {
    const hidden = () =>
      aPublicProfile({
        hiddenByPlatform: true,
        isPublished: true,
        publicUrl: 'https://malla.test/club',
      });

    it('tells the owner to contact support', async () => {
      await render(hidden());

      expect(element.querySelector('nz-alert')?.textContent).toContain(
        'Tu centro fue ocultado por la plataforma. Escríbenos para revisarlo.',
      );
    });

    it('disables the switch and hides the public link', async () => {
      await render(hidden());

      expect(publishSwitch()?.disabled).toBe(true);
      expect(element.querySelector('#public-profile-link')).toBeNull();
    });

    it('still lets the owner save the other fields', async () => {
      await render(hidden());
      await type('city', 'Cali');

      await submitForm();

      expect(repository.saved[0].city).toBe('Cali');
    });

    it('does not show the alert for a visible center', async () => {
      await render(aPublicProfile());

      expect(element.querySelector('nz-alert')).toBeNull();
    });
  });

  describe('center photos', () => {
    it('shows the photos with the cover tag on the first one only', async () => {
      const centerPhotos = [anImage({ id: 'a', position: 0 }), anImage({ id: 'b', position: 1 })];

      await render(aPublicProfile({ centerPhotos }));

      const sources = Array.from(photos(0)).map((photo) =>
        photo.querySelector('img')?.getAttribute('src'),
      );
      expect(sources).toEqual(['https://cdn.test/a-400.webp', 'https://cdn.test/b-400.webp']);
      expect(gallery(0).querySelectorAll('.photo__cover')).toHaveLength(1);
      expect(photos(0)[0].querySelector('.photo__cover')?.textContent).toContain('Portada');
      expect(gallery(0).textContent).toContain('Fotos del centro (2/6)');
    });

    it('uploads a photo and shows it', async () => {
      await render(anEmptyPublicProfile());
      const file = aJpeg();

      await chooseFiles(0, [file]);

      expect(repository.uploads).toEqual([{ owner: { kind: 'center' }, file }]);
      expect(photos(0)).toHaveLength(1);
    });

    it('refreshes the checklist after uploading', async () => {
      await render(anEmptyPublicProfile());
      expect(missingList()?.textContent).toContain('Agrega al menos una foto del centro.');

      await chooseFiles(0, [aJpeg()]);

      expect(missingList()?.textContent).not.toContain('Agrega al menos una foto del centro.');
    });

    it('shows a loading state while a photo uploads', async () => {
      await render(anEmptyPublicProfile());
      let release: () => void = () => undefined;
      const original = repository.uploadImage.bind(repository);
      vi.spyOn(repository, 'uploadImage').mockImplementation(async (owner, file) => {
        await new Promise<void>((resolve) => (release = resolve));
        return original(owner, file);
      });

      await chooseFiles(0, [aJpeg()]);

      expect(gallery(0).querySelector('[role="status"]')?.textContent).toContain(
        'Subiendo foto 1 de 1',
      );
      expect(gallery(0).querySelector<HTMLButtonElement>('button.ant-btn-loading')).not.toBeNull();
      expect(buttonNamedIn(0, 'Subir fotos')?.disabled).toBe(true);
      release();
      await settle();
      expect(gallery(0).querySelector('[role="status"]')).toBeNull();
      expect(photos(0)).toHaveLength(1);
    });

    it('explains a file that is not a valid image', async () => {
      await render(anEmptyPublicProfile());

      await chooseFiles(0, [new File(['x'], 'doc.pdf', { type: 'application/pdf' })]);

      expect(galleryAlert(0)).toContain('La imagen no es válida. Usa una foto JPG, PNG o WebP.');
      expect(repository.uploads).toEqual([]);
    });

    it('explains a file over 5 MB', async () => {
      await render(anEmptyPublicProfile());

      await chooseFiles(0, [aJpeg(5 * MEGABYTE + 1)]);

      expect(galleryAlert(0)).toContain('Cada foto debe pesar máximo 5 MB.');
    });

    it('explains when the image store is unavailable', async () => {
      await render(anEmptyPublicProfile());
      repository.rejection = 'IMAGE_STORE_UNAVAILABLE';

      await chooseFiles(0, [aJpeg()]);

      expect(galleryAlert(0)).toContain('No fue posible guardar la foto en este momento');
    });

    it('shows the upload error only in the gallery that failed', async () => {
      await render(anEmptyPublicProfile());

      await chooseFiles(1, [new File(['x'], 'doc.pdf', { type: 'application/pdf' })]);

      expect(galleryAlert(1)).toContain('La imagen no es válida');
      expect(galleryAlert(0)).toBe('');
    });

    it('disables the upload at the limit of 6 photos', async () => {
      const centerPhotos = Array.from({ length: 6 }, (_, index) =>
        anImage({ id: `p${index}`, position: index }),
      );

      await render(aPublicProfile({ centerPhotos }));

      expect(buttonNamedIn(0, 'Subir fotos')?.disabled).toBe(true);
      expect(gallery(0).textContent).toContain('Fotos del centro (6/6)');
    });

    it('moves a photo to the cover position and sends the order', async () => {
      const centerPhotos = [anImage({ id: 'a', position: 0 }), anImage({ id: 'b', position: 1 })];
      await render(aPublicProfile({ centerPhotos }));

      photoButton(0, 'Mover antes', 1).click();
      await settle();

      expect(photos(0)[0].querySelector('img')?.getAttribute('src')).toBe(
        'https://cdn.test/b-400.webp',
      );
      expect(repository.reorders).toEqual([{ owner: { kind: 'center' }, ids: ['b', 'a'] }]);
    });

    it('cannot move the cover earlier nor the last photo later', async () => {
      const centerPhotos = [anImage({ id: 'a', position: 0 }), anImage({ id: 'b', position: 1 })];
      await render(aPublicProfile({ centerPhotos }));

      expect(photoButton(0, 'Mover antes', 0).disabled).toBe(true);
      expect(photoButton(0, 'Mover después', 1).disabled).toBe(true);
      expect(photoButton(0, 'Mover después', 0).disabled).toBe(false);
    });

    it('explains when the order cannot be saved', async () => {
      const centerPhotos = [anImage({ id: 'a', position: 0 }), anImage({ id: 'b', position: 1 })];
      await render(aPublicProfile({ centerPhotos }));
      repository.rejection = 'SOMETHING_ELSE';

      photoButton(0, 'Mover después', 0).click();
      await settle();

      expect(galleryAlert(0)).toContain('No fue posible completar la acción');
    });

    it('asks for confirmation before deleting a photo', async () => {
      await render(aPublicProfile());

      photoButton(0, 'Eliminar foto').click();
      await settle();

      expect(document.body.querySelector('.ant-modal')?.textContent).toContain(
        'La foto dejará de mostrarse en la web.',
      );
      expect(photos(0)).toHaveLength(1);
    });

    it('keeps the photo when the confirmation is cancelled', async () => {
      await render(aPublicProfile());

      photoButton(0, 'Eliminar foto').click();
      await settle();
      confirmDialogCancelButton().click();
      await settle();

      expect(photos(0)).toHaveLength(1);
      expect(repository.removals).toEqual([]);
    });

    it('deletes the photo once confirmed and asks for a new one', async () => {
      await render(aPublicProfile({ canPublish: true }));

      photoButton(0, 'Eliminar foto').click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(photos(0)).toHaveLength(0);
      });
      expect(repository.removals).toEqual(['center-1']);
      expect(missingList()?.textContent).toContain('Agrega al menos una foto del centro.');
    });
  });

  describe('courts', () => {
    const twoCourts = () =>
      aPublicProfile({
        courts: [
          aCourtListing({
            courtId: 'c1',
            name: 'Cancha 1',
            showOnLanding: true,
            photos: [anImage({ id: 'c1-a' })],
          }),
          aCourtListing({ courtId: 'c2', name: 'Cancha 2', showOnLanding: false, photos: [] }),
        ],
      });

    it('lists each court with its own gallery', async () => {
      await render(twoCourts());

      const sections = Array.from(element.querySelectorAll('section.court'));
      expect(sections.map((section) => section.querySelector('strong')?.textContent)).toEqual([
        'Cancha 1',
        'Cancha 2',
      ]);
      expect(galleries()).toHaveLength(3);
      expect(gallery(1).textContent).toContain('Fotos de Cancha 1 (1/5)');
      expect(gallery(2).textContent).toContain('Fotos de Cancha 2 (0/5)');
    });

    it('reflects which courts are shown on the web', async () => {
      await render(twoCourts());

      expect(courtSwitch('c1')?.classList).toContain('ant-switch-checked');
      expect(courtSwitch('c2')?.classList).not.toContain('ant-switch-checked');
    });

    it('disables the switch of a court without photos and says why', async () => {
      await render(twoCourts());

      expect(courtSwitch('c2')?.disabled).toBe(true);
      expect(text()).toContain('Agrega al menos una foto para poder mostrarla.');
    });

    it('enables the switch once the court has a photo', async () => {
      await render(twoCourts());

      await chooseFiles(2, [aJpeg()]);

      expect(courtSwitch('c2')?.disabled).toBe(false);
      expect(photos(2)).toHaveLength(1);
      expect(repository.uploads[0].owner).toEqual({ kind: 'court', courtId: 'c2' });
    });

    it('shows a court on the web', async () => {
      await render(
        aPublicProfile({
          courts: [aCourtListing({ showOnLanding: false, photos: [anImage({ id: 'x' })] })],
        }),
      );

      courtSwitch('c1')?.click();
      await settle();

      expect(courtSwitch('c1')?.classList).toContain('ant-switch-checked');
    });

    it('hides a court from the web', async () => {
      await render(twoCourts());

      courtSwitch('c1')?.click();
      await settle();

      expect(courtSwitch('c1')?.classList).not.toContain('ant-switch-checked');
    });

    it('keeps the court as it was and explains when the change is refused', async () => {
      await render(twoCourts());
      repository.rejection = 'SOMETHING_ELSE';

      courtSwitch('c1')?.click();
      await settle();

      expect(courtSwitch('c1')?.classList).toContain('ant-switch-checked');
      expect(cardAlert()).toContain('No fue posible completar la acción');
    });

    it('stops a court gallery at 5 photos', async () => {
      const photos5 = Array.from({ length: 5 }, (_, index) =>
        anImage({ id: `p${index}`, position: index }),
      );
      await render(
        aPublicProfile({ courts: [aCourtListing({ showOnLanding: true, photos: photos5 })] }),
      );

      expect(buttonNamedIn(1, 'Subir fotos')?.disabled).toBe(true);
    });

    it('says when there are no courts yet', async () => {
      await render(aPublicProfile({ courts: [] }));

      expect(text()).toContain('Todavía no tienes canchas');
    });

    it('deletes a court photo through the confirmation', async () => {
      await render(twoCourts());

      photoButton(1, 'Eliminar foto').click();
      await settle();
      confirmDialogConfirmButton().click();
      await settle();

      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(photos(1)).toHaveLength(0);
      });
      expect(repository.removals).toEqual(['c1-a']);
    });
  });

  function buttonNamedIn(galleryIndex: number, label: string): HTMLButtonElement | undefined {
    return Array.from(gallery(galleryIndex).querySelectorAll('button')).find((button) =>
      button.textContent?.includes(label),
    );
  }
});
