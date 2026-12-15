import { wrapIndex } from '@/lib/lightbox';

interface LightboxPhoto {
  src: string;
  srcset?: string;
  alt: string;
}

/** Photo lightbox on a native <dialog>: Esc closes (native), arrows and swipe navigate, focus returns to the opener. */
let photos: LightboxPhoto[] = [];
let index = 0;

const dialog = () => document.getElementById('lightbox') as HTMLDialogElement | null;

function show(): void {
  const box = dialog();
  const image = box?.querySelector<HTMLImageElement>('[data-lightbox-img]');
  const photo = photos[index];
  if (!box || !image || !photo) return;
  image.src = photo.src;
  if (photo.srcset) image.srcset = photo.srcset;
  image.sizes = '100vw';
  image.alt = photo.alt;
  const counter = box.querySelector('[data-lightbox-counter]');
  if (counter) counter.textContent = `${index + 1} de ${photos.length}`;
  const multiple = photos.length > 1;
  box.querySelectorAll<HTMLElement>('[data-lightbox-prev], [data-lightbox-next]').forEach((button) => {
    button.hidden = !multiple;
  });
  for (const offset of [-1, 1]) {
    const neighbour = photos[wrapIndex(index + offset, photos.length)];
    if (neighbour) new Image().src = neighbour.src;
  }
}

function move(step: number): void {
  index = wrapIndex(index + step, photos.length);
  show();
}

document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const opener = event.target.closest<HTMLElement>('[data-lightbox]');
  const box = dialog();
  if (opener && box) {
    const source = document.getElementById(opener.dataset.lightbox ?? '');
    try {
      photos = JSON.parse(source?.textContent ?? '[]') as LightboxPhoto[];
    } catch {
      return;
    }
    if (photos.length === 0) return;
    event.preventDefault();
    index = wrapIndex(Number(opener.dataset.index ?? 0), photos.length);
    show();
    if (!box.open) box.showModal();
    return;
  }
  if (!box?.open) return;
  if (event.target.closest('[data-lightbox-close]') || event.target === box || event.target.matches('[data-lightbox-stage], [data-lightbox-frame]')) {
    box.close();
  } else if (event.target.closest('[data-lightbox-prev]')) {
    move(-1);
  } else if (event.target.closest('[data-lightbox-next]')) {
    move(1);
  }
});

document.addEventListener('keydown', (event) => {
  if (!dialog()?.open) return;
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    move(-1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    move(1);
  }
});

let startX: number | null = null;
document.addEventListener('pointerdown', (event) => {
  startX = dialog()?.open && (event.target as Element).closest('[data-lightbox-img]') ? event.clientX : null;
});
document.addEventListener('pointerup', (event) => {
  if (startX === null) return;
  const distance = event.clientX - startX;
  startX = null;
  if (Math.abs(distance) > 50) move(distance < 0 ? 1 : -1);
});
