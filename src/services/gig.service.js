import prisma from '@/lib/prisma';
import { ensureSkill } from './skills.service';

export async function createGig(clientId, data) {
  const { skillNames, ...gigData } = data;
  const skills = Array.isArray(skillNames)
    ? await Promise.all(
        Array.from(new Set(skillNames.map((name) => name.trim()).filter(Boolean))).map((name) =>
          ensureSkill(name, gigData.category || 'General'),
        ),
      )
    : [];

  const gig = await prisma.gig.create({
    data: {
      clientId,
      title: gigData.title,
      description: gigData.description,
      category: gigData.category,
      budgetType: gigData.budgetType || 'FIXED',
      minBudget: parseFloat(gigData.minBudget),
      maxBudget: parseFloat(gigData.maxBudget),
      deadline: new Date(gigData.deadline),
      estimatedDuration: gigData.estimatedDuration || '7 days',
      experienceRequirement: gigData.experienceRequirement || 'INTERMEDIATE',
      freelancersNeeded: parseInt(gigData.freelancersNeeded || 1, 10),
      additionalInstructions: gigData.additionalInstructions || null,
      attachmentUrl: gigData.attachmentUrl || null,
      status: 'OPEN',
      skills: {
        create: skills.map((skill) => ({ skill: { connect: { id: skill.id } } })),
      },
    },
  });

  return await getGigById(gig.id);
}

export async function getGigById(id) {
  return await prisma.gig.findUnique({
    where: { id },
    include: {
      client: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          university: true,
          department: true,
          isCampusVerified: true,
        },
      },
      skills: {
        include: { skill: true },
      },
      proposals: {
        include: {
          student: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              university: true,
              studentProfile: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
      projects: true,
    },
  });
}

export async function listGigs(filters) {
  const where = {};

  if (filters?.status && filters.status !== 'ALL') {
    where.status = filters.status;
  } else if (!filters?.status) {
    where.status = 'OPEN';
  }

  if (filters?.category && filters.category !== 'ALL') {
    where.category = filters.category;
  }

  if (filters?.search) {
    where.OR = [
      { title: { contains: filters.search } },
      { description: { contains: filters.search } },
    ];
  }

  if (filters?.minBudget) {
    where.minBudget = { gte: filters.minBudget };
  }

  if (filters?.maxBudget) {
    where.maxBudget = { lte: filters.maxBudget };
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

  let orderBy = { createdAt: 'desc' };
  if (filters?.sortBy === 'budget_desc') {
    orderBy = { maxBudget: 'desc' };
  } else if (filters?.sortBy === 'budget_asc') {
    orderBy = { minBudget: 'asc' };
  }

  return await prisma.gig.findMany({
    where,
    include: {
      client: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          university: true,
          isCampusVerified: true,
        },
      },
      skills: {
        include: { skill: true },
      },
      _count: {
        select: { proposals: true },
      },
    },
    orderBy,
  });
}

export async function updateGigStatus(gigId, clientId, status) {
  const gig = await prisma.gig.findUnique({ where: { id: gigId }, select: { clientId: true } });
  if (!gig) throw new Error('Gig not found');
  if (gig.clientId !== clientId) throw new Error('Unauthorized');

  return await prisma.gig.update({
    where: { id: gigId },
    data: { status: status },
  });
}
