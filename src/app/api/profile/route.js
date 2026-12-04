import { getStudentProfileByUserId, updateStudentProfile, listFreelancers } from '@/services/profile.service';
import { ProfileUpdateSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';
import { resolveAppUserId } from '@/lib/clerk-user';

export async function GET(req) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const isList = searchParams.get('list');

    if (isList === 'true') {
      const search = searchParams.get('search') || undefined;
      const skill = searchParams.get('skill') || undefined;
      const availability = searchParams.get('availability') || undefined;
      const experienceLevel = searchParams.get('experienceLevel') || undefined;

      const freelancers = await listFreelancers({ search, skill, availability, experienceLevel });
      return successResponse({ freelancers });
    }

    const userId = await resolveAppUserId(req.headers.get('x-user-id') || searchParams.get('userId'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const profile = await getStudentProfileByUserId(userId);
    return successResponse({ profile });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = ProfileUpdateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const profile = await updateStudentProfile(userId, validated.data);
    return successResponse({ profile });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
