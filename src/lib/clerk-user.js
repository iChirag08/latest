import { auth, currentUser } from '@clerk/nextjs/server';
import prisma from '@/lib/prisma';

async function ensureStudentProfile(user) {
  if (user.role === 'STUDENT') {
    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });
  }
  return user;
}

/** Link a verified Clerk identity to its CampusCraft user record. */
export async function syncCurrentClerkUser() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const identity = await currentUser();
  if (!identity || identity.id !== clerkId) return null;

  const emailAddress = identity.emailAddresses.find((entry) => entry.id === identity.primaryEmailAddressId)
    || identity.emailAddresses[0];
  const email = emailAddress?.emailAddress.trim().toLowerCase();
  if (!email) throw new Error('Add an email address to your Clerk account before continuing.');
  if (emailAddress.verification?.status !== 'verified') {
    throw new Error('Verify your Clerk email address before linking your CampusCraft account.');
  }

  const name = [identity.firstName, identity.lastName].filter(Boolean).join(' ').trim()
    || email.split('@')[0]
    || 'CampusCraft member';
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const signupRole = (identity.unsafeMetadata).campuscraftRole;
  const isLpuEmail = email.endsWith('@lpu.in') || email.endsWith('@lpu.co.in');
  const existing = await prisma.user.findUnique({ where: { clerkId } });
  if (existing) {
    const user = await prisma.user.update({
      where: { id: existing.id },
      data: {
        name,
        avatarUrl: existing.avatarUrl || identity.imageUrl || null,
        ...(!existing.university && isLpuEmail ? { university: 'Lovely Professional University' } : {}),
        ...(adminEmail === email ? { role: 'ADMIN' } : {}),
      },
    });
    return ensureStudentProfile(user);
  }

  const emailUser = await prisma.user.findUnique({ where: { email } });
  if (emailUser) {
    const user = await prisma.user.update({
      where: { id: emailUser.id },
      data: {
        clerkId,
        name,
        avatarUrl: emailUser.avatarUrl || identity.imageUrl || null,
        ...(!emailUser.university && isLpuEmail ? { university: 'Lovely Professional University' } : {}),
        ...(adminEmail === email ? { role: 'ADMIN' } : {}),
      },
    });
    return ensureStudentProfile(user);
  }

  try {
    const user = await prisma.user.create({
      data: {
        id: clerkId,
        clerkId,
        email,
        name,
        role: adminEmail && email === adminEmail ? 'ADMIN' : signupRole === 'CLIENT' ? 'CLIENT' : 'STUDENT',
        activeRole: signupRole === 'CLIENT' ? 'CLIENT' : 'STUDENT',
        university: isLpuEmail ? 'Lovely Professional University' : null,
        avatarUrl: identity.imageUrl || null,
      },
    });
    return ensureStudentProfile(user);
  } catch (error) {
    // Handles two first-login requests arriving at the same time.
    const linkedUser = await prisma.user.findFirst({ where: { OR: [{ clerkId }, { email }] } });
    if (linkedUser) return ensureStudentProfile(linkedUser);
    throw error;
  }
}

/** Clerk sessions always resolve to their linked app user; legacy app sessions use the supplied ID. */
export async function resolveAppUserId(fallbackUserId) {
  const { userId: clerkId } = await auth();
  if (clerkId) {
    const linkedUser = await prisma.user.findUnique({ where: { clerkId }, select: { id: true } });
    if (linkedUser) return linkedUser.id;
    const syncedUser = await syncCurrentClerkUser();
    return syncedUser?.id || null;
  }
  return fallbackUserId || null;
}
