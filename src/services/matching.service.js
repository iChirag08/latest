import prisma from '@/lib/prisma';

const EXPERIENCE_RANKS = {
  BEGINNER: 1,
  INTERMEDIATE: 2,
  EXPERT: 3,
};

export async function matchTalentForGig(
  gigId,
  options
) {
  const gig = await prisma.gig.findUnique({
    where: { id: gigId },
    include: {
      skills: {
        include: { skill: true },
      },
    },
  });

  if (!gig) {
    throw new Error('Gig not found');
  }

  const requiredSkillNames = gig.skills.map((s) => s.skill.name.toLowerCase());
  const gigExpRank = EXPERIENCE_RANKS[gig.experienceRequirement.toUpperCase()] || 2;

  // Retrieve active students
  const students = await prisma.user.findMany({
    where: {
      status: 'ACTIVE',
      role: 'STUDENT',
      id: { not: gig.clientId },
    },
    include: {
      studentProfile: {
        include: {
          skills: {
            include: { skill: true },
          },
          portfolioItems: {
            take: 2,
            orderBy: { createdAt: 'desc' },
          },
        },
      },
    },
  });

  const recommendations = [];

  for (const student of students) {
    const profile = student.studentProfile;
    const profileSkills = profile?.skills || [];
    const availability = (profile?.availability || 'AVAILABLE').toUpperCase();
    const experienceLevel = profile?.experienceLevel || 'INTERMEDIATE';

    // Check filter for unavailable students
    if (!options?.includeUnavailable && availability === 'UNAVAILABLE') {
      continue;
    }

    // 1. Calculate Skill Match (70% weight)
    const studentSkillMap = {};
    profileSkills.forEach((sk) => {
      studentSkillMap[sk.skill.name.toLowerCase()] = sk.proficiency.toUpperCase();
    });

    const matched = [];
    const missing = [];

    if (requiredSkillNames.length === 0) {
      // If gig specifies no specific skills, base match is neutral
      matched.push(...profileSkills.map((s) => s.skill.name));
    } else {
      for (const reqSkill of gig.skills) {
        const lowerName = reqSkill.skill.name.toLowerCase();
        if (studentSkillMap[lowerName]) {
          matched.push(reqSkill.skill.name);
        } else {
          missing.push(reqSkill.skill.name);
        }
      }
    }

    const totalRequired = requiredSkillNames.length > 0 ? requiredSkillNames.length : 1;
    const skillMatchPercentage = (matched.length / totalRequired) * 100;

    // 2. Calculate Availability Score (20% weight)
    let availabilityScore = 0;
    if (availability === 'AVAILABLE') {
      availabilityScore = 100;
    } else if (availability === 'BUSY') {
      availabilityScore = 40;
    } else {
      availabilityScore = 0;
    }

    // 3. Calculate Experience Score (10% weight)
    const studentExpRank = EXPERIENCE_RANKS[experienceLevel.toUpperCase()] || 2;
    let experienceScore = 100;
    if (studentExpRank >= gigExpRank) {
      experienceScore = 100;
    } else if (studentExpRank === gigExpRank - 1) {
      experienceScore = 60;
    } else {
      experienceScore = 30;
    }

    // Final Matching Score = (70% × Skill Match) + (20% × Availability Score) + (10% × Experience Score)
    const rawFinalScore =
      0.7 * skillMatchPercentage +
      0.2 * availabilityScore +
      0.1 * experienceScore;

    const finalScore = Math.min(100, Math.round(rawFinalScore));

    // Formulate transparent recommendation explanation
    let reason = '';
    if (skillMatchPercentage === 100) {
      reason = `Perfect skill fit (${matched.length}/${totalRequired} required skills match). Currently ${availability.toLowerCase()} with ${experienceLevel.toLowerCase()} expertise.`;
    } else if (skillMatchPercentage >= 50) {
      reason = `Strong candidate matching ${matched.length}/${totalRequired} required skills (${matched.join(', ')}).`;
    } else {
      reason = `Partial skill match (${matched.length}/${totalRequired}). Recommended based on campus verification and availability.`;
    }

    recommendations.push({
      studentId: student.id,
      studentName: student.name,
      isCampusVerified: student.isCampusVerified,
      hasProfile: profile !== null,
      avatarUrl: student.avatarUrl,
      university: student.university,
      department: student.department,
      headline: profile?.headline || null,
      bio: profile?.bio || null,
      availability,
      experienceLevel,
      hourlyRate: profile?.hourlyRate || null,
      averageRating: profile?.averageRating || 0,
      completedProjectsCount: profile?.completedProjectsCount || 0,
      finalScore,
      skillMatchScore: Math.round(skillMatchPercentage),
      availabilityScore,
      experienceScore,
      matchedSkills: matched,
      missingSkills: missing,
      recommendationReason: reason,
      portfolioPreview: profile?.portfolioItems.map((p) => ({
        title: p.title,
        description: p.description,
        imageUrl: p.imageUrl,
        projectUrl: p.projectUrl,
      })) || [],
    });
  }

  // Sort descending by final score
  return recommendations.sort((a, b) => b.finalScore - a.finalScore);
}
