import { requireAdmin } from '@/lib/auth';
import { listAllReports, resolveReport } from '@/services/admin.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(req) {
  const auth = await requireAdmin(req.headers.get('x-user-id'));
  if (auth.error) return errorResponse(auth.error.message, auth.error.status);
  try {
    const reports = await listAllReports();
    return successResponse({ reports });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function PATCH(req) {
  const auth = await requireAdmin(req.headers.get('x-user-id'));
  if (auth.error) return errorResponse(auth.error.message, auth.error.status);
  try {
    const body = await req.json();
    if (!body.reportId || !['RESOLVED', 'DISMISSED'].includes(body.status)) {
      return errorResponse('Invalid parameters', 400);
    }

    const updated = await resolveReport(body.reportId, body.status);
    return successResponse({ report: updated });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}
