import { addMilestone } from '@/services/milestone.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { MilestoneCreateSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const clientId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!clientId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = MilestoneCreateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const milestone = await addMilestone(clientId, validated.data);
    return successResponse({ milestone }, 201);
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
