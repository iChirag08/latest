import prisma from '@/lib/prisma';
import { successResponse, errorResponse } from '@/lib/api-response';
import { resolveAppUserId } from '@/lib/clerk-user';

export async function GET(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id') || req.nextUrl.searchParams.get('userId'));
    if (!userId) return errorResponse('Unauthenticated', 401);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        studentProfile: {
          include: {
            skills: { include: { skill: true } },
            portfolioItems: true,
          },
        },
      },
    });

    if (!user) {
      return errorResponse('User session not found', 404);
    }

    return successResponse({ user });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function PATCH(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    if (body.activeRole && ['STUDENT', 'CLIENT'].includes(body.activeRole)) {
      const current = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
      if (!current) return errorResponse('User not found', 404);
      if (current.role !== 'ADMIN') {
        const enforced = current.role === 'CLIENT' ? 'CLIENT' : 'STUDENT';
        return errorResponse(`Your account role is fixed as ${enforced}.`, 403);
      }
      const updated = await prisma.user.update({
        where: { id: userId },
        data: { activeRole: body.activeRole },
      });
      return successResponse({ user: updated });
    }

    return errorResponse('Invalid role switch parameter', 400);
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
