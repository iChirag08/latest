import prisma from '@/lib/prisma';
import { createNotification } from './notification.service';

export async function addMilestone(clientId, data) {
  const project = await prisma.project.findUnique({
    where: { id: data.projectId },
  });

  if (!project || project.clientId !== clientId) {
    throw new Error('Unauthorized');
  }

  const highest = await prisma.milestone.findFirst({
    where: { projectId: data.projectId },
    orderBy: { orderIndex: 'desc' },
  });

  const nextIndex = (highest?.orderIndex || 0) + 1;

  const milestone = await prisma.milestone.create({
    data: {
      projectId: data.projectId,
      title: data.title,
      description: data.description,
      dueDate: new Date(data.dueDate),
      amount: parseFloat(data.amount),
      orderIndex: data.orderIndex || nextIndex,
      status: 'PENDING',
    },
  });

  await createNotification(
    project.studentId,
    'New Milestone Added',
    `A new milestone "${milestone.title}" was added to project "${project.title}".`,
    `/projects/${project.id}`
  );

  return milestone;
}

export async function updateMilestoneStatus(
  milestoneId,
  userId,
  status
) {
  const milestone = await prisma.milestone.findUnique({
    where: { id: milestoneId },
    include: { project: true },
  });

  if (!milestone) throw new Error('Milestone not found');

  const isClient = milestone.project.clientId === userId;
  const isStudent = milestone.project.studentId === userId;
  if (!isClient && !isStudent) {
    throw new Error('Unauthorized');
  }

  if (['APPROVED', 'REVISION_REQUESTED'].includes(status) && !isClient) {
    throw new Error('Only the project client can approve or request revisions on milestones.');
  }

  if (['IN_PROGRESS', 'SUBMITTED'].includes(status) && !isStudent && !isClient) {
    throw new Error('Unauthorized milestone status update.');
  }

  const updated = await prisma.milestone.update({
    where: { id: milestoneId },
    data: { status: status },
  });

  const recipientId =
    userId === milestone.project.clientId ? milestone.project.studentId : milestone.project.clientId;

  await createNotification(
    recipientId,
    `Milestone status changed to ${status}`,
    `Milestone "${milestone.title}" is now marked as ${status}.`,
    `/projects/${milestone.projectId}`
  );

  return updated;
}
