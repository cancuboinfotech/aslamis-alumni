import 'server-only';
import { db, UPLOAD_BUCKET } from './supabase';
import { bad } from './http';

export const MAX_UPLOAD_BYTES = 4.5 * 1024 * 1024;

function sanitize(name: string): string {
  return (
    String(name || 'file')
      .normalize('NFKD')
      .replace(/[^\w.\-]+/g, '_')
      .replace(/_+/g, '_')
      .slice(0, 80) || 'file'
  );
}

/** Uploads to Supabase Storage and returns the public URL (replaces saveBase64Upload_). */
export async function uploadFile(file: File, folder: string, prefixName: string): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) throw bad('File size must be under 4.5 MB.');
  const type = file.type || 'application/octet-stream';
  if (!type.startsWith('image/') && type !== 'application/pdf') {
    throw bad('Only image or PDF files can be uploaded.');
  }
  const path = `${folder}/${sanitize(prefixName)}_${Date.now()}_${sanitize(file.name)}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  const { error } = await db().storage.from(UPLOAD_BUCKET).upload(path, bytes, {
    contentType: type,
    upsert: false,
  });
  if (error) throw new Error('Upload failed: ' + error.message);
  return db().storage.from(UPLOAD_BUCKET).getPublicUrl(path).data.publicUrl;
}
