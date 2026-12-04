import prisma from '@/lib/prisma';
import { resolveAppUserId } from '@/lib/clerk-user';
import { ReportCreateSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const reporterId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!reporterId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = ReportCreateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse('Validation failed', 400, validated.error.format());
    }

    const report = await prisma.report.create({
      data: {
        reporterId,
        targetUserId: validated.data.targetUserId || null,
        gigId: validated.data.gigId || null,
        reason: validated.data.reason,
        details: validated.data.details || null,
      },
    });

    return successResponse({ report }, 201);
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
