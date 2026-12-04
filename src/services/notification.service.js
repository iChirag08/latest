import prisma from '@/lib/prisma';

export async function createNotification(
  userId,
  title,
  description,
  link
) {
  try {
    return await prisma.notification.create({
      data: {
        userId,
        title,
        description,
        link,
        isRead: false,
      },
    });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
}

export async function getUserNotifications(userId) {
  return await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
}

export async function markNotificationRead(id, userId) {
  return await prisma.notification.updateMany({
    where: { id, userId },
    data: { isRead: true },
  });
}

export async function markAllNotificationsRead(userId) {
  return await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}
