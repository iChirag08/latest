import { requireAdmin } from '@/lib/auth';
import { listAllProjectsForAdmin } from '@/services/admin.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  const auth = await requireAdmin(req.headers.get('x-user-id'));
  if (auth.error) return errorResponse(auth.error.message, auth.error.status);
  try {
    const projects = await listAllProjectsForAdmin();
    return successResponse({ projects });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
