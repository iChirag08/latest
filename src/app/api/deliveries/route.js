import { submitDelivery } from '@/services/delivery.service';
import { resolveAppUserId } from '@/lib/clerk-user';
import { DeliverySubmitSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(req) {
  try {
    const studentId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!studentId) return errorResponse('Unauthenticated', 401);
    const body = await req.json();

    const validated = DeliverySubmitSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const delivery = await submitDelivery(studentId, validated.data);
    return successResponse({ delivery }, 201);
  } catch (err) {
    return errorResponse(err.message, 400);
  }
}
