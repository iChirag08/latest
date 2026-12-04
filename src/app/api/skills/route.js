import { getAllSkills, getSkillsByCategory } from '@/services/skills.service';
import { addStudentSkill } from '@/services/profile.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { AddSkillSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const grouped = req.nextUrl.searchParams.get('grouped');
    if (grouped === 'true') {
      const categories = await getSkillsByCategory();
      return successResponse({ categories });
    }

    const skills = await getAllSkills();
    return successResponse({ skills });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = AddSkillSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse('Validation failed', 400, validated.error.format());
    }

    const studentSkill = await addStudentSkill(
      userId,
      validated.data.skillName,
      validated.data.category,
      validated.data.proficiency
    );

    return successResponse({ studentSkill }, 201);
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
