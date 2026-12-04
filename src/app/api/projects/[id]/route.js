import { getProjectById, completeProject } from '@/services/project.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const userId = (await resolveAppUserId(req.headers.get('x-user-id'))) || undefined;
    const project = await getProjectById(routeParams.id, userId);

    if (!project) {
      return errorResponse('Project not found', 404);
    }

    return successResponse({ project });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function PATCH(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const clientId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!clientId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    if (body.action === 'COMPLETE') {
      const completed = await completeProject(routeParams.id, clientId);
      return successResponse({ project: completed, message: 'Project completed successfully!' });
    }

    return errorResponse('Invalid project action', 400);
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
