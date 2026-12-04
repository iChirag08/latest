import {  NextResponse } from 'next/server';
import { mkdir, unlink, writeFile } from 'fs/promises';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import prisma from '@/lib/prisma';
import { resolveAppUserId } from '@/lib/clerk-user';

function storageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function GET(req) {
  const userId = await resolveAppUserId(req.headers.get('x-user-id'));
  if (!userId) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const record = await prisma.studentVerification.findFirst({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      registrationNumber: true,
      department: true,
      academicYear: true,
      idCardFileName: true,
      idCardPath: true,
      status: true,
      rejectionReason: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return NextResponse.json({ verification: record });
}

export async function POST(req) {
  const userId = await resolveAppUserId(req.headers.get('x-user-id'));
  if (!userId) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
  if (!user || user.role !== 'STUDENT') {
    return NextResponse.json({ error: 'Only student accounts can submit verification.' }, { status: 403 });
  }

  let form;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Could not read the uploaded file. Please try an image or PDF smaller than 25 MB.' }, { status: 400 });
  }

  const fullName = String(form.get('fullName') || '').trim();
  const registrationNumber = String(form.get('registrationNumber') || '').trim();
  const department = String(form.get('department') || '').trim();
  const academicYear = String(form.get('academicYear') || '').trim();
  const idCard = form.get('idCard');

  if (!fullName || !registrationNumber || !department || !academicYear || !(idCard instanceof File)) {
    return NextResponse.json({ error: 'Complete all fields and attach your student ID card.' }, { status: 400 });
  }
  if (!idCard.type.startsWith('image/') && idCard.type !== 'application/pdf') {
    return NextResponse.json({ error: 'Upload an image or PDF of your student ID card.' }, { status: 400 });
  }
  if (idCard.size > 25 * 1024 * 1024) {
    return NextResponse.json({ error: 'The ID card file must be 25 MB or smaller.' }, { status: 400 });
  }

  const existing = await prisma.studentVerification.findFirst({ where: { userId, status: 'PENDING' } });
  if (existing) return NextResponse.json({ error: 'A verification request is already pending.' }, { status: 409 });

  const duplicateRegistration = await prisma.studentVerification.findFirst({
    where: { registrationNumber, userId: { not: userId }, status: { not: 'REJECTED' } },
  });
  const existingUserRegistration = await prisma.user.findFirst({
    where: { registrationNumber, id: { not: userId } },
    select: { id: true },
  });
  if (duplicateRegistration || existingUserRegistration) {
    return NextResponse.json({ error: 'That registration number is already in use.' }, { status: 409 });
  }

  const extension = idCard.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'file';
  const relPath = `${userId}/${crypto.randomUUID()}.${extension}`;
  const fileBuffer = Buffer.from(await idCard.arrayBuffer());

  let storedPath = null;
  let storedInSupabase = false;
  const storage = storageClient();

  if (storage) {
    try {
      const { data: bucket } = await storage.storage.getBucket('verification-docs');
      let bucketReady = Boolean(bucket);
      if (!bucket) {
        const { error: bucketError } = await storage.storage.createBucket('verification-docs', { public: false });
        bucketReady = !bucketError || bucketError.message.toLowerCase().includes('already exists');
      }
      if (bucketReady) {
        const { error: uploadError } = await storage.storage.from('verification-docs').upload(
          relPath,
          fileBuffer,
          { contentType: idCard.type, upsert: false, cacheControl: '0' },
        );
        if (!uploadError) {
          storedPath = relPath;
          storedInSupabase = true;
        } else {
          console.warn('Supabase verification-docs upload failed:', uploadError.message);
        }
      }
    } catch (storageErr) {
      console.warn('Supabase verification-docs client failed, falling back to private local storage:', storageErr);
    }
  }

  const privateDir = path.join(process.cwd(), '.private-uploads', 'verification-docs');
  const localFilePath = path.join(privateDir, relPath);
  if (!storedPath) {
    await mkdir(path.dirname(localFilePath), { recursive: true });
    await writeFile(localFilePath, fileBuffer);
    storedPath = `local:${relPath}`;
  }

  try {
    const record = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { name: fullName, registrationNumber, department, academicYear, verificationStatus: 'PENDING' },
      });
      return tx.studentVerification.create({
        data: { userId, registrationNumber, department, academicYear, idCardPath: storedPath, idCardFileName: idCard.name },
        select: {
          id: true,
          registrationNumber: true,
          department: true,
          academicYear: true,
          idCardFileName: true,
          idCardPath: true,
          status: true,
          createdAt: true,
        },
      });
    });
    return NextResponse.json({ verification: record }, { status: 201 });
  } catch (error) {
    if (storedInSupabase && storage) {
      await storage.storage.from('verification-docs').remove([relPath]).catch(() => undefined);
    } else {
      await unlink(localFilePath).catch(() => undefined);
    }
    const message = error instanceof Error ? error.message : 'Could not save the verification request.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
