import { sendMessage, getConversationMessages } from '@/services/messaging.service';
import { successResponse, errorResponse } from '@/lib/api-response';
import { resolveAppUserId } from '@/lib/clerk-user';

export async function GET(req) {
  try {
    const conversationId = req.nextUrl.searchParams.get('conversationId');
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));

    if (!userId) return errorResponse('Unauthenticated', 401);
    if (!conversationId) return errorResponse('conversationId is required', 400);

    const messages = await getConversationMessages(conversationId, userId);
    return successResponse({ messages });
  } catch (err) {
    console.error('Error in GET /api/messages:', err);
    const message = err instanceof Error ? err.message : 'Could not load messages.';
    return errorResponse(message, message === 'Conversation not found.' ? 404 : 500);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);

    const body = await req.json();
    if (!body.receiverId || !body.content) {
      return errorResponse('receiverId and content are required', 400);
    }

    const message = await sendMessage(userId, body.receiverId, body.content, body.conversationId);
    return successResponse({ message }, 201);
  } catch (err) {
    console.error('Error in POST /api/messages:', err);
    const knownError = err;
    const message = knownError.code === 'P2003'
      ? 'This conversation includes an account that no longer exists. Start a new conversation with an active account.'
      : knownError.message || 'Could not send message.';
    return errorResponse(message, message.includes('not a participant') ? 403 : 400);
  }
}
