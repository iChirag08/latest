import prisma from '@/lib/prisma';
import { resolveAppUserId } from '@/lib/clerk-user';

/** Resolve an app user ID supplied by Clerk or the existing AuthContext and require ADMIN. */
export async function requireAdmin(userId) {
  const resolvedId = await resolveAppUserId(userId);
  if (!resolvedId) {
    return { error: { status: 401, message: 'Unauthenticated' }, admin: false, user: null };
  }

  const user = await prisma.user.findUnique({
    where: { id: resolvedId },
    select: { id: true, role: true },
  });

  if (!user) {
    return { error: { status: 403, message: 'User not found' }, admin: false, user: null };
  }
  if (user.role !== 'ADMIN') {
    return { error: { status: 403, message: 'Forbidden: admin only' }, admin: false, user };
  }

  return { error: null, admin: true, user };
}
