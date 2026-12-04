import prisma from '@/lib/prisma';

/** Resolve the app user ID supplied by AuthContext and require campus verification. */
export async function requireVerifiedUser(userId) {
  if (!userId) return { error: { status: 401, message: 'Unauthenticated' }, user: null };

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, verificationStatus: true, isCampusVerified: true },
  });
  if (!user) return { error: { status: 403, message: 'User not found' }, user: null };
  if (!user.isCampusVerified || user.verificationStatus !== 'VERIFIED') {
    return { error: { status: 403, message: 'Account not verified' }, user: null };
  }
  return { error: null, user };
}
