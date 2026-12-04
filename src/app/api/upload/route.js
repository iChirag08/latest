import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { successResponse, errorResponse } from '@/lib/api-response';

function getStorageAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const bucket = (formData.get('bucket')) || 'attachments';

    if (!file) {
      return errorResponse('No file provided in form data', 400);
    }

    // Limit to 25MB
    if (file.size > 25 * 1024 * 1024) {
      return errorResponse('File size exceeds the 25MB limit', 400);
    }

    const cleanName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 1. Save locally to public/uploads as local backup
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });
    const localFilePath = path.join(uploadDir, cleanName);
    await writeFile(localFilePath, buffer);
    const localUrl = `/uploads/${cleanName}`;

    // 2. Upload to Supabase Storage using service key
    let cloudUrl = localUrl;
    const storageAdmin = getStorageAdmin();
    if (storageAdmin) {
      try {
        const { data: existingBucket } = await storageAdmin.storage.getBucket(bucket);
        if (!existingBucket) {
          await storageAdmin.storage.createBucket(bucket, { public: bucket !== 'verification-docs' });
        }
        const { data, error } = await storageAdmin.storage.from(bucket).upload(`uploads/${cleanName}`, buffer, {
          contentType: file.type,
          upsert: false,
        });

        if (!error && data?.path) {
          if (bucket === 'verification-docs') {
            cloudUrl = data.path;
          } else {
            const { data: publicData } = storageAdmin.storage.from(bucket).getPublicUrl(data.path);
            if (publicData?.publicUrl) {
              cloudUrl = publicData.publicUrl;
            }
          }
        }
      } catch (storageErr) {
        console.warn('Supabase upload fallback to localUrl:', storageErr);
      }
    }

    return successResponse({
      url: cloudUrl,
      localUrl,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });
  } catch (err) {
    console.error('File upload error:', err);
    return errorResponse(err.message || 'File upload failed', 500);
  }
}
