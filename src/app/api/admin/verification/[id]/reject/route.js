import {  NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(req, { params }) {
  const { error, user } = await requireAdmin(req.headers.get('x-user-id'));
  if (error || !user) return NextResponse.json({ error: error?.message || 'Unauthorized' }, { status: error?.status || 401 });
  const { id } = await params;
  const { reason } = await req.json();
  const record = await prisma.studentVerification.findUnique({ where: { id }, select: { userId: true } });
  if (!record) return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });

  await prisma.$transaction([
    prisma.studentVerification.update({
      where: { id },
      data: { status: 'REJECTED', rejectionReason: typeof reason === 'string' ? reason.trim() : null, reviewedById: user.id, reviewedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: { verificationStatus: 'REJECTED', isCampusVerified: false },
    }),
    prisma.notification.create({
      data: {
        userId: record.userId,
        title: 'LPU Verification Needs Attention',
        description: typeof reason === 'string' && reason.trim()
          ? `Your verification request was rejected: ${reason.trim()}`
          : 'Your verification request was rejected. Please resubmit a clear LPU ID card.',
        link: '/verification',
      },
    }),
  ]);
  return NextResponse.json({ message: 'Verification rejected.' });
}
