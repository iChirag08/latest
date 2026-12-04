import { submitProposal } from '@/services/proposal.service';
import prisma from '@/lib/prisma';
import { resolveAppUserId } from '@/lib/clerk-user';
import { ProposalCreateSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const gigId = searchParams.get('gigId');
    const clientId = searchParams.get('clientId');
    const studentId = searchParams.get('studentId') || (!clientId && !gigId ? req.headers.get('x-user-id') : null);

    const where = {};
    if (gigId) where.gigId = gigId;
    if (studentId) where.studentId = studentId;
    if (clientId) where.gig = { clientId };

    const proposals = await prisma.proposal.findMany({
      where,
      include: {
        gig: {
          include: {
            client: { select: { id: true, name: true, avatarUrl: true, university: true } },
          },
        },
        student: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            university: true,
            studentProfile: {
              select: { headline: true, averageRating: true, completedProjectsCount: true },
            },
          },
        },
        project: {
          select: { id: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse({ proposals });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const studentId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!studentId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = ProposalCreateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const proposal = await submitProposal(studentId, validated.data);
    return successResponse({ proposal }, 201);
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
