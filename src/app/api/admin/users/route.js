import { requireAdmin } from '@/lib/auth';
import { listAllUsers, toggleUserStatus } from '@/services/admin.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  const auth = await requireAdmin(req.headers.get('x-user-id'));
  if (auth.error) return errorResponse(auth.error.message, auth.error.status);
  try {
    const users = await listAllUsers();
    return successResponse({ users });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function PATCH(req) {
  const auth = await requireAdmin(req.headers.get('x-user-id'));
  if (auth.error) return errorResponse(auth.error.message, auth.error.status);
  try {
    const body = await req.json();
    if (!body.userId || !['ACTIVE', 'SUSPENDED'].includes(body.status)) {
      return errorResponse('Invalid parameters', 400);
    }

    const updated = await toggleUserStatus(body.userId, body.status);
    return successResponse({ user: updated });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
