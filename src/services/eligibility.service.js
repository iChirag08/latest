import prisma from '@/lib/prisma';
import { LPU_QUIZ_QUESTIONS } from '@/lib/lpu-eligibility';

export async function evaluateAndSaveEligibility(userId, input) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      isCampusVerified: true,
      registrationNumber: true,
    },
  });

  if (!user) {
    throw new Error('User account not found.');
  }

  const latestVerification = await prisma.studentVerification.findFirst({
    where: { userId, status: 'VERIFIED' },
    orderBy: { updatedAt: 'desc' },
  });

  const isIdVerified = Boolean(user.isCampusVerified || latestVerification);

  let quizScore = 0;
  const quizDetails = LPU_QUIZ_QUESTIONS.map((q) => {
    const selected = input.answers[q.id];
    const isCorrect = selected === q.correctIndex;
    if (isCorrect) quizScore += 1;
    return {
      id: q.id,
      question: q.question,
      selectedIndex: typeof selected === 'number' ? selected : -1,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const quizTotal = LPU_QUIZ_QUESTIONS.length;
  const minAttendance = input.hasDutyLeaveRelaxation ? 65 : 75;

  const rules = [
    {
      code: 'ATTENDANCE',
      label: 'LPU Attendance Mandate',
      passed: input.attendancePercent >= minAttendance,
      actual: `${input.attendancePercent}%${input.hasDutyLeaveRelaxation ? ' (Duty/Medical Leave)' : ''}`,
      required: `>= ${minAttendance}%`,
    },
    {
      code: 'BACKLOGS',
      label: 'Active Backlogs / Reappears',
      passed: input.activeBacklogs === 0,
      actual: `${input.activeBacklogs} active`,
      required: '0 active for MNC/Dream (max 1 for select Internships)',
    },
    {
      code: 'SCHOOL_CONSISTENCY',
      label: '10th & 12th Academic Consistency',
      passed: input.tenthPercent >= 60 && input.twelfthPercent >= 60,
      actual: `10th: ${input.tenthPercent}% | 12th: ${input.twelfthPercent}%`,
      required: '>= 60% in both 10th and 12th',
    },
    {
      code: 'CGPA_BASELINE',
      label: 'University CGPA Standing',
      passed: input.cgpa >= 6.0,
      actual: `${input.cgpa.toFixed(2)} CGPA`,
      required: '>= 6.0 (Entry), >= 6.5 (MNC), >= 7.5 (Super-Dream)',
    },
    {
      code: 'DISCIPLINARY_UMC',
      label: 'Disciplinary & UMC Standing',
      passed: !input.hasDisciplinaryHold,
      actual: input.hasDisciplinaryHold ? 'Active Hold / UMC' : 'Clear Standing',
      required: 'No Active UMC / Disciplinary Hold',
    },
    {
      code: 'ID_VERIFICATION',
      label: 'LPU Student ID Verification',
      passed: isIdVerified,
      actual: isIdVerified ? 'Verified Campus Account' : 'Pending Verification',
      required: 'Verified LPU Registration ID',
    },
    {
      code: 'RULES_QUIZ',
      label: 'University Rules & Readiness Quiz',
      passed: quizScore >= 4,
      actual: `${quizScore} / ${quizTotal} correct`,
      required: '>= 4 / 6 correct',
    },
  ];

  const basePoliciesMet =
    !input.hasDisciplinaryHold &&
    input.attendancePercent >= minAttendance &&
    quizScore >= 4;

  let eligibleTier = 'Not Yet Eligible — Action Required';
  let overallEligible = false;

  if (
    basePoliciesMet &&
    input.activeBacklogs === 0 &&
    input.cgpa >= 7.5 &&
    input.tenthPercent >= 60 &&
    input.twelfthPercent >= 60
  ) {
    eligibleTier = 'Super-Dream & Product Drives (₹10L – ₹60L+)';
    overallEligible = true;
  } else if (
    basePoliciesMet &&
    input.activeBacklogs === 0 &&
    input.cgpa >= 6.5 &&
    input.tenthPercent >= 60 &&
    input.twelfthPercent >= 60
  ) {
    eligibleTier = 'Core & Standard MNC Drives (₹5L – ₹10L)';
    overallEligible = true;
  } else if (
    basePoliciesMet &&
    input.activeBacklogs <= 1 &&
    input.cgpa >= 6.0 &&
    input.tenthPercent >= 55 &&
    input.twelfthPercent >= 55
  ) {
    eligibleTier = 'Entry, Startup & Campus Internship Drives';
    overallEligible = true;
  }

  const failedLabels = rules.filter((r) => !r.passed).map((r) => r.label);
  const summary = overallEligible
    ? `Qualified for ${eligibleTier}. Quiz Score: ${quizScore}/${quizTotal}.${
        !isIdVerified ? ' Complete LPU ID Verification to unlock full verified campus badges.' : ''
      }`
    : `Currently ineligible for LPU placement drives. Attention needed on: ${failedLabels.join(', ')}.`;

  const saved = await prisma.$transaction(async (tx) => {
    const record = await tx.eligibilityAssessment.create({
      data: {
        userId,
        registrationNumber: input.registrationNumber.trim(),
        program: input.program.trim(),
        semester: input.semester.trim(),
        cgpa: Number(input.cgpa.toFixed(2)),
        tenthPercent: Number(input.tenthPercent.toFixed(1)),
        twelfthPercent: Number(input.twelfthPercent.toFixed(1)),
        attendancePercent: Number(input.attendancePercent.toFixed(1)),
        activeBacklogs: input.activeBacklogs,
        hasDutyLeaveRelaxation: input.hasDutyLeaveRelaxation,
        hasDisciplinaryHold: input.hasDisciplinaryHold,
        isIdVerified,
        quizScore,
        quizTotal,
        overallEligible,
        eligibleTier,
        rulesPassedJson: rules,
        answersJson: quizDetails,
        summary,
      },
    });

    await tx.notification.create({
      data: {
        userId,
        title: overallEligible ? 'LPU Placement Eligibility Qualified' : 'LPU Eligibility Assessment Saved',
        description: `${eligibleTier} (${quizScore}/${quizTotal} on rules quiz).`,
        link: '/eligibility',
      },
    });

    return record;
  });

  return {
    assessment: saved,
    rules,
    quizDetails,
  };
}

export async function getUserEligibilityData(userId) {
  const [user, verification, assessments] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        department: true,
        semester: true,
        registrationNumber: true,
        isCampusVerified: true,
      },
    }),
    prisma.studentVerification.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        registrationNumber: true,
        department: true,
        academicYear: true,
        status: true,
      },
    }),
    prisma.eligibilityAssessment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);

  return {
    user,
    verification,
    assessments,
  };
}
