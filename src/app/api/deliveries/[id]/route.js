import { reviewDelivery } from '@/services/delivery.service';
import prisma from '@/lib/prisma';
import { resolveAppUserId } from '@/lib/clerk-user';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const delivery = await prisma.delivery.findUnique({
      where: { id: routeParams.id },
      include: {
        milestone: true,
        student: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    if (!delivery) return errorResponse('Delivery not found', 404);
    return successResponse({ delivery });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function PATCH(
  req,
  { params }
) {
  const routeParams = await params;
  try {
    const clientId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!clientId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    if (!['APPROVED', 'REVISION_REQUESTED'].includes(body.status)) {
      return errorResponse('Invalid delivery review status', 400);
    }

    const reviewed = await reviewDelivery(
      routeParams.id,
      clientId,
      body.status,
      body.feedback
    );

    return successResponse({ delivery: reviewed });
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
