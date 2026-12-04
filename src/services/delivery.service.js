import prisma from '@/lib/prisma';
import { completeProject } from './project.service';

export async function submitDelivery(studentId, data) {
  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
    include: { client: true },
  });

  if (!project) throw new Error('Project not found');
  if (project.studentId !== studentId) throw new Error('Unauthorized');

  const delivery = await prisma.$transaction(async (tx) => {
    const del = await tx.delivery.create({
      data: {
        projectId: data.projectId,
        milestoneId: data.milestoneId || null,
        studentId,
        description: data.description,
        fileUrl: data.fileUrl,
        fileName: data.fileName || 'deliverable-file',
        fileSize: data.fileSize || 0,
        status: 'SUBMITTED',
      },
    });

    if (data.milestoneId) {
      await tx.milestone.update({
        where: { id: data.milestoneId },
        data: { status: 'SUBMITTED' },
      });
    }

    await tx.notification.create({
      data: {
        userId: project.clientId,
        title: 'New Work Delivered',
        description: `Student submitted deliverables for project "${project.title}".`,
        link: `/projects/${project.id}`,
      },
    });

    return del;
  });

  return delivery;
}

export async function reviewDelivery(
  deliveryId,
  clientId,
  status,
  feedback
) {
  const delivery = await prisma.delivery.findUnique({
    where: { id: deliveryId },
    include: { project: true, milestone: true },
  });

  if (!delivery) throw new Error('Delivery not found');
  if (delivery.project.clientId !== clientId) throw new Error('Unauthorized');

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.delivery.update({
      where: { id: deliveryId },
      data: {
        status,
        feedback: feedback || null,
      },
    });

    if (delivery.milestoneId) {
      await tx.milestone.update({
        where: { id: delivery.milestoneId },
        data: {
          status: status === 'APPROVED' ? 'APPROVED' : 'REVISION_REQUESTED',
        },
      });
    }

    const message =
      status === 'APPROVED'
        ? `Deliverable approved for "${delivery.project.title}"! Great job.`
        : `Revision requested on deliverable: ${feedback || 'Please review notes'}`;

    await tx.notification.create({
      data: {
        userId: delivery.studentId,
        title: status === 'APPROVED' ? 'Deliverable Approved ✅' : 'Revision Requested ⚠️',
        description: message,
        link: `/projects/${delivery.projectId}`,
      },
    });

    return updated;
  });

  // Check if all milestones are now approved
  if (status === 'APPROVED') {
    const pendingMilestones = await prisma.milestone.count({
      where: {
        projectId: delivery.projectId,
        status: { not: 'APPROVED' },
      },
    });

    if (pendingMilestones === 0) {
      // Auto complete project if all milestones are approved
      await completeProject(delivery.projectId, clientId);
    }
  }

  return result;
}
