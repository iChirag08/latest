import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import prisma from '@/lib/prisma';
import { successResponse, errorResponse } from '@/lib/api-response';
import { resolveAppUserId } from '@/lib/clerk-user';

export async function POST(req) {
  const userId = await resolveAppUserId(req.headers.get('x-user-id'));
  if (!userId) return errorResponse('Unauthenticated', 401);

  const form = await req.formData();
  const file = form.get('avatar');
  if (!(file instanceof File)) return errorResponse('Choose a profile picture to upload.', 400);
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
    return errorResponse('Use a JPEG, PNG, WebP, or GIF profile picture.', 400);
  }
  if (file.size > 5 * 1024 * 1024) return errorResponse('Profile pictures must be 5 MB or smaller.', 400);

  const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const fileKey = `${userId}/${crypto.randomUUID()}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  let avatarUrl = null;
  let uploadedSupabasePath = null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    try {
      const storage = createClient(url, key);
      const { data: bucketData, error: getBucketError } = await storage.storage.getBucket('avatars');
      let bucketReady = !getBucketError && Boolean(bucketData?.public);

      if (getBucketError || !bucketData) {
        const { error: createError } = await storage.storage.createBucket('avatars', { public: true, fileSizeLimit: '5MB' });
        bucketReady = !createError || createError.message.toLowerCase().includes('already exists');
      }

      if (bucketReady) {
        const { data, error: uploadError } = await storage.storage.from('avatars').upload(fileKey, buffer, {
          contentType: file.type,
          upsert: false,
          cacheControl: '3600',
        });
        if (!uploadError && data?.path) {
          const { data: publicData } = storage.storage.from('avatars').getPublicUrl(data.path);
          avatarUrl = publicData.publicUrl;
          uploadedSupabasePath = data.path;
        }
      }
    } catch {
      // Fall back to local public/uploads/avatars when Supabase Storage is unavailable.
    }
  }

  if (!avatarUrl) {
    const localFilePath = path.join(process.cwd(), 'public', 'uploads', 'avatars', fileKey);
    await mkdir(path.dirname(localFilePath), { recursive: true });
    await writeFile(localFilePath, buffer);
    avatarUrl = `/uploads/avatars/${fileKey}`;
  }

  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: { id: true, avatarUrl: true },
    });
    return successResponse({ user });
  } catch (error) {
    if (uploadedSupabasePath && url && key) {
      await createClient(url, key).storage.from('avatars').remove([uploadedSupabasePath]).catch(() => undefined);
    }
    return errorResponse(error instanceof Error ? error.message : 'Could not save profile picture.', 500);
  }
}
