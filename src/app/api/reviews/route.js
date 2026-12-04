import { submitReview, getStudentReviews, getPlatformReviews } from '@/services/review.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { ReviewCreateSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const requestedUserId = req.nextUrl.searchParams.get('userId');
    if (requestedUserId) {
      const userId = await resolveAppUserId(requestedUserId);
      if (!userId) return errorResponse('userId is invalid', 400);
      const reviews = await getStudentReviews(userId);
      return successResponse({ reviews });
    }

    const platform = await getPlatformReviews();
    return successResponse(platform);
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const reviewerId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!reviewerId) return errorResponse('Please sign in to submit a review.', 401);
    const body = await req.json();

    const validated = ReviewCreateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const review = await submitReview(reviewerId, validated.data);
    return successResponse({ review }, 201);
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
