import { removeStudentSkill } from '@/services/profile.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function DELETE(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    await removeStudentSkill(userId, routeParams.id);
    return successResponse({ deleted: true });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
