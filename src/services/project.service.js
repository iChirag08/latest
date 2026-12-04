import prisma from '@/lib/prisma';

export async function getProjectById(projectId, userId) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      client: {
        select: { id: true, name: true, email: true, avatarUrl: true, university: true, department: true },
      },
      student: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          university: true,
          department: true,
          studentProfile: {
            select: { headline: true, averageRating: true, completedProjectsCount: true },
          },
        },
      },
      agreement: true,
      milestones: {
        orderBy: { orderIndex: 'asc' },
        include: {
          deliveries: {
            orderBy: { createdAt: 'desc' },
          },
        },
      },
      deliveries: {
        orderBy: { createdAt: 'desc' },
      },
      reviews: {
        include: {
          reviewer: { select: { id: true, name: true, avatarUrl: true } },
        },
      },
      paymentRecord: true,
      transactions: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });

  return project;
}

export async function listUserProjects(userId, role) {
  const where = role === 'STUDENT' ? { studentId: userId } : { clientId: userId };

  return await prisma.project.findMany({
    where,
    include: {
      client: {
        select: { id: true, name: true, avatarUrl: true, university: true },
      },
      student: {
        select: { id: true, name: true, avatarUrl: true, university: true },
      },
      milestones: {
        select: { id: true, status: true, amount: true },
      },
      reviews: true,
      paymentRecord: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function completeProject(projectId, clientId) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { student: true, gig: true },
  });

  if (!project) throw new Error('Project not found');
  if (project.clientId !== clientId) throw new Error('Unauthorized');

  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.project.update({
      where: { id: projectId },
      data: { status: 'COMPLETED' },
    });

    await tx.workAgreement.updateMany({
      where: { projectId },
      data: { status: 'COMPLETED' },
    });

    const capturedEscrow = await tx.paymentTransaction.findFirst({
      where: { projectId, type: 'ESCROW_FUND', status: 'CAPTURED' },
      orderBy: { createdAt: 'desc' },
    });

    if (capturedEscrow) {
      await tx.paymentRecord.updateMany({
        where: { projectId, status: 'PENDING' },
        data: { status: 'PAID', notes: `Released upon project completion (from receipt ${capturedEscrow.receiptNo}).` },
      });
    }

    await tx.gig.update({
      where: { id: project.gigId },
      data: { status: 'COMPLETED' },
    });

    // Increment completed projects count
    await tx.studentProfile.updateMany({
      where: { userId: project.studentId },
      data: { completedProjectsCount: { increment: 1 } },
    });

    await tx.notification.create({
      data: {
        userId: project.studentId,
        title: 'Project Completed! 🎉',
        description: `Your project "${project.title}" has been marked as completed. Feedback is now enabled.`,
        link: `/projects/${projectId}`,
      },
    });

    return p;
  });

  return updated;
}
