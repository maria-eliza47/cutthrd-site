import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { compressImageFile, compressImageToBlob } from './imageUtils';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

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

export async function uploadMediaImage(
  file: File,
  folder: 'products' | 'gallery',
  useCloudStorage: boolean
): Promise<string> {
  if (!supabase || !useCloudStorage) {
    return compressImageFile(file, 1200, 0.82);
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
  return data.publicUrl;
}
