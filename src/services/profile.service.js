import prisma from '@/lib/prisma';
import { ensureSkill } from './skills.service';

export async function getStudentProfileByUserId(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
  if (!user) throw new Error('User not found');

  let profile = await prisma.studentProfile.findUnique({
    where: { userId },
    include: {
      user: true,
      skills: {
        include: { skill: true },
        orderBy: { createdAt: 'desc' },
      },
      portfolioItems: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!profile && user.role === 'STUDENT') {
    // Only initialize student freelancing profiles for STUDENT accounts
    profile = await prisma.studentProfile.create({
      data: {
        userId,
        headline: null,
        bio: null,
      },
      include: {
        user: true,
        skills: {
          include: { skill: true },
        },
        portfolioItems: true,
      },
    });
  }

  return profile;
}

export async function updateStudentProfile(userId, data) {
  const { name, ...profileData } = data;

  if (name) {
    await prisma.user.update({
      where: { id: userId },
      data: { name },
    });
  }

  return await prisma.studentProfile.upsert({
    where: { userId },
    update: profileData,
    create: {
      userId,
      ...profileData,
    },
    include: {
      user: true,
      skills: { include: { skill: true } },
      portfolioItems: true,
    },
  });
}

async function requireStudentProfile(userId) {
  const profile = await getStudentProfileByUserId(userId);
  if (!profile) {
    throw new Error('Only STUDENT accounts have a freelancer profile.');
  }
  return profile;
}

export async function addStudentSkill(userId, skillName, category, proficiency) {
  const profile = await requireStudentProfile(userId);
  const skill = await ensureSkill(skillName, category);

  return await prisma.studentSkill.upsert({
    where: {
      studentProfileId_skillId: {
        studentProfileId: profile.id,
        skillId: skill.id,
      },
    },
    update: { proficiency: proficiency },
    create: {
      studentProfileId: profile.id,
      skillId: skill.id,
      proficiency: proficiency,
    },
    include: { skill: true },
  });
}

export async function removeStudentSkill(userId, studentSkillId) {
  const profile = await requireStudentProfile(userId);
  return await prisma.studentSkill.deleteMany({
    where: {
      id: studentSkillId,
      studentProfileId: profile.id,
    },
  });
}

export async function addPortfolioItem(userId, data) {
  const profile = await requireStudentProfile(userId);
  return await prisma.portfolio.create({
    data: {
      studentProfileId: profile.id,
      title: data.title,
      description: data.description,
      imageUrl: data.imageUrl,
      technologies: data.technologies,
      projectUrl: data.projectUrl,
      githubUrl: data.githubUrl,
    },
  });
}

export async function updatePortfolioItem(userId, portfolioId, data) {
  const profile = await requireStudentProfile(userId);
  return await prisma.portfolio.update({
    where: {
      id: portfolioId,
      studentProfileId: profile.id,
    },
    data,
  });
}

export async function deletePortfolioItem(userId, portfolioId) {
  const profile = await requireStudentProfile(userId);
  return await prisma.portfolio.deleteMany({
    where: {
      id: portfolioId,
      studentProfileId: profile.id,
    },
  });
}

export async function getPublicFreelancerProfile(userId) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId },
    include: {
      user: true,
      skills: {
        include: { skill: true },
      },
      portfolioItems: true,
    },
  });

  if (!profile || profile.user.role !== 'STUDENT') return null;

  // Fetch reviews received by this student
  const reviews = await prisma.review.findMany({
    where: { targetUserId: userId },
    include: {
      reviewer: {
        select: { id: true, name: true, avatarUrl: true, university: true },
      },
      project: {
        select: { id: true, title: true, agreedBudget: true, createdAt: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return {
    ...profile,
    reviews,
  };
}

export async function listFreelancers(filters) {
  const where = {
    user: {
      status: 'ACTIVE',
      role: 'STUDENT',
    },
  };

  if (filters?.availability && filters.availability !== 'ALL') {
    where.availability = filters.availability;
  }

  if (filters?.experienceLevel && filters.experienceLevel !== 'ALL') {
    where.experienceLevel = filters.experienceLevel;
  }

  if (filters?.search) {
    where.OR = [
      { user: { name: { contains: filters.search } } },
      { headline: { contains: filters.search } },
      { bio: { contains: filters.search } },
    ];
  }

  if (filters?.skill && filters.skill !== 'ALL') {
    where.skills = {
      some: {
        skill: {
          name: { equals: filters.skill },
        },
      },
    };
  }

  return await prisma.studentProfile.findMany({
    where,
    include: {
      user: true,
      skills: {
        include: { skill: true },
      },
      portfolioItems: {
        take: 2,
      },
    },
    orderBy: [
      { averageRating: 'desc' },
      { completedProjectsCount: 'desc' },
    ],
  });
}
