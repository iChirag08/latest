import prisma from '@/lib/prisma';

export function checkCampusVerification(email) {
  if (!email || !email.includes('@')) return { isVerified: false, domain: null };
  
  const domain = email.split('@')[1].toLowerCase();
  const allowedConfig = process.env.ALLOWED_UNIVERSITY_DOMAINS || 'lpu.in,lpu.co.in,edu,ac.in';
  const allowedList = allowedConfig.split(',').map((d) => d.trim().toLowerCase());

  const isVerified = allowedList.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`));
  return {
    isVerified,
    domain: isVerified ? domain : null,
  };
}

export async function getSessionUser(userIdOrEmail) {
  if (!userIdOrEmail) return null;

  return await prisma.user.findFirst({
    where: {
      OR: [{ id: userIdOrEmail }, { email: userIdOrEmail }],
    },
    include: {
      studentProfile: {
        include: {
          skills: { include: { skill: true } },
          portfolioItems: true,
        },
      },
    },
  });
}
