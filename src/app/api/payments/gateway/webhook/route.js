import { processRazorpayWebhook } from '@/services/payment.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const signature = req.headers.get('x-razorpay-signature');
    if (!signature) {
      return errorResponse('Missing Razorpay webhook signature header.', 400);
    }

    const rawBody = await req.text();
    const result = await processRazorpayWebhook(rawBody, signature);
    return successResponse(result);
  } catch (err) {
    const msg = err.message || 'Webhook processing failed.';
    const status = msg.startsWith('Unauthorized') ? 401 : msg.includes('not configured') ? 503 : 400;
    return errorResponse(msg, status);
  }
}
