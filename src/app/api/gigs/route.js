import { listGigs, createGig } from '@/services/gig.service';
import { GigCreateSchema } from '@/lib/validations/schemas';
import { successResponse, errorResponse } from '@/lib/api-response';
import { resolveAppUserId } from '@/lib/clerk-user';
import prisma from '@/lib/prisma';

export async function GET(req) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get('search') || undefined;
    const category = searchParams.get('category') || undefined;
    const skill = searchParams.get('skill') || undefined;
    const minBudget = searchParams.get('minBudget') ? parseFloat(searchParams.get('minBudget')) : undefined;
    const maxBudget = searchParams.get('maxBudget') ? parseFloat(searchParams.get('maxBudget')) : undefined;
    const status = searchParams.get('status') || undefined;
    const sortBy = (searchParams.get('sortBy')) || 'newest';

    const gigs = await listGigs({
      search,
      category,
      skill,
      minBudget,
      maxBudget,
      status,
      sortBy,
    });

    return successResponse({ gigs });
  } catch (err) {
    return errorResponse(err.message, 500);
  }
}

export async function POST(req) {
  try {
    const clientId = await resolveAppUserId(req.headers.get('x-user-id'));
    if (!clientId) return errorResponse('Sign in before publishing a gig.', 401);
    const account = await prisma.user.findUnique({ where: { id: clientId }, select: { role: true, status: true } });
    if (!account || account.status !== 'ACTIVE') return errorResponse('Your account is unavailable.', 403);
    if (!['CLIENT', 'ADMIN'].includes(account.role)) {
      return errorResponse('Only Client accounts can post gigs. Students apply to gigs from Browse Gigs.', 403);
    }
    const body = await req.json();

    const validated = GigCreateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse(validated.error.issues[0]?.message || 'Validation failed', 400, validated.error.format());
    }

    const gig = await createGig(clientId, validated.data);
    return successResponse({ gig }, 201);
  } catch (err) {
    console.error('Could not publish gig:', err);
    return errorResponse(err.message || 'Could not publish gig.', 500);
  }
}
