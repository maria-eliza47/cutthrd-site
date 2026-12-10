import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  compressImageFile,
  compressImageToBlob,
  isVideoFile,
} from './imageUtils';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const MAX_VIDEO_BYTES = 45 * 1024 * 1024;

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
    if (file.size > MAX_VIDEO_BYTES) {
      throw new Error(
        'Videoclipul depășește limita de 45 MB. Încearcă un clip mai scurt sau comprimat.'
      );
    }

    if (!supabase || !useCloudStorage) {
      return {
        url: URL.createObjectURL(file),
        mediaType: 'video',
      };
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
