import { acceptProposal, rejectProposal } from '@/services/proposal.service';
import prisma from '@/lib/prisma';
import { resolveAppUserId } from '@/lib/clerk-user';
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

    if (body.action === 'ACCEPT') {
      const project = await acceptProposal(routeParams.id, userId);
      return successResponse({ project, message: 'Proposal accepted and project initialized!' });
    } else if (body.action === 'REJECT') {
      const proposal = await rejectProposal(routeParams.id, userId);
      return successResponse({ proposal, message: 'Proposal rejected.' });
    } else if (body.action === 'WITHDRAW') {
      const existing = await prisma.proposal.findUnique({ where: { id: routeParams.id } });
      if (!existing || existing.studentId !== userId) {
        return errorResponse('Unauthorized or proposal not found.', 403);
      }
      if (existing.status !== 'PENDING') {
        return errorResponse('Only pending proposals can be withdrawn.', 400);
      }
      const proposal = await prisma.proposal.update({
        where: { id: routeParams.id },
        data: { status: 'WITHDRAWN' },
      });
      return successResponse({ proposal, message: 'Proposal withdrawn.' });
    }

    return errorResponse('Invalid proposal action', 400);
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
