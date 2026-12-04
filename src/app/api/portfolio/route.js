import { addPortfolioItem, getStudentProfileByUserId } from '@/services/profile.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { PortfolioItemSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id') || req.nextUrl.searchParams.get('userId'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const profile = await getStudentProfileByUserId(userId);
    return successResponse({ portfolioItems: profile?.portfolioItems ?? [] });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = PortfolioItemSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const item = await addPortfolioItem(userId, validated.data);
    return successResponse({ item }, 201);
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
