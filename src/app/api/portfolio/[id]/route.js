import { updatePortfolioItem, deletePortfolioItem } from '@/services/profile.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { PortfolioItemSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function PATCH(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = PortfolioItemSchema.partial().safeParse(body);
    if (!validated.success) {
      return errorResponse('Validation failed', 400, validated.error.format());
    }

    const updated = await updatePortfolioItem(userId, routeParams.id, validated.data);
    return successResponse({ item: updated });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function DELETE(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    await deletePortfolioItem(userId, routeParams.id);
    return successResponse({ deleted: true });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
