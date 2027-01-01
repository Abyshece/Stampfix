// Makes a header or profile photo for the Business page, in the shop's browser:
//   header:  at most 1600 px on the long side, the whole photo (the page crops
//            it to the banner);
//   profile: a 512 x 512 square from the middle.
// Both become JPEGs, so every phone shows them and they load fast.

import type { PagePhotoKind } from './businessPage';

export type PagePhotoPrepError = 'unreadable' | 'too_big' | 'failed';

export class PagePhotoPrepFailed extends Error {
  constructor(public code: PagePhotoPrepError) { super(code); }
}

/** What to tell the shop: text key and English text. */
export const PHOTO_ERRORS: Record<string, [string, string]> = {
  unreadable: ['dash.page.photoErrUnreadable', "We couldn't open this photo. Use a JPG or PNG (on iPhone: share it as JPG)."],
  too_big: ['dash.page.photoErrBig', 'This photo is too big. Try another one.'],
  failed: ['dash.page.photoErrFailed', 'Something went wrong with this photo. Try again or use another one.'],
  upload: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
  bad_file: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
  no_page: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
  network: ['dash.page.photoErrUpload', 'The upload failed. Check your connection and try again.'],
};

const MAX_BYTES = 5 * 1024 * 1024;

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new PagePhotoPrepFailed('failed'))), 'image/jpeg', quality));
}

/** A JPEG ready to upload. Throws PagePhotoPrepFailed. */
export async function preparePagePhoto(file: Blob, kind: PagePhotoKind): Promise<Blob> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new PagePhotoPrepFailed('unreadable');
  }
  try {
    const c = document.createElement('canvas');
    const x = c.getContext('2d');
    if (!x) throw new PagePhotoPrepFailed('failed');
    if (kind === 'avatar') {
      const side = Math.min(bmp.width, bmp.height);
      const size = Math.min(512, side);
      c.width = size; c.height = size;
      x.fillStyle = '#FFFFFF';
      x.fillRect(0, 0, size, size);
      x.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, size, size);
    } else {
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      c.width = Math.max(1, Math.round(bmp.width * k));
      c.height = Math.max(1, Math.round(bmp.height * k));
      x.drawImage(bmp, 0, 0, c.width, c.height);
    }
    const out = await toJpeg(c, kind === 'avatar' ? 0.88 : 0.85);
    if (out.size > MAX_BYTES) throw new PagePhotoPrepFailed('too_big');
    return out;
  } finally {
    bmp.close();
  }
}

const FEEDBACK_MAX_BYTES = 300 * 1024;

/** A guest's photo for the suggestion box: a small JPEG data URL (drawing it again drops the location data). Throws PagePhotoPrepFailed. */
export async function prepareFeedbackPhoto(file: Blob): Promise<string> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new PagePhotoPrepFailed('unreadable');
  }
  try {
    const c = document.createElement('canvas');
    const x = c.getContext('2d');
    if (!x) throw new PagePhotoPrepFailed('failed');
    for (const [side, quality] of [[1200, 0.8], [1200, 0.6], [800, 0.6]]) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      c.width = Math.max(1, Math.round(bmp.width * k));
      c.height = Math.max(1, Math.round(bmp.height * k));
      x.fillStyle = '#FFFFFF';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(bmp, 0, 0, c.width, c.height);
      if ((await toJpeg(c, quality)).size <= FEEDBACK_MAX_BYTES) return c.toDataURL('image/jpeg', quality);
    }
    throw new PagePhotoPrepFailed('too_big');
  } finally {
    bmp.close();
  }
}
