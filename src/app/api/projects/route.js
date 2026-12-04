import { listUserProjects } from '@/services/project.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const userId = await resolveAppUserId(req.headers.get('x-user-id') || searchParams.get('userId'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const role = searchParams.get('role') === 'CLIENT' ? 'CLIENT' : 'STUDENT';

    const projects = await listUserProjects(userId, role);
    return successResponse({ projects });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
