import { getUserConversations, getOrCreateConversation } from '@/services/messaging.service';
import prisma from '@/lib/prisma';
import { successResponse, errorResponse } from '@/lib/api-response';
import { resolveAppUserId } from '@/lib/clerk-user';

export async function GET(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);

    if (req.nextUrl.searchParams.get('contacts') === 'true') {
      const contacts = await prisma.user.findMany({
        where: { id: { not: userId }, status: 'ACTIVE' },
        select: { id: true, name: true, email: true, role: true, avatarUrl: true, university: true },
        orderBy: { name: 'asc' },
        take: 30,
      });
      return successResponse({ contacts });
    }

    const conversations = await getUserConversations(userId);
    return successResponse({ conversations });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    if (!body.recipientId) {
      return errorResponse('recipientId is required', 400);
    }

    const conversation = await getOrCreateConversation(
      userId,
      body.recipientId,
      body.gigId,
      body.projectId
    );

    return successResponse({ conversation });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
