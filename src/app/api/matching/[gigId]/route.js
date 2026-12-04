import { matchTalentForGig } from '@/services/matching.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const searchParams = req.nextUrl.searchParams;
    const includeUnavailable = searchParams.get('includeUnavailable') === 'true';

    const recommendations = await matchTalentForGig(routeParams.gigId, {
      includeUnavailable,
    });

    return successResponse({
      gigId: routeParams.gigId,
      totalMatches: recommendations.length,
      recommendations,
    });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
