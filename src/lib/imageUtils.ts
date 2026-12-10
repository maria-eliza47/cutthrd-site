/**
 * Compresses an uploaded image File into a clean JPEG data URL or Blob using HTML Canvas
 * so high-resolution phone photos upload fast to Supabase Storage (or fit in localStorage demo).
 */
export async function compressImageToBlob(
  file: File,
  maxDim = 1400,
  quality = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nu am putut citi fișierul imagine.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format de imagine invalid.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          'image/jpeg',
          quality
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDim = 1200,
  quality = 0.82
): Promise<string> {
  const blob = await compressImageToBlob(file, maxDim, quality);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nu am putut converti imaginea.'));
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

const VIDEO_EXT_REGEX = /\.(mp4|webm|mov|m4v|ogv)$/i;

export function isVideoFile(file: File): boolean {
  if (file.type.toLowerCase().startsWith('video/')) return true;
  return VIDEO_EXT_REGEX.test(file.name.trim());
}

export function isVideoUrl(url: string): boolean {
  const clean = url.trim().toLowerCase();
  if (!clean) return false;
  if (
    clean.startsWith('data:video/') ||
    clean.startsWith('blob:') ||
    clean.includes('/video/upload/')
  ) {
    return true;
  }
  const withoutQueryOrHash = clean.split(/[?#]/)[0] ?? '';
  return VIDEO_EXT_REGEX.test(withoutQueryOrHash);
}

export function getVideoPosterUrl(url: string): string | undefined {
  const cleanNoHash = url.trim().split('#')[0] ?? '';
  const marker = '/video/upload/';
  const idx = cleanNoHash.indexOf(marker);
  if (!cleanNoHash.includes('res.cloudinary.com') || idx === -1) {
    return undefined;
  }
  const prefix = cleanNoHash.slice(0, idx + marker.length);
  let rest = cleanNoHash.slice(idx + marker.length);
  if (!/^v\d+\//.test(rest) && /^[a-z0-9_,]+\//.test(rest)) {
    rest = rest.replace(/^[^/]+\//, '');
  }
  rest = rest.replace(/\.[a-z0-9]+(?:\?.*)?$/i, '') + '.jpg';
  return `${prefix}so_0,f_jpg,q_auto/${rest}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}
