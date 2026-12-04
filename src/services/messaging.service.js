import prisma from '@/lib/prisma';
import { createNotification } from './notification.service';

export async function getOrCreateConversation(
  userId1,
  userId2,
  gigId,
  projectId
) {
  if (userId1 === userId2) throw new Error('You cannot start a conversation with yourself.');
  // Verify both participants exist and are active
  const participants = await prisma.user.findMany({
    where: { id: { in: [userId1, userId2] } },
    select: { id: true, status: true },
  });
  if (participants.length !== 2) throw new Error('Conversation participant not found.');
  if (participants.some((p) => p.status === 'SUSPENDED')) {
    throw new Error('This account is suspended and cannot receive messages.');
  }

  let conversation = await prisma.conversation.findFirst({
    where: {
      OR: [
        { participant1Id: userId1, participant2Id: userId2 },
        { participant1Id: userId2, participant2Id: userId1 },
      ],
    },
  });

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        participant1Id: userId1,
        participant2Id: userId2,
        gigId: gigId || null,
        projectId: projectId || null,
      },
    });
  }

  return conversation;
}

export async function sendMessage(senderId, receiverId, content, conversationId) {
  const normalizedContent = content.trim();
  if (!normalizedContent) throw new Error('Message cannot be empty.');
  if (normalizedContent.length > 5000) throw new Error('Message must be 5000 characters or fewer.');
  if (senderId === receiverId) throw new Error('You cannot message yourself.');

  const existingUsers = await prisma.user.findMany({
    where: { id: { in: [senderId, receiverId] } },
    select: { id: true },
  });
  if (existingUsers.length !== 2) throw new Error('The sender or recipient account no longer exists.');

  let convId = conversationId;
  if (!convId) {
    const conv = await getOrCreateConversation(senderId, receiverId);
    convId = conv.id;
  }

  const conversation = await prisma.conversation.findUnique({ where: { id: convId } });
  if (!conversation || ![conversation.participant1Id, conversation.participant2Id].includes(senderId) ||
      ![conversation.participant1Id, conversation.participant2Id].includes(receiverId) ||
      conversation.participant1Id === conversation.participant2Id) {
    throw new Error('You are not a participant in this conversation.');
  }

  const message = await prisma.message.create({
    data: {
      conversationId: convId,
      senderId,
      receiverId,
      content: normalizedContent,
      isRead: false,
    },
    include: {
      sender: {
        select: { id: true, name: true, avatarUrl: true },
      },
    },
  });

  await prisma.conversation.update({
    where: { id: convId },
    data: { lastMessageAt: new Date() },
  });

  // Notify receiver
  await createNotification(
    receiverId,
    `New message from ${message.sender.name}`,
    content.length > 50 ? `${content.substring(0, 47)}...` : content,
    `/messages?conversation=${convId}`
  );

  return message;
}

export async function getUserConversations(userId) {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ participant1Id: userId }, { participant2Id: userId }],
    },
    include: {
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
    orderBy: { lastMessageAt: 'desc' },
  });

  // Fetch participant user records
  const result = [];
  for (const c of conversations) {
    const otherUserId = c.participant1Id === userId ? c.participant2Id : c.participant1Id;
    const otherUser = await prisma.user.findUnique({
      where: { id: otherUserId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        university: true,
      },
    });
    // Ignore old demo conversations whose participant records were never persisted.
    if (!otherUser) continue;

    const unreadCount = await prisma.message.count({
      where: {
        conversationId: c.id,
        receiverId: userId,
        isRead: false,
      },
    });

    result.push({
      id: c.id,
      otherUser,
      lastMessage: c.messages[0] || null,
      lastMessageAt: c.lastMessageAt,
      unreadCount,
    });
  }

  return result;
}

export async function getConversationMessages(conversationId, userId) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: { participant1Id: true, participant2Id: true },
  });
  if (!conversation || ![conversation.participant1Id, conversation.participant2Id].includes(userId)) {
    throw new Error('Conversation not found.');
  }

  // Mark messages sent to this user as read
  await prisma.message.updateMany({
    where: {
      conversationId,
      receiverId: userId,
      isRead: false,
    },
    data: { isRead: true },
  });

  return await prisma.message.findMany({
    where: { conversationId },
    include: {
      sender: {
        select: { id: true, name: true, avatarUrl: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}
