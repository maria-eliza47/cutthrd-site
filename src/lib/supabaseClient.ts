import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  compressImageFile,
  compressImageToBlob,
  isVideoFile,
} from './imageUtils';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const MAX_CLOUDINARY_VIDEO_BYTES = 100 * 1024 * 1024;
const MAX_SUPABASE_VIDEO_BYTES = 45 * 1024 * 1024;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export async function uploadMediaAsset(
  file: File,
  folder: 'products' | 'gallery' | 'events',
  useCloudStorage: boolean
): Promise<{ url: string; mediaType: 'image' | 'video' }> {
  if (isVideoFile(file)) {
    if (!supabase || !useCloudStorage) {
      if (file.size > MAX_CLOUDINARY_VIDEO_BYTES) {
        throw new Error(
          'Videoclipul depășește limita de 100 MB. Taie-l la ~1–2 minute sau comprimă-l ușor.'
        );
      }
      return {
        url: URL.createObjectURL(file),
        mediaType: 'video',
      };
    }

    if (file.size > MAX_CLOUDINARY_VIDEO_BYTES) {
      throw new Error(
        'Videoclipul depășește limita de 100 MB. Taie-l la ~1–2 minute sau comprimă-l ușor.'
      );
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    if (accessToken) {
      const signRes = await fetch('/api/cloudinary-sign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ folder }),
      });

      if (signRes.status === 401 || signRes.status === 403) {
        const errBody = (await signRes.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(
          errBody?.error ?? 'Autentificarea de admin este necesară pentru upload video.'
        );
      }

      if (signRes.ok) {
        const signData = (await signRes.json()) as {
          configured?: boolean;
          cloudName: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
        };

        if (signData.configured) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('api_key', signData.apiKey);
          formData.append('timestamp', String(signData.timestamp));
          formData.append('signature', signData.signature);
          formData.append('folder', signData.folder);

          const uploadRes = await fetch(
            `https://api.cloudinary.com/v1_1/${signData.cloudName}/video/upload`,
            {
              method: 'POST',
              body: formData,
            }
          );

          const uploadJson = (await uploadRes.json().catch(() => null)) as
            | { secure_url?: string; error?: { message?: string } }
            | null;

          if (!uploadRes.ok || !uploadJson?.secure_url) {
            throw new Error(
              `Upload Cloudinary eșuat: ${uploadJson?.error?.message ?? uploadRes.statusText}`
            );
          }

          const optimizedUrl = uploadJson.secure_url
            .replace('/video/upload/', '/video/upload/f_mp4,q_auto/')
            .replace(/\.[a-z0-9]+$/i, '.mp4');

          return {
            url: optimizedUrl,
            mediaType: 'video',
          };
        }
      }
    }

    // Fallback: Supabase Storage (when Cloudinary keys are not configured in Vercel yet)
    if (file.size > MAX_SUPABASE_VIDEO_BYTES) {
      throw new Error(
        'Videoclipul depășește 45 MB (limita Supabase). Activează cheile Cloudinary în Vercel pentru clipuri până la 100 MB (~1–2 min).'
      );
    }

    const rawExt = file.name.split('.').pop()?.toLowerCase() ?? '';
    const ext = ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(rawExt)
      ? rawExt
      : 'mp4';
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage
      .from('cutthrd-media')
      .upload(filePath, file, {
        contentType: file.type || 'video/mp4',
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      throw new Error(`Upload video eșuat: ${error.message}`);
    }

    const { data } = supabase.storage.from('cutthrd-media').getPublicUrl(filePath);
    return {
      url: data.publicUrl,
      mediaType: 'video',
    };
  }

  if (!supabase || !useCloudStorage) {
    const url = await compressImageFile(file, 1200, 0.82);
    return { url, mediaType: 'image' };
  }

  const blob = await compressImageToBlob(file, 1400, 0.85);
  const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

  const { error } = await supabase.storage
    .from('cutthrd-media')
    .upload(filePath, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    });

  if (error) {
    throw new Error(`Upload Storage eșuat: ${error.message}`);
  }

  const { data } = supabase.storage.from('cutthrd-media').getPublicUrl(filePath);
  return {
    url: data.publicUrl,
    mediaType: 'image',
  };
}

export async function uploadMediaImage(
  file: File,
  folder: 'products' | 'gallery',
  useCloudStorage: boolean
): Promise<string> {
  const result = await uploadMediaAsset(file, folder, useCloudStorage);
  return result.url;
}
