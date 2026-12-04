import { markNotificationRead } from '@/services/notification.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function PATCH(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    await markNotificationRead(routeParams.id, userId);
    return successResponse({ marked: true });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
