import prisma from '@/lib/prisma';

export async function getAdminPlatformStats() {
  const [
    totalUsers,
    totalStudents,
    totalClients,
    totalGigs,
    activeGigs,
    totalProjects,
    completedProjects,
    totalReports,
    pendingReports,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.user.count({ where: { role: 'CLIENT' } }),
    prisma.gig.count(),
    prisma.gig.count({ where: { status: 'OPEN' } }),
    prisma.project.count(),
    prisma.project.count({ where: { status: 'COMPLETED' } }),
    prisma.report.count(),
    prisma.report.count({ where: { status: 'PENDING' } }),
  ]);

  const payments = await prisma.paymentRecord.aggregate({
    _sum: { amount: true },
  });

  return {
    totalUsers,
    totalStudents,
    totalClients,
    totalGigs,
    activeGigs,
    totalProjects,
    completedProjects,
    totalVolume: payments._sum.amount || 0,
    totalReports,
    pendingReports,
  };
}

export async function listAllUsers() {
  return await prisma.user.findMany({
    include: {
      studentProfile: {
        select: { completedProjectsCount: true, averageRating: true },
      },
      _count: {
        select: {
          gigs: true,
          proposals: true,
          projectsAsStudent: true,
          projectsAsClient: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function toggleUserStatus(userId, status) {
  return await prisma.user.update({
    where: { id: userId },
    data: { status },
  });
}

export async function listAllReports() {
  return await prisma.report.findMany({
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      targetUser: { select: { id: true, name: true, email: true } },
      gig: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listAllGigsForAdmin() {
  return await prisma.gig.findMany({
    include: {
      client: { select: { id: true, name: true, email: true, university: true } },
      skills: { include: { skill: true } },
      _count: { select: { proposals: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function listAllProjectsForAdmin() {
  return await prisma.project.findMany({
    include: {
      client: { select: { id: true, name: true, email: true } },
      student: { select: { id: true, name: true, email: true } },
      milestones: true,
      agreement: true,
      paymentRecord: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function resolveReport(reportId, status) {
  return await prisma.report.update({
    where: { id: reportId },
    data: { status },
  });
}
