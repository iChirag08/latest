import { resolveAppUserId } from '@/lib/clerk-user';
import { GatewayOrderSchema } from '@/lib/validations/schemas';
import { createGatewayOrder, failGatewayPayment, getGatewayConfig } from '@/services/payment.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET() {
  const config = getGatewayConfig();
  return successResponse({
    configured: config.configured,
    mode: config.mode,
    provider: config.provider,
  });
}

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Please sign in to initiate a payment.', 401);

    const body = await req.json();
    const parsed = GatewayOrderSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Invalid payment request.', 400, parsed.error.format());
    }

    const result = await createGatewayOrder({
      userId,
      ...parsed.data,
    });

    return successResponse(result, 201);
  } catch (err) {
    const msg = err.message || 'Could not initialize payment order.';
    const status = msg.startsWith('Payment gateway is not configured')
      ? 503
      : msg.startsWith('Only the project client')
      ? 403
      : 400;
    return errorResponse(msg, status);
  }
}

export async function PATCH(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Unauthenticated', 401);

    const body = await req.json();
    const orderId = String(body.orderId || '').trim();
    if (!orderId) return errorResponse('orderId is required', 400);

    const updated = await failGatewayPayment({
      userId,
      orderId,
      paymentId: typeof body.paymentId === 'string' ? body.paymentId : undefined,
      reason: typeof body.reason === 'string' ? body.reason : undefined,
    });

    return successResponse({ transaction: updated });
  } catch (err) {
    const status = err.message === 'Unauthorized.' ? 403 : 400;
    return errorResponse(err.message || 'Could not update failed payment status.', status);
  }
}
