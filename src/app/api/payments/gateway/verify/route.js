import { resolveAppUserId } from '@/lib/clerk-user';
import { GatewayVerifySchema } from '@/lib/validations/schemas';
import { verifyGatewayPayment } from '@/services/payment.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const userId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!userId) return errorResponse('Please sign in to complete payment verification.', 401);

    const body = await req.json();
    const parsed = GatewayVerifySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Invalid payment verification payload.', 400, parsed.error.format());
    }

    const result = await verifyGatewayPayment({
      userId,
      orderId: parsed.data.orderId,
      paymentId: parsed.data.paymentId,
      signature: parsed.data.signature,
    });

    return successResponse(result);
  } catch (err) {
    const msg = err.message || 'Payment verification failed.';
    const status = msg.startsWith('Unauthorized') ? 403 : msg.startsWith('Payment gateway is not configured') ? 503 : 400;
    return errorResponse(msg, status);
  }
}
