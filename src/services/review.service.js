import prisma from '@/lib/prisma';

export async function submitReview(
  reviewerId,
  data
) {
  let resolvedTargetUserId = data.targetUserId;
  let reviewSubjectTitle = 'campus collaboration';

  if (data.projectId) {
    const project = await prisma.project.findUnique({
      where: { id: data.projectId },
      include: { student: true },
    });

    if (!project) throw new Error('Project not found');

    if (project.clientId !== reviewerId && project.studentId !== reviewerId) {
      throw new Error('Unauthorized: Only project participants can leave reviews.');
    }

    const existing = await prisma.review.findUnique({
      where: {
        projectId_reviewerId: {
          projectId: data.projectId,
          reviewerId,
        },
      },
    });

    if (existing) {
      throw new Error('You have already submitted a review for this project.');
    }

    resolvedTargetUserId = reviewerId === project.clientId ? project.studentId : project.clientId;
    reviewSubjectTitle = `"${project.title}"`;
  } else if (resolvedTargetUserId) {
    if (resolvedTargetUserId === reviewerId) {
      throw new Error('You cannot submit a review for your own account.');
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: resolvedTargetUserId },
      select: { id: true, name: true },
    });

    if (!targetUser) {
      throw new Error('Selected freelancer was not found.');
    }

    const existingDirect = await prisma.review.findFirst({
      where: {
        projectId: null,
        reviewerId,
        targetUserId: resolvedTargetUserId,
      },
    });

    if (existingDirect) {
      throw new Error('You have already submitted a direct review for this freelancer.');
    }
  } else {
    throw new Error('Please choose a project or freelancer to review.');
  }

  const targetUserId = resolvedTargetUserId;

  const review = await prisma.$transaction(async (tx) => {
    const rev = await tx.review.create({
      data: {
        projectId: data.projectId || null,
        reviewerId,
        targetUserId,
        rating: Math.max(1, Math.min(5, Math.round(data.rating))),
        comment: data.comment.trim(),
      },
      include: {
        reviewer: {
          select: { id: true, name: true, avatarUrl: true, university: true, role: true },
        },
        targetUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            university: true,
            studentProfile: { select: { headline: true } },
          },
        },
        project: {
          select: { id: true, title: true, agreedBudget: true, createdAt: true },
        },
      },
    });

    const allTargetReviews = await tx.review.findMany({
      where: { targetUserId },
      select: { rating: true },
    });

    const totalReviews = allTargetReviews.length;
    const avgRating =
      totalReviews > 0
        ? allTargetReviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        : 0;

    await tx.studentProfile.updateMany({
      where: { userId: targetUserId },
      data: {
        averageRating: parseFloat(avgRating.toFixed(1)),
        totalReviews,
      },
    });

    await tx.notification.create({
      data: {
        userId: targetUserId,
        title: `New ${rev.rating}★ Review Received!`,
        description: `${rev.reviewer.name} reviewed your work on ${reviewSubjectTitle}.`,
        link: `/freelancers/${targetUserId}`,
      },
    });

    return rev;
  });

  return review;
}

export async function getStudentReviews(userId) {
  return await prisma.review.findMany({
    where: { targetUserId: userId },
    include: {
      reviewer: {
        select: { id: true, name: true, avatarUrl: true, university: true, role: true },
      },
      targetUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          university: true,
          studentProfile: { select: { headline: true } },
        },
      },
      project: {
        select: { id: true, title: true, agreedBudget: true, createdAt: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getPlatformReviews() {
  const reviews = await prisma.review.findMany({
    include: {
      reviewer: {
        select: { id: true, name: true, avatarUrl: true, university: true, role: true },
      },
      targetUser: {
        select: {
          id: true,
          name: true,
          avatarUrl: true,
          university: true,
          studentProfile: { select: { headline: true } },
        },
      },
      project: {
        select: { id: true, title: true, agreedBudget: true, createdAt: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number((reviews.reduce((sum, item) => sum + item.rating, 0) / totalReviews).toFixed(1))
      : 0;
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((item) => item.rating === stars).length,
  }));

  return {
    reviews,
    stats: {
      totalReviews,
      averageRating,
      fiveStarCount: breakdown[0].count,
      breakdown,
    },
  };
}
