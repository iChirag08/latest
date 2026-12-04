import {  NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

function makeBuckets(range, now) {
  if (range === '1H' || range === '24H') {
    const count = range === '1H' ? 6 : 6;
    const width = range === '1H' ? 10 * 60_000 : 4 * 60 * 60_000;
    const end = new Date(Math.floor(now.getTime() / width) * width + width);
    return Array.from({ length: count }, (_, i) => {
      const start = new Date(end.getTime() - (count - i) * width);
      const bucketEnd = new Date(start.getTime() + width);
      return { label: range === '1H' ? start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : start.toLocaleTimeString([], { hour: 'numeric' }), start, end: bucketEnd, value: 0 };
    });
  }

  if (range === '1W') {
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return Array.from({ length: 7 }, (_, i) => {
      const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 7 + i);
      const bucketEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
      return { label: start.toLocaleDateString([], { weekday: 'short' }), start, end: bucketEnd, value: 0 };
    });
  }

  if (range === '1M') {
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return Array.from({ length: 5 }, (_, i) => {
      const start = new Date(end.getTime() - (5 - i) * 7 * 24 * 60 * 60_000);
      const bucketEnd = new Date(start.getTime() + 7 * 24 * 60 * 60_000);
      return { label: start.toLocaleDateString([], { month: 'short', day: 'numeric' }), start, end: bucketEnd, value: 0 };
    });
  }

  return Array.from({ length: 12 }, (_, i) => {
    const start = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - 10 + i, 1);
    return { label: start.toLocaleDateString([], { month: 'short' }), start, end, value: 0 };
  });
}

export async function GET(req) {
  const requestedRange = req.nextUrl.searchParams.get('range');
  const range = ['1H', '24H', '1W', '1M', '1Y', 'ALL'].includes(requestedRange || '') ? requestedRange : '1W';
  const now = new Date();
  const buckets = makeBuckets(range, now);
  const rangeStart = buckets[0]?.start ?? new Date(now.getTime() - 7 * 24 * 60 * 60_000);

  const [totalUsers, students, clients, verifiedStudents, openGigs, totalGigs, activeProjects, completedProjects, pendingProposals, escrow, paidVolume, pendingVerifications, gigs, usersCreated, gigsCreated, proposalsCreated, projectsCreated] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'CLIENT' } }),
    prisma.user.count({ where: { role: 'STUDENT', isCampusVerified: true } }),
    prisma.gig.count({ where: { status: 'OPEN' } }),
    prisma.gig.count(),
    prisma.project.count({ where: { status: 'ACTIVE' } }),
    prisma.project.count({ where: { status: 'COMPLETED' } }),
    prisma.proposal.count({ where: { status: 'PENDING' } }),
    prisma.paymentRecord.aggregate({ where: { status: 'PENDING' }, _sum: { amount: true } }),
    prisma.paymentRecord.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
    prisma.studentVerification.count({ where: { status: 'PENDING' } }),
    prisma.gig.findMany({
      where: { status: 'OPEN' },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        client: { select: { name: true } },
        _count: { select: { proposals: true } },
      },
    }),
    prisma.user.findMany({ where: { createdAt: { gte: rangeStart } }, select: { createdAt: true } }),
    prisma.gig.findMany({ where: { createdAt: { gte: rangeStart } }, select: { createdAt: true } }),
    prisma.proposal.findMany({ where: { createdAt: { gte: rangeStart } }, select: { createdAt: true } }),
    prisma.project.findMany({ where: { createdAt: { gte: rangeStart } }, select: { createdAt: true } }),
  ]);

  const activityDates = [usersCreated, gigsCreated, proposalsCreated, projectsCreated].flatMap((rows) => rows.map((row) => row.createdAt));
  for (const date of activityDates) {
    const bucket = buckets.find((candidate) => date >= candidate.start && date < candidate.end);
    if (bucket) bucket.value += 1;
  }

  return NextResponse.json({
    range,
    stats: {
      totalUsers,
      students,
      clients,
      verifiedStudents,
      openGigs,
      totalGigs,
      activeProjects,
      completedProjects,
      pendingProposals,
      escrowBalance: escrow._sum.amount || 0,
      paidVolume: paidVolume._sum.amount || 0,
      pendingVerifications,
    },
    activity: buckets.map(({ label, value }) => ({ label, value })),
    gigs: gigs.map((gig) => ({
      id: gig.id,
      title: gig.title,
      category: gig.category,
      minBudget: gig.minBudget,
      maxBudget: gig.maxBudget,
      client: gig.client.name,
      proposals: gig._count.proposals,
      createdAt: gig.createdAt,
    })),
  });
}
