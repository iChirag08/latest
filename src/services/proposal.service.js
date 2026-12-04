import prisma from '@/lib/prisma';
import { createNotification } from './notification.service';

export async function submitProposal(studentId, data) {
  const applicant = await prisma.user.findUnique({
    where: { id: studentId },
    select: { id: true, role: true, status: true },
  });
  if (!applicant || applicant.status !== 'ACTIVE') {
    throw new Error('Your account is unavailable.');
  }
  if (applicant.role !== 'STUDENT') {
    throw new Error('Only Student Freelancer accounts can apply to campus gigs.');
  }

  // Check for duplicate active proposal
  const existing = await prisma.proposal.findFirst({
    where: {
      gigId: data.gigId,
      studentId,
      status: { in: ['PENDING', 'ACCEPTED'] },
    },
  });

  if (existing) {
    throw new Error('You have already submitted an active proposal for this gig.');
  }

  const gig = await prisma.gig.findUnique({
    where: { id: data.gigId },
    include: { client: true },
  });

  if (!gig) {
    throw new Error('Target gig does not exist.');
  }

  if (gig.clientId === studentId) {
    throw new Error('You cannot apply to a gig you posted yourself.');
  }

  if (gig.status !== 'OPEN') {
    throw new Error('This gig is no longer accepting new proposals.');
  }

  const proposal = await prisma.proposal.create({
    data: {
      gigId: data.gigId,
      studentId,
      coverMessage: data.coverMessage,
      proposedPrice: parseFloat(data.proposedPrice),
      estimatedDays: parseInt(data.estimatedDays, 10),
      relevantExperience: data.relevantExperience || null,
      portfolioReference: data.portfolioReference || null,
      attachmentUrl: data.attachmentUrl || null,
      status: 'PENDING',
    },
    include: {
      student: {
        select: { id: true, name: true, email: true, avatarUrl: true },
      },
      gig: true,
    },
  });

  // Notify client of new proposal
  await createNotification(
    gig.clientId,
    'New Proposal Received',
    `${proposal.student.name} submitted a proposal for "${gig.title}".`,
    `/gigs/${gig.id}`
  );

  return proposal;
}

export async function acceptProposal(proposalId, clientId) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: {
      gig: true,
      student: true,
    },
  });

  if (!proposal) {
    throw new Error('Proposal not found.');
  }

  if (proposal.gig.clientId !== clientId) {
    throw new Error('Unauthorized: Only the gig creator can accept proposals.');
  }

  if (proposal.status === 'ACCEPTED') {
    throw new Error('This proposal has already been accepted.');
  }

  // Prevent duplicate project creation
  const existingProject = await prisma.project.findUnique({
    where: { proposalId },
  });
  if (existingProject) {
    return existingProject;
  }

  // Transaction: Accept proposal, mark gig ASSIGNED, create Project, WorkAgreement, PaymentRecord, Milestones
  return await prisma.$transaction(async (tx) => {
    // 1. Update proposal status
    await tx.proposal.update({
      where: { id: proposalId },
      data: { status: 'ACCEPTED' },
    });

    // 2. Reject other pending proposals for this gig
    await tx.proposal.updateMany({
      where: {
        gigId: proposal.gigId,
        id: { not: proposalId },
        status: 'PENDING',
      },
      data: { status: 'REJECTED' },
    });

    // 3. Update gig status
    await tx.gig.update({
      where: { id: proposal.gigId },
      data: { status: 'ASSIGNED' },
    });

    // 4. Calculate deadline
    const deadlineDate = new Date(Date.now() + proposal.estimatedDays * 24 * 60 * 60 * 1000);

    // 5. Create Project
    const project = await tx.project.create({
      data: {
        gigId: proposal.gigId,
        proposalId: proposal.id,
        clientId: proposal.gig.clientId,
        studentId: proposal.studentId,
        title: proposal.gig.title,
        description: proposal.gig.description,
        agreedBudget: proposal.proposedPrice,
        deadline: deadlineDate,
        status: 'ACTIVE',
      },
    });

    // 6. Create Work Agreement
    await tx.workAgreement.create({
      data: {
        projectId: project.id,
        scopeOfWork: `Deliverable as outlined in proposal: ${proposal.coverMessage}`,
        agreedBudget: proposal.proposedPrice,
        expectedDeadline: deadlineDate,
        status: 'ACTIVE',
      },
    });

    // 7. Create Payment Record (prototype tracking)
    await tx.paymentRecord.create({
      data: {
        projectId: project.id,
        amount: proposal.proposedPrice,
        status: 'PENDING',
        notes: 'Agreed milestone budget escrow tracking.',
      },
    });

    // 8. Generate default milestones (e.g. 3 phases: UI/Planning, Core Development, Final QA & Delivery)
    const m1Amount = Math.round(proposal.proposedPrice * 0.3);
    const m2Amount = Math.round(proposal.proposedPrice * 0.4);
    const m3Amount = proposal.proposedPrice - m1Amount - m2Amount;

    await tx.milestone.create({
      data: {
        projectId: project.id,
        title: 'Milestone 1: Planning, Architecture & Initial Prototype',
        description: 'Initial design, architecture walkthrough, and preliminary deliverables.',
        dueDate: new Date(Date.now() + Math.max(1, Math.floor(proposal.estimatedDays * 0.3)) * 24 * 60 * 60 * 1000),
        amount: m1Amount,
        orderIndex: 1,
        status: 'IN_PROGRESS',
      },
    });

    await tx.milestone.create({
      data: {
        projectId: project.id,
        title: 'Milestone 2: Core Development & Implementation',
        description: 'Complete build of required functional components and integration.',
        dueDate: new Date(Date.now() + Math.max(2, Math.floor(proposal.estimatedDays * 0.7)) * 24 * 60 * 60 * 1000),
        amount: m2Amount,
        orderIndex: 2,
        status: 'PENDING',
      },
    });

    await tx.milestone.create({
      data: {
        projectId: project.id,
        title: 'Milestone 3: Final Delivery, Revisions & Handover',
        description: 'Polished final code/assets, documentation, and handover.',
        dueDate: deadlineDate,
        amount: m3Amount,
        orderIndex: 3,
        status: 'PENDING',
      },
    });

    // 9. Notify student
    await tx.notification.create({
      data: {
        userId: proposal.studentId,
        title: 'Proposal Accepted! Project Started',
        description: `Congratulations! Your proposal for "${proposal.gig.title}" was accepted. A work agreement has been initiated.`,
        link: `/projects/${project.id}`,
      },
    });

    return project;
  });
}

export async function rejectProposal(proposalId, clientId) {
  const proposal = await prisma.proposal.findUnique({
    where: { id: proposalId },
    include: { gig: true },
  });

  if (!proposal || proposal.gig.clientId !== clientId) {
    throw new Error('Unauthorized');
  }

  const updated = await prisma.proposal.update({
    where: { id: proposalId },
    data: { status: 'REJECTED' },
  });

  await createNotification(
    proposal.studentId,
    'Proposal Status Update',
    `Your proposal for "${proposal.gig.title}" was not selected. Keep applying to open campus gigs!`,
    `/student`
  );

  return updated;
}
