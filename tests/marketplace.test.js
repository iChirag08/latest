import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { createHmac } from 'crypto';
import prisma from '../src/lib/prisma';
import { checkCampusVerification } from '../src/lib/auth/auth-helper';
import { addStudentSkill, addPortfolioItem, getPublicFreelancerProfile } from '../src/services/profile.service';
import { createGig, listGigs } from '../src/services/gig.service';
import { matchTalentForGig } from '../src/services/matching.service';
import { submitProposal, acceptProposal } from '../src/services/proposal.service';
import { submitDelivery, reviewDelivery } from '../src/services/delivery.service';
import { updateMilestoneStatus } from '../src/services/milestone.service';
import { submitReview } from '../src/services/review.service';
import {
  releasePayment,
  refundPayment,
  createGatewayOrder,
  verifyGatewayPayment,
  getUserPaymentsLedger,
} from '../src/services/payment.service';
import { evaluateAndSaveEligibility, getUserEligibilityData } from '../src/services/eligibility.service';
import { LPU_QUIZ_QUESTIONS } from '../src/lib/lpu-eligibility';

describe('CampusCraft Full-Stack Marketplace Core Tests', () => {
  const runSuffix = Date.now().toString(36);
  let studentId = '';
  let clientId = '';
  let matchingGigId = '';
  const createdGigIds = [];

  beforeAll(async () => {
    await prisma.$connect();

    const student = await prisma.user.create({
      data: {
        email: `test.student.${runSuffix}@lpu.in`,
        name: 'Test LPU Student',
        role: 'STUDENT',
        activeRole: 'STUDENT',
        university: 'Lovely Professional University',
        department: 'Computer Science',
        isCampusVerified: true,
        verificationStatus: 'VERIFIED',
        verifiedDomain: 'lpu.in',
        status: 'ACTIVE',
      },
    });
    studentId = student.id;

    await prisma.studentProfile.create({
      data: {
        userId: studentId,
        headline: 'Full-Stack Campus Developer',
        bio: 'Isolated automated test profile.',
        availability: 'AVAILABLE',
        experienceLevel: 'INTERMEDIATE',
        hourlyRate: 400,
      },
    });

    const client = await prisma.user.create({
      data: {
        email: `test.client.${runSuffix}@lpu.in`,
        name: 'Test LPU Client',
        role: 'CLIENT',
        activeRole: 'CLIENT',
        university: 'Lovely Professional University',
        department: 'Student Organizations',
        isCampusVerified: true,
        verificationStatus: 'VERIFIED',
        verifiedDomain: 'lpu.in',
        status: 'ACTIVE',
      },
    });
    clientId = client.id;

    for (const skillName of ['HTML', 'CSS', 'JavaScript', 'React']) {
      await addStudentSkill(studentId, skillName, 'Web Development', 'EXPERT');
    }

    const baseGig = await createGig(clientId, {
      title: `LPU Campus Fest Event Portal ${runSuffix}`,
      description: 'Need a fast responsive portal for campus hackathon and fest registrations.',
      category: 'Web Development',
      budgetType: 'FIXED',
      minBudget: 2500,
      maxBudget: 4000,
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      estimatedDuration: '10 days',
      experienceRequirement: 'INTERMEDIATE',
      freelancersNeeded: 1,
      skillNames: ['HTML', 'CSS', 'JavaScript', 'React'],
    });
    matchingGigId = baseGig.id;
    createdGigIds.push(baseGig.id);
  }, 30000);

  afterAll(async () => {
    if (createdGigIds.length > 0) {
      await prisma.project.deleteMany({ where: { gigId: { in: createdGigIds } } });
      await prisma.proposal.deleteMany({ where: { gigId: { in: createdGigIds } } });
      await prisma.gig.deleteMany({ where: { id: { in: createdGigIds } } });
    }
    if (studentId || clientId) {
      const ids = [studentId, clientId].filter(Boolean);
      await prisma.review.deleteMany({ where: { OR: [{ reviewerId: { in: ids } }, { targetUserId: { in: ids } }] } });
      await prisma.notification.deleteMany({ where: { userId: { in: ids } } });
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.$disconnect();
  }, 30000);

  describe('Campus Verification & Auth Security', () => {
    it('verifies university emails with approved domains', () => {
      expect(checkCampusVerification('student@lpu.in').isVerified).toBe(true);
      expect(checkCampusVerification('researcher@mit.edu').isVerified).toBe(true);
      expect(checkCampusVerification('random@gmail.com').isVerified).toBe(false);
      expect(checkCampusVerification('test@yahoo.com').isVerified).toBe(false);
    });
  });

  describe('Module 1: Skill & Portfolio Service', () => {
    it('adds and manages student skills with proficiency', async () => {
      const studentSkill = await addStudentSkill(studentId, 'Next.js', 'Web Development', 'EXPERT');
      expect(studentSkill).toBeDefined();
      expect(studentSkill.proficiency).toBe('EXPERT');

      const profile = await getPublicFreelancerProfile(studentId);
      expect(profile).toBeDefined();
      expect(profile?.skills.some((s) => s.skill.name === 'Next.js')).toBe(true);
    });

    it('adds portfolio projects with technology tags and links', async () => {
      const portfolio = await addPortfolioItem(studentId, {
        title: 'Automated Campus Shuttle Booking',
        description: 'Real-time seat reservation system for late night campus rides.',
        technologies: 'Next.js, Tailwind CSS, TypeScript',
        projectUrl: 'https://shuttle.campuscraft.test',
      });

      expect(portfolio.id).toBeDefined();
      expect(portfolio.title).toBe('Automated Campus Shuttle Booking');
    });
  });

  describe('Module 2: Gig & Matching Service', () => {
    it('creates a gig with required skills and budgets', async () => {
      const gig = await createGig(clientId, {
        title: `Automated Event Ticketing Scanner ${runSuffix}`,
        description: 'React Native app to scan QR codes for campus concerts with offline caching.',
        category: 'App Development',
        budgetType: 'FIXED',
        minBudget: 3000,
        maxBudget: 4500,
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        estimatedDuration: '14 days',
        experienceRequirement: 'EXPERT',
        freelancersNeeded: 1,
        skillNames: ['React Native', 'TypeScript', 'Flutter'],
      });

      expect(gig).toBeDefined();
      expect(gig?.skills.length).toBe(3);
      createdGigIds.push(gig.id);
    });

    it('executes Talent Matching Engine with the exact 70/20/10 weighted formula', async () => {
      const recommendations = await matchTalentForGig(matchingGigId);
      expect(recommendations.length).toBeGreaterThan(0);

      const testMatch = recommendations.find((r) => r.studentId === studentId);
      expect(testMatch).toBeDefined();
      expect(testMatch?.finalScore).toBe(100);
      expect(testMatch?.matchedSkills).toContain('React');
      expect(testMatch?.matchedSkills).toContain('JavaScript');
      expect(testMatch?.matchedSkills).toContain('HTML');
      expect(testMatch?.matchedSkills).toContain('CSS');
      expect(testMatch?.missingSkills.length).toBe(0);
    });

    it('filters gigs by keyword, category, and budget', async () => {
      const webGigs = await listGigs({ category: 'Web Development', status: 'ALL' });
      expect(webGigs.length).toBeGreaterThan(0);
      expect(webGigs.every((g) => g.category === 'Web Development')).toBe(true);

      const searchedGigs = await listGigs({ search: runSuffix, status: 'ALL' });
      expect(searchedGigs.length).toBeGreaterThan(0);
    });
  });

  describe('Module 3: Work Agreement, Milestones, Delivery & Review Workflow', () => {
    let newGigId = '';
    let newProposalId = '';
    let newProjectId = '';

    beforeAll(async () => {
      const gig = await createGig(clientId, {
        title: `Design Campus Hackathon Badge Icons ${runSuffix}`,
        description: 'Need SVG badge icons for our annual campus hackathon winners.',
        category: 'Graphic Design',
        minBudget: 1200,
        maxBudget: 1800,
        deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
        skillNames: ['HTML', 'CSS'],
      });
      newGigId = gig.id;
      createdGigIds.push(newGigId);
    });

    it('submits a proposal, blocks client role from applying, and prevents duplicates', async () => {
      await expect(
        submitProposal(clientId, {
          gigId: newGigId,
          coverMessage: 'Clients must not be able to apply to gigs as freelancers.',
          proposedPrice: 1500,
          estimatedDays: 3,
        })
      ).rejects.toThrow('Only Student Freelancer accounts can apply');

      const proposal = await submitProposal(studentId, {
        gigId: newGigId,
        coverMessage: 'I have extensive experience creating SVG vector graphics and badges for student groups.',
        proposedPrice: 1500,
        estimatedDays: 3,
      });

      expect(proposal.id).toBeDefined();
      expect(proposal.status).toBe('PENDING');
      newProposalId = proposal.id;

      await expect(
        submitProposal(studentId, {
          gigId: newGigId,
          coverMessage: 'Second duplicate proposal attempt',
          proposedPrice: 1500,
          estimatedDays: 3,
        })
      ).rejects.toThrow('already submitted an active proposal');
    });

    it('accepts proposal, creates work agreement, payment record, and milestones', async () => {
      const project = await acceptProposal(newProposalId, clientId);
      expect(project.id).toBeDefined();
      expect(project.status).toBe('ACTIVE');
      expect(project.agreedBudget).toBe(1500);
      newProjectId = project.id;

      const agreement = await prisma.workAgreement.findUnique({ where: { projectId: newProjectId } });
      expect(agreement).toBeDefined();
      expect(agreement?.status).toBe('ACTIVE');

      const milestones = await prisma.milestone.findMany({ where: { projectId: newProjectId } });
      expect(milestones.length).toBe(3);
    });

    it('submits delivery and enforces client-only milestone/delivery approval', async () => {
      const milestone = await prisma.milestone.findFirst({ where: { projectId: newProjectId } });
      expect(milestone).toBeDefined();

      await expect(
        updateMilestoneStatus(milestone.id, studentId, 'APPROVED')
      ).rejects.toThrow('Only the project client can approve');

      const delivery = await submitDelivery(studentId, {
        projectId: newProjectId,
        milestoneId: milestone.id,
        description: 'Completed preliminary draft of the badge icons in high resolution SVG.',
        fileUrl: 'https://campuscraft.test/deliverables/badges-v1.zip',
        fileName: 'badges-v1.zip',
      });
      expect(delivery.status).toBe('SUBMITTED');

      const approvedDelivery = await reviewDelivery(delivery.id, clientId, 'APPROVED', 'Looks fantastic!');
      expect(approvedDelivery.status).toBe('APPROVED');
    });

    it('submits 5-star review and updates student profile stats', async () => {
      const initialProfile = await prisma.studentProfile.findUnique({ where: { userId: studentId } });
      const initialTotalReviews = initialProfile?.totalReviews || 0;

      const review = await submitReview(clientId, {
        projectId: newProjectId,
        rating: 5,
        comment: 'Outstanding quality and very fast turnaround time!',
      });

      expect(review.rating).toBe(5);

      const updatedProfile = await prisma.studentProfile.findUnique({ where: { userId: studentId } });
      expect(updatedProfile?.totalReviews).toBe(initialTotalReviews + 1);
      expect(updatedProfile?.averageRating).toBe(5);

      await expect(
        submitReview(clientId, {
          projectId: newProjectId,
          rating: 4,
          comment: 'Duplicate review should be blocked',
        })
      ).rejects.toThrow('already submitted a review');
    }, 15000);

    it('enforces escrow payment capture before client-only escrow release', async () => {
      const payment = await prisma.paymentRecord.findUnique({ where: { projectId: newProjectId } });
      expect(payment).toBeDefined();
      expect(payment?.status).toBe('PENDING');

      await expect(
        releasePayment({ userId: studentId, paymentId: payment.id })
      ).rejects.toThrow('Only the client');

      // Client cannot release unpaid escrow before Razorpay checkout
      await expect(
        releasePayment({ userId: clientId, paymentId: payment.id })
      ).rejects.toThrow('Escrow has not been paid via the payment gateway yet');

      const origKeyId = process.env.RAZORPAY_KEY_ID;
      const origKeySecret = process.env.RAZORPAY_KEY_SECRET;
      process.env.RAZORPAY_KEY_ID = 'rzp_test_campuscraft';
      process.env.RAZORPAY_KEY_SECRET = 'rzp_secret_campuscraft_test';
      const orderId = `order_escrow_${runSuffix}`;
      const payId = `pay_escrow_${runSuffix}`;
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input);
        if (url.endsWith('/orders')) {
          return new Response(JSON.stringify({ id: orderId, amount: 150000, currency: 'INR' }), { status: 200 });
        }
        if (url.includes(`/payments/${payId}`)) {
          return new Response(
            JSON.stringify({
              id: payId,
              order_id: orderId,
              amount: 150000,
              currency: 'INR',
              status: 'captured',
              method: 'upi',
              vpa: 'client@okicici',
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ error: { description: 'Unexpected call' } }), { status: 400 });
      });

      try {
        await createGatewayOrder({
          userId: clientId,
          projectId: newProjectId,
          amount: 1500,
          paymentPurpose: 'ESCROW_FUND',
        });

        const validSig = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(`${orderId}|${payId}`)
          .digest('hex');

        await verifyGatewayPayment({
          userId: clientId,
          orderId,
          paymentId: payId,
          signature: validSig,
        });

        const released = await releasePayment({ userId: clientId, paymentId: payment.id });
        expect(released.status).toBe('PAID');

        await expect(
          refundPayment({ userId: clientId, paymentId: payment.id })
        ).rejects.toThrow('Only pending escrow');
      } finally {
        fetchSpy.mockRestore();
        process.env.RAZORPAY_KEY_ID = origKeyId;
        process.env.RAZORPAY_KEY_SECRET = origKeySecret;
      }
    }, 15000);

    it('supports direct client freelancer reviews and updates profile stats', async () => {
      const directReview = await submitReview(clientId, {
        targetUserId: studentId,
        rating: 4,
        comment: 'Great collaboration on our campus design sprint!',
      });
      expect(directReview.projectId).toBeNull();
      expect(directReview.rating).toBe(4);

      const updatedProfile = await prisma.studentProfile.findUnique({ where: { userId: studentId } });
      expect(updatedProfile?.totalReviews).toBe(2);
      expect(updatedProfile?.averageRating).toBe(4.5);
    });
  });

  describe('Module 4: LPU Placement Eligibility Criteria & Persistence', () => {
    it('evaluates university rules, saves assessment to DB, and blocks ineligible attendance/backlogs', async () => {
      const correctAnswers = {};
      for (const q of LPU_QUIZ_QUESTIONS) {
        correctAnswers[q.id] = q.correctIndex;
      }

      const eligibleRes = await evaluateAndSaveEligibility(studentId, {
        registrationNumber: '12400001',
        program: 'B.Tech CSE',
        semester: '6th Semester',
        cgpa: 8.2,
        tenthPercent: 86,
        twelfthPercent: 84,
        attendancePercent: 88,
        activeBacklogs: 0,
        hasDutyLeaveRelaxation: false,
        hasDisciplinaryHold: false,
        answers: correctAnswers,
      });

      expect(eligibleRes.assessment.overallEligible).toBe(true);
      expect(eligibleRes.assessment.eligibleTier).toContain('Super-Dream');
      expect(eligibleRes.assessment.quizScore).toBe(LPU_QUIZ_QUESTIONS.length);

      const blockedRes = await evaluateAndSaveEligibility(studentId, {
        registrationNumber: '12400001',
        program: 'B.Tech CSE',
        semester: '6th Semester',
        cgpa: 7.9,
        tenthPercent: 80,
        twelfthPercent: 78,
        attendancePercent: 62,
        activeBacklogs: 2,
        hasDutyLeaveRelaxation: false,
        hasDisciplinaryHold: false,
        answers: correctAnswers,
      });

      expect(blockedRes.assessment.overallEligible).toBe(false);
      expect(blockedRes.assessment.eligibleTier).toContain('Not Yet Eligible');

      const history = await getUserEligibilityData(studentId);
      expect(history.assessments.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Module 5: Razorpay Gateway Order, Capture & Signature Verification', () => {
    it('blocks unconfigured gateways, rejects forged signatures, and confirms only captured Razorpay payments', async () => {
      const origKeyId = process.env.RAZORPAY_KEY_ID;
      const origKeySecret = process.env.RAZORPAY_KEY_SECRET;
      delete process.env.RAZORPAY_KEY_ID;
      delete process.env.RAZORPAY_KEY_SECRET;

      await expect(
        createGatewayOrder({
          userId: clientId,
          payeeId: studentId,
          amount: 1250,
          paymentPurpose: 'DIRECT_PAYMENT',
        })
      ).rejects.toThrow('Payment gateway is not configured');

      process.env.RAZORPAY_KEY_ID = 'rzp_test_campuscraft';
      process.env.RAZORPAY_KEY_SECRET = 'rzp_secret_campuscraft_test';

      const orderId = `order_direct_${runSuffix}`;
      const payId = `pay_direct_${runSuffix}`;
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input);
        if (url.endsWith('/orders')) {
          return new Response(JSON.stringify({ id: orderId, amount: 125000, currency: 'INR' }), { status: 200 });
        }
        if (url.includes(`/payments/${payId}`)) {
          return new Response(
            JSON.stringify({
              id: payId,
              order_id: orderId,
              amount: 125000,
              currency: 'INR',
              status: 'captured',
              method: 'upi',
              vpa: 'test@okicici',
            }),
            { status: 200 }
          );
        }
        return new Response(JSON.stringify({ error: { description: 'Unexpected call' } }), { status: 400 });
      });

      try {
        const orderResult = await createGatewayOrder({
          userId: clientId,
          payeeId: studentId,
          amount: 1250,
          paymentPurpose: 'DIRECT_PAYMENT',
          description: 'Automated Razorpay gateway verification test',
        });

        expect(orderResult.transaction.orderId).toBe(orderId);
        expect(orderResult.transaction.status).toBe('CREATED');
        expect(orderResult.razorpayKeyId).toBe('rzp_test_campuscraft');

        await expect(
          verifyGatewayPayment({
            userId: clientId,
            orderId,
            paymentId: payId,
            signature: 'tampered_invalid_signature_0000',
          })
        ).rejects.toThrow('Invalid Razorpay payment signature');

        const validSignature = createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
          .update(`${orderId}|${payId}`)
          .digest('hex');

        const verified = await verifyGatewayPayment({
          userId: clientId,
          orderId,
          paymentId: payId,
          signature: validSignature,
        });

        expect(verified.transaction.status).toBe('RELEASED');
        expect(verified.transaction.method).toBe('UPI');
        expect(verified.transaction.paymentInstrument).toBe('test@okicici');
        expect(verified.transaction.receiptNo).toMatch(/^CC-REC-/);

        const ledger = await getUserPaymentsLedger(studentId);
        expect(ledger.transactions.some((tx) => tx.orderId === orderId)).toBe(true);
      } finally {
        fetchSpy.mockRestore();
        process.env.RAZORPAY_KEY_ID = origKeyId;
        process.env.RAZORPAY_KEY_SECRET = origKeySecret;
      }
    });
  });
});
