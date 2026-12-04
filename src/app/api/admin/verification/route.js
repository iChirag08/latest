import {  NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(req) {
  const { error } = await requireAdmin(req.headers.get('x-user-id'));
  if (error) return NextResponse.json({ error: error.message }, { status: error.status });

  const requests = await prisma.studentVerification.findMany({
    orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
    include: {
      user: { select: { id: true, name: true, email: true, university: true } },
    },
  });
  return NextResponse.json({ requests });
}
