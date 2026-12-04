import {  NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function PATCH(req, { params }) {
  const { error, user } = await requireAdmin(req.headers.get('x-user-id'));
  if (error || !user) return NextResponse.json({ error: error?.message || 'Unauthorized' }, { status: error?.status || 401 });
  const { id } = await params;

  const record = await prisma.studentVerification.findUnique({
    where: { id },
    include: { user: { select: { id: true, university: true } } },
  });
  if (!record) return NextResponse.json({ error: 'Verification request not found.' }, { status: 404 });

  await prisma.$transaction([
    prisma.studentVerification.update({
      where: { id },
      data: { status: 'VERIFIED', rejectionReason: null, reviewedById: user.id, reviewedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: record.userId },
      data: {
        verificationStatus: 'VERIFIED',
        isCampusVerified: true,
        university: record.user.university || 'Lovely Professional University',
      },
    }),
    prisma.notification.create({
      data: {
        userId: record.userId,
        title: 'LPU Verification Approved ✅',
        description: 'Your LPU student ID verification has been approved by an administrator.',
        link: '/verification',
      },
    }),
  ]);

  return NextResponse.json({ message: 'Verification approved.' });
}
