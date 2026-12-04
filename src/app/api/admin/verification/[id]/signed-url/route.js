import {  NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { readFile } from 'fs/promises';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

const PRIVATE_ROOT = path.resolve(process.cwd(), '.private-uploads', 'verification-docs');

function signingSecret() {
  return process.env.CLERK_SECRET_KEY || process.env.NEXTAUTH_SECRET || 'campuscraft-verification-signing-key';
}

function signToken(verificationId, expiresAt) {
  const payload = `${verificationId}.${expiresAt}`;
  const sig = createHmac('sha256', signingSecret()).update(payload).digest('hex');
  return `${expiresAt}.${sig}`;
}

function verifyToken(verificationId, token) {
  const [expStr, sig] = token.split('.');
  const expiresAt = Number(expStr);
  if (!expStr || !sig || !Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;
  const expected = createHmac('sha256', signingSecret()).update(`${verificationId}.${expiresAt}`).digest('hex');
  if (sig.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  return 'image/jpeg';
}

export async function GET(req, { params }) {
  const { id } = await params;
  const token = req.nextUrl.searchParams.get('token');

  if (token) {
    if (!verifyToken(id, token)) {
      return NextResponse.json({ error: 'Signed URL expired or invalid.' }, { status: 403 });
    }
    const record = await prisma.studentVerification.findUnique({ where: { id }, select: { idCardPath: true } });
    if (!record || !record.idCardPath.startsWith('local:')) {
      return NextResponse.json({ error: 'Verification document not found.' }, { status: 404 });
    }
    const rel = record.idCardPath.slice('local:'.length);
    const fullPath = path.resolve(PRIVATE_ROOT, rel);
    if (!fullPath.startsWith(PRIVATE_ROOT + path.sep)) {
      return NextResponse.json({ error: 'Invalid document path.' }, { status: 403 });
    }
    try {
      const bytes = await readFile(fullPath);
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          'Content-Type': contentTypeFor(fullPath),
          'Cache-Control': 'private, no-store',
        },
      });
    } catch {
      return NextResponse.json({ error: 'Stored verification file could not be read.' }, { status: 404 });
    }
  }

  const { error } = await requireAdmin(req.headers.get('x-user-id'));
  if (error) return NextResponse.json({ error: error.message }, { status: error.status });

  const record = await prisma.studentVerification.findUnique({ where: { id }, select: { idCardPath: true } });
  if (!record) return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });

  if (record.idCardPath.startsWith('local:')) {
    const signedToken = signToken(id, Date.now() + 300_000);
    return NextResponse.json({ url: `/api/admin/verification/${id}/signed-url?token=${encodeURIComponent(signedToken)}` });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Private document storage is not configured.' }, { status: 503 });

  const { data, error: storageError } = await createClient(url, key)
    .storage.from('verification-docs').createSignedUrl(record.idCardPath, 300);
  if (storageError) return NextResponse.json({ error: storageError.message }, { status: 500 });
  return NextResponse.json({ url: data.signedUrl });
}
