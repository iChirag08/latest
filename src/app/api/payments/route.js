import {
  getProjectPayment,
  getUserPaymentsLedger,
  refundPayment,
  releasePayment,
} from '@/services/payment.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);

    const projectId = req.nextUrl.searchParams.get('projectId');
    if (projectId) {
      const payment = await getProjectPayment(projectId, userId);
      return successResponse({ payment });
    }

    const ledger = await getUserPaymentsLedger(userId);
    return successResponse(ledger);
  } catch (err) {
    const status = err.message === 'Unauthorized' ? 403 : err.message === 'Project not found' ? 404 : 400;
    return errorResponse(err.message, status);
  }
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);

    const body = await req.json();
    const action = String(body.action || '').toUpperCase();

    if (action === 'FUND') {
      return errorResponse(
        'Direct escrow funding without gateway payment is disabled. Complete Razorpay checkout via /api/payments/gateway/order.',
        400
      );
    }

    if (action === 'RELEASE') {
      if (!body.paymentId && !body.projectId) return errorResponse('paymentId or projectId is required', 400);
      const payment = await releasePayment({
        userId,
        paymentId: body.paymentId,
        projectId: body.projectId,
        notes: typeof body.notes === 'string' ? body.notes : undefined,
      });
      return successResponse({ payment, message: 'Payment released to freelancer.' });
    }

    if (action === 'REFUND') {
      if (!body.paymentId && !body.projectId) return errorResponse('paymentId or projectId is required', 400);
      const payment = await refundPayment({
        userId,
        paymentId: body.paymentId,
        projectId: body.projectId,
        notes: typeof body.notes === 'string' ? body.notes : undefined,
      });
      return successResponse({ payment, message: 'Escrow payment marked as refunded.' });
    }

    return errorResponse('Invalid payment action. Use FUND, RELEASE, or REFUND.', 400);
  } catch (err) {
    const status = err.message?.startsWith('Only the client') ? 403 : 400;
    return errorResponse(err.message, status);
  }
}
