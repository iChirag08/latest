import { resolveAppUserId } from '@/lib/clerk-user';
import { LPU_PLACEMENT_TIERS, LPU_QUIZ_QUESTIONS } from '@/lib/lpu-eligibility';
import { EligibilityAssessmentSchema } from '@/lib/validations/schemas';
import { evaluateAndSaveEligibility, getUserEligibilityData } from '@/services/eligibility.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const publicQuestions = LPU_QUIZ_QUESTIONS.map(({ id, question, options }) => ({
      id,
      question,
      options,
    }));

    const userId = await resolveAppUserId(req.headers.get('x-user-id') || req.nextUrl.searchParams.get('userId'));
    if (!userId) {
      return successResponse({
        tiers: LPU_PLACEMENT_TIERS,
        questions: publicQuestions,
        assessments: [],
        verification: null,
        user: null,
      });
    }

    const userData = await getUserEligibilityData(userId);
    return successResponse({
      tiers: LPU_PLACEMENT_TIERS,
      questions: publicQuestions,
      ...userData,
    });
  } catch (err) {
    return errorResponse(err.message || 'Failed to load LPU eligibility criteria.', 500);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) {
      return errorResponse('Please sign in to submit and save your LPU Eligibility Criteria Test.', 401);
    }

    const body = await req.json();
    const parsed = EligibilityAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Invalid assessment details.', 400, parsed.error.format());
    }

    const result = await evaluateAndSaveEligibility(userId, parsed.data);
    return successResponse(result, 201);
  } catch (err) {
    return errorResponse(err.message || 'Failed to evaluate eligibility.', 400);
  }
}
