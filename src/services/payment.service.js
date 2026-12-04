import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import prisma from '@/lib/prisma';
import { createNotification } from './notification.service';

export function getGatewayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
  const configured = Boolean(keyId && keySecret);
  const mode = !configured
    ? 'UNCONFIGURED'
    : keyId.startsWith('rzp_live_')
    ? 'RAZORPAY_LIVE'
    : 'RAZORPAY_TEST';

  return {
    configured,
    mode,
    provider: 'RAZORPAY',
    razorpayKeyId: configured ? keyId : null,
    razorpayKeySecret: configured ? keySecret : null,
    webhookSecret: webhookSecret || null,
  };
}

function makeReceiptNo() {
  return `CC-REC-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;
}

function safeHexEqual(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

async function razorpayRequest(
  path,
  config,
  options
) {
  const basicAuth = Buffer.from(`${config.razorpayKeyId}:${config.razorpayKeySecret}`).toString('base64');
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: options?.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Basic ${basicAuth}`,
    },
    ...(options?.body ? { body: JSON.stringify(options.body) } : {}),
    signal: AbortSignal.timeout(12000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.description || `Razorpay gateway error (${res.status}).`);
  }
  return data;
}

function normalizeRazorpayMethod(rzpPayment) {
  const rawMethod = String(rzpPayment?.method || '').toLowerCase();
  if (rawMethod === 'upi') {
    return { method: 'UPI', instrument: rzpPayment?.vpa || rzpPayment?.upi?.vpa || 'UPI' };
  }
  if (rawMethod === 'card') {
    const last4 = rzpPayment?.card?.last4;
    const network = rzpPayment?.card?.network;
    return {
      method: 'CARD',
      instrument: last4 ? `${network ? `${network} ` : 'Card '}•••• ${last4}` : 'Card',
    };
  }
  if (rawMethod === 'netbanking') {
    return { method: 'NETBANKING', instrument: rzpPayment?.bank || 'NetBanking' };
  }
  if (rawMethod === 'wallet') {
    return { method: 'WALLET', instrument: rzpPayment?.wallet || 'Wallet' };
  }
  return {
    method: rawMethod ? rawMethod.toUpperCase() : 'RAZORPAY',
    instrument: rzpPayment?.bank || rzpPayment?.vpa || null,
  };
}

function assertRazorpayConfigured() {
  const config = getGatewayConfig();
  if (!config.configured || !config.razorpayKeyId || !config.razorpayKeySecret) {
    throw new Error(
      'Payment gateway is not configured. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env to process real payments.'
    );
  }
  return {
    ...config,
    razorpayKeyId: config.razorpayKeyId,
    razorpayKeySecret: config.razorpayKeySecret,
  };
}

/**
 * Legacy helper guarded so manual callers cannot create paid/funded escrow records without a gateway capture.
 * Returns existing PaymentRecord only; actual funding must run through createGatewayOrder + verifyGatewayPayment.
 */
export async function createEscrow({
  userId,
  projectId,
  amount,
  notes,
}) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, clientId: true, studentId: true, title: true, agreedBudget: true },
  });
  if (!project) throw new Error('Project not found');
  if (project.clientId !== userId) throw new Error('Only the client can fund escrow for this project');

  const capturedTx = await prisma.paymentTransaction.findFirst({
    where: { projectId, type: 'ESCROW_FUND', status: 'CAPTURED' },
  });
  if (!capturedTx) {
    throw new Error('Escrow cannot be marked funded without a verified Razorpay payment.');
  }

  return await prisma.paymentRecord.upsert({
    where: { projectId },
    update: {
      amount: amount ?? capturedTx.amount,
      status: 'PENDING',
      notes: notes || `Escrow funded via Razorpay (${capturedTx.paymentId}) — Receipt ${capturedTx.receiptNo}.`,
    },
    create: {
      projectId,
      amount: amount ?? capturedTx.amount,
      status: 'PENDING',
      notes: notes || `Escrow funded via Razorpay (${capturedTx.paymentId}) — Receipt ${capturedTx.receiptNo}.`,
    },
  });
}

/**
 * Release captured escrow funds to the freelancer (mark PaymentRecord as PAID).
 * Strictly requires an actually captured ESCROW_FUND gateway transaction first.
 */
export async function releasePayment({
  userId,
  paymentId,
  projectId,
  notes,
}) {
  const payment = paymentId
    ? await prisma.paymentRecord.findUnique({ where: { id: paymentId }, include: { project: true } })
    : projectId
    ? await prisma.paymentRecord.findUnique({ where: { projectId }, include: { project: true } })
    : null;

  if (!payment) throw new Error('Payment record not found');
  if (payment.project.clientId !== userId) {
    throw new Error('Only the client can release escrow payment');
  }
  if (payment.status !== 'PENDING') {
    throw new Error(`Payment cannot be released from status ${payment.status}`);
  }

  const fundedTx = await prisma.paymentTransaction.findFirst({
    where: {
      projectId: payment.projectId,
      type: 'ESCROW_FUND',
      status: 'CAPTURED',
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!fundedTx) {
    throw new Error('Escrow has not been paid via the payment gateway yet. Fund escrow with Razorpay first.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const rec = await tx.paymentRecord.update({
      where: { id: payment.id },
      data: {
        status: 'PAID',
        notes: notes?.trim() || `Escrow released to freelancer (from receipt ${fundedTx.receiptNo}).`,
      },
    });

    await tx.paymentTransaction.create({
      data: {
        orderId: `rel_${randomUUID().slice(0, 12)}`,
        paymentId: fundedTx.paymentId,
        receiptNo: makeReceiptNo(),
        provider: fundedTx.provider,
        method: fundedTx.method,
        paymentInstrument: fundedTx.paymentInstrument,
        type: 'RELEASE',
        amount: fundedTx.amount,
        currency: 'INR',
        status: 'RELEASED',
        description: `Escrow released for "${payment.project.title}"`,
        projectId: payment.projectId,
        paymentRecordId: payment.id,
        payerId: payment.project.clientId,
        payeeId: payment.project.studentId,
      },
    });

    return rec;
  });

  await createNotification(
    payment.project.studentId,
    'Payment Released',
    `Escrow payment of ₹${fundedTx.amount} for "${payment.project.title}" has been released.`,
    `/projects/${payment.projectId}`
  );

  return updated;
}

/**
 * Issue a real Razorpay refund for a captured escrow payment back to the client.
 */
export async function refundPayment({
  userId,
  paymentId,
  projectId,
  notes,
}) {
  const payment = paymentId
    ? await prisma.paymentRecord.findUnique({ where: { id: paymentId }, include: { project: true } })
    : projectId
    ? await prisma.paymentRecord.findUnique({ where: { projectId }, include: { project: true } })
    : null;

  if (!payment) throw new Error('Payment record not found');
  if (payment.project.clientId !== userId) {
    throw new Error('Only the client can refund this escrow payment');
  }
  if (payment.status !== 'PENDING') {
    throw new Error(`Only pending escrow payments can be refunded (current: ${payment.status})`);
  }

  const capturedTx = await prisma.paymentTransaction.findFirst({
    where: {
      projectId: payment.projectId,
      type: 'ESCROW_FUND',
      status: 'CAPTURED',
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!capturedTx || !capturedTx.paymentId) {
    throw new Error('No captured Razorpay payment exists for this project to refund.');
  }

  const config = assertRazorpayConfigured();
  const refundRes = await razorpayRequest(
    `/payments/${encodeURIComponent(capturedTx.paymentId)}/refund`,
    config,
    {
      method: 'POST',
      body: {
        amount: Math.round(capturedTx.amount * 100),
        notes: {
          projectId: payment.projectId,
          reason: notes?.trim() || 'CampusCraft escrow refund requested by client',
        },
      },
    }
  );

  const updated = await prisma.$transaction(async (tx) => {
    const rec = await tx.paymentRecord.update({
      where: { id: payment.id },
      data: {
        status: 'REFUNDED',
        notes: notes?.trim() || `Escrow refunded via Razorpay (${refundRes.id}).`,
      },
    });

    await tx.paymentTransaction.create({
      data: {
        orderId: `ref_${refundRes.id}`,
        paymentId: capturedTx.paymentId,
        receiptNo: makeReceiptNo(),
        provider: 'RAZORPAY',
        method: capturedTx.method,
        paymentInstrument: capturedTx.paymentInstrument,
        type: 'REFUND',
        amount: capturedTx.amount,
        currency: 'INR',
        status: 'REFUNDED',
        description: `Escrow refunded for "${payment.project.title}"`,
        projectId: payment.projectId,
        paymentRecordId: payment.id,
        payerId: payment.project.clientId,
        payeeId: payment.project.studentId,
      },
    });

    return rec;
  });

  await createNotification(
    payment.project.studentId,
    'Escrow Refunded',
    `Escrow payment for "${payment.project.title}" was refunded via Razorpay.`,
    `/projects/${payment.projectId}`
  );

  return updated;
}

export async function getProjectPayment(projectId, userId) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      paymentRecord: true,
      transactions: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });
  if (!project) throw new Error('Project not found');
  if (project.clientId !== userId && project.studentId !== userId) {
    throw new Error('Unauthorized');
  }
  return project.paymentRecord;
}

/**
 * Create a genuine Razorpay Order server-side.
 * Refuses to issue mock/sandbox tokens if Razorpay API credentials are absent.
 */
export async function createGatewayOrder({
  userId,
  projectId,
  payeeId,
  amount,
  paymentPurpose,
  description,
}) {
  const config = assertRazorpayConfigured();

  let resolvedPayeeId = payeeId || '';
  let resolvedPaymentRecordId = null;
  let resolvedDescription = description?.trim() || '';

  if (projectId) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { paymentRecord: true },
    });
    if (!project) throw new Error('Project not found.');
    if (project.clientId !== userId) {
      throw new Error('Only the project client can initiate gateway payment.');
    }
    if (project.paymentRecord?.status === 'PAID') {
      throw new Error('Escrow payment has already been released for this project.');
    }
    if (paymentPurpose === 'ESCROW_FUND') {
      const existingCaptured = await prisma.paymentTransaction.findFirst({
        where: { projectId, type: 'ESCROW_FUND', status: 'CAPTURED' },
      });
      if (existingCaptured) {
        throw new Error('Escrow has already been funded for this project.');
      }
    }
    resolvedPayeeId = project.studentId;
    resolvedPaymentRecordId = project.paymentRecord?.id || null;
    if (!resolvedDescription) {
      resolvedDescription = `Escrow checkout for "${project.title}"`;
    }
  } else if (resolvedPayeeId) {
    if (resolvedPayeeId === userId) {
      throw new Error('You cannot pay your own account.');
    }
    const payee = await prisma.user.findUnique({
      where: { id: resolvedPayeeId },
      select: { id: true, name: true },
    });
    if (!payee) throw new Error('Recipient freelancer was not found.');
    if (!resolvedDescription) {
      resolvedDescription = `CampusCraft payment to ${payee.name}`;
    }
  } else {
    throw new Error('Select a project or freelancer to pay.');
  }

  const receiptNo = makeReceiptNo();
  const amountPaise = Math.round(amount * 100);
  if (amountPaise < 100) {
    throw new Error('Minimum payable amount via Razorpay is ₹1.00 (100 paise).');
  }

  const rzpOrder = await razorpayRequest('/orders', config, {
    method: 'POST',
    body: {
      amount: amountPaise,
      currency: 'INR',
      receipt: receiptNo,
      notes: {
        projectId: projectId || '',
        payerId: userId,
        payeeId: resolvedPayeeId,
        purpose: paymentPurpose,
      },
    },
  });

  if (!rzpOrder?.id) {
    throw new Error('Razorpay did not return a valid order ID.');
  }

  const transaction = await prisma.paymentTransaction.create({
    data: {
      orderId: rzpOrder.id,
      receiptNo,
      provider: 'RAZORPAY',
      type: projectId ? paymentPurpose : 'DIRECT_PAYMENT',
      amount: Number(amount.toFixed(2)),
      currency: 'INR',
      status: 'CREATED',
      description: resolvedDescription,
      projectId: projectId || null,
      paymentRecordId: resolvedPaymentRecordId,
      payerId: userId,
      payeeId: resolvedPayeeId,
    },
    include: {
      payer: { select: { id: true, name: true, email: true } },
      payee: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, title: true } },
    },
  });

  return {
    transaction,
    mode: config.mode,
    razorpayKeyId: config.razorpayKeyId,
  };
}

/**
 * Settle an already-verified captured Razorpay payment into the ledger & project escrow.
 */
async function settleCapturedTransaction(
  existingTx,
  {
    paymentId,
    signature,
    method,
    paymentInstrument,
  }
) {
  const nextStatus = existingTx.type === 'DIRECT_PAYMENT' ? 'RELEASED' : 'CAPTURED';

  return await prisma.$transaction(async (tx) => {
    let linkedPaymentRecordId = existingTx.paymentRecordId;

    if (existingTx.projectId) {
      const recordStatus = existingTx.type === 'DIRECT_PAYMENT' ? 'PAID' : 'PENDING';
      const noteText =
        existingTx.type === 'DIRECT_PAYMENT'
          ? `Direct Razorpay payment (${method}) verified — Receipt ${existingTx.receiptNo}`
          : `Escrow funded via Razorpay (${method}) — Receipt ${existingTx.receiptNo}`;

      const record = await tx.paymentRecord.upsert({
        where: { projectId: existingTx.projectId },
        update: {
          amount: existingTx.amount,
          status: recordStatus,
          notes: noteText,
        },
        create: {
          projectId: existingTx.projectId,
          amount: existingTx.amount,
          status: recordStatus,
          notes: noteText,
        },
      });
      linkedPaymentRecordId = record.id;
    }

    const updatedTx = await tx.paymentTransaction.update({
      where: { id: existingTx.id },
      data: {
        paymentId,
        signature,
        method,
        paymentInstrument,
        status: nextStatus,
        paymentRecordId: linkedPaymentRecordId,
      },
      include: {
        payer: { select: { id: true, name: true, email: true } },
        payee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, title: true } },
      },
    });

    await tx.notification.create({
      data: {
        userId: existingTx.payeeId,
        title:
          nextStatus === 'RELEASED'
            ? `Payment Received: ₹${existingTx.amount}`
            : `Escrow Funded: ₹${existingTx.amount}`,
        description: `${existingTx.payer.name} completed Razorpay payment (${method}) — Receipt ${existingTx.receiptNo}.`,
        link: existingTx.projectId ? `/projects/${existingTx.projectId}` : '/payments',
      },
    });

    return updatedTx;
  });
}

/**
 * Verify a completed Razorpay payment:
 * 1. Validate HMAC-SHA256(orderId|paymentId, keySecret) with timingSafeEqual
 * 2. Fetch live payment record from Razorpay REST API
 * 3. Verify matching order_id, INR currency, and exact paise amount
 * 4. Capture if authorized; require status === 'captured' before confirming in DB
 */
export async function verifyGatewayPayment({
  userId,
  orderId,
  paymentId,
  signature,
}) {
  const existingTx = await prisma.paymentTransaction.findUnique({
    where: { orderId },
    include: {
      payer: { select: { id: true, name: true, email: true } },
      payee: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, title: true, agreedBudget: true } },
    },
  });

  if (!existingTx) throw new Error('Payment order not found.');
  if (existingTx.payerId !== userId) throw new Error('Unauthorized to verify this payment order.');

  if (existingTx.status === 'CAPTURED' || existingTx.status === 'RELEASED') {
    return { transaction: existingTx, alreadyVerified: true };
  }

  const config = assertRazorpayConfigured();
  const cleanPaymentId = paymentId.trim();
  if (!cleanPaymentId) {
    throw new Error('Missing Razorpay payment ID.');
  }

  // Step 1: HMAC signature verification
  const expectedSig = createHmac('sha256', config.razorpayKeySecret)
    .update(`${orderId}|${cleanPaymentId}`)
    .digest('hex');

  if (!safeHexEqual(expectedSig, signature.trim())) {
    await prisma.paymentTransaction.update({
      where: { id: existingTx.id },
      data: { status: 'FAILED' },
    });
    throw new Error('Invalid Razorpay payment signature.');
  }

  // Step 2: Live server-to-server verification against Razorpay REST API
  let rzpPayment = await razorpayRequest(`/payments/${encodeURIComponent(cleanPaymentId)}`, config);

  const expectedPaise = Math.round(existingTx.amount * 100);
  if (rzpPayment?.order_id !== orderId) {
    await prisma.paymentTransaction.update({
      where: { id: existingTx.id },
      data: { status: 'FAILED' },
    });
    throw new Error('Payment order mismatch reported by Razorpay.');
  }
  if (String(rzpPayment?.currency || '').toUpperCase() !== 'INR' || Number(rzpPayment?.amount) !== expectedPaise) {
    await prisma.paymentTransaction.update({
      where: { id: existingTx.id },
      data: { status: 'FAILED' },
    });
    throw new Error('Payment amount or currency mismatch reported by Razorpay.');
  }

  if (rzpPayment.status === 'authorized') {
    rzpPayment = await razorpayRequest(
      `/payments/${encodeURIComponent(cleanPaymentId)}/capture`,
      config,
      {
        method: 'POST',
        body: { amount: expectedPaise, currency: 'INR' },
      }
    );
  }

  if (rzpPayment?.status !== 'captured') {
    await prisma.paymentTransaction.update({
      where: { id: existingTx.id },
      data: { status: 'FAILED', paymentId: cleanPaymentId },
    });
    throw new Error(`Payment not captured by Razorpay (status: ${rzpPayment?.status || 'unknown'}).`);
  }

  const { method, instrument } = normalizeRazorpayMethod(rzpPayment);

  const updated = await settleCapturedTransaction(existingTx, {
    paymentId: cleanPaymentId,
    signature: signature.trim(),
    method,
    paymentInstrument: instrument,
  });

  return { transaction: updated, alreadyVerified: false };
}

export async function failGatewayPayment({
  userId,
  orderId,
  paymentId,
  reason,
}) {
  const existingTx = await prisma.paymentTransaction.findUnique({ where: { orderId } });
  if (!existingTx) throw new Error('Payment order not found.');
  if (existingTx.payerId !== userId) throw new Error('Unauthorized.');

  if (existingTx.status === 'CAPTURED' || existingTx.status === 'RELEASED') {
    return existingTx;
  }

  return await prisma.paymentTransaction.update({
    where: { id: existingTx.id },
    data: {
      status: 'FAILED',
      ...(paymentId ? { paymentId } : {}),
      ...(reason ? { description: `${existingTx.description || 'Checkout'} — Failed: ${reason}`.slice(0, 240) } : {}),
    },
  });
}

/**
 * Verify and process incoming Razorpay Webhook notifications (payment.captured / payment.failed / refund.processed).
 */
export async function processRazorpayWebhook(rawBody, headerSignature) {
  const config = getGatewayConfig();
  if (!config.webhookSecret) {
    throw new Error('RAZORPAY_WEBHOOK_SECRET is not configured.');
  }
  const expectedSig = createHmac('sha256', config.webhookSecret).update(rawBody).digest('hex');
  if (!safeHexEqual(expectedSig, headerSignature.trim())) {
    throw new Error('Unauthorized webhook signature.');
  }

  const payload = JSON.parse(rawBody);
  const event = String(payload?.event || '');
  const paymentEntity = payload?.payload?.payment?.entity;

  if (event === 'payment.captured' && paymentEntity?.order_id && paymentEntity?.id) {
    const existingTx = await prisma.paymentTransaction.findUnique({
      where: { orderId: paymentEntity.order_id },
      include: {
        payer: { select: { name: true } },
      },
    });
    if (!existingTx) return { handled: false, reason: 'Order not tracked in CampusCraft' };
    if (existingTx.status === 'CAPTURED' || existingTx.status === 'RELEASED') {
      return { handled: true, duplicate: true };
    }
    const expectedPaise = Math.round(existingTx.amount * 100);
    if (Number(paymentEntity.amount) !== expectedPaise || String(paymentEntity.currency).toUpperCase() !== 'INR') {
      return { handled: false, reason: 'Amount/currency mismatch' };
    }

    const { method, instrument } = normalizeRazorpayMethod(paymentEntity);
    await settleCapturedTransaction(existingTx, {
      paymentId: paymentEntity.id,
      signature: headerSignature,
      method,
      paymentInstrument: instrument,
    });
    return { handled: true, event };
  }

  if (event === 'payment.failed' && paymentEntity?.order_id) {
    await prisma.paymentTransaction.updateMany({
      where: { orderId: paymentEntity.order_id, status: 'CREATED' },
      data: { status: 'FAILED', ...(paymentEntity.id ? { paymentId: paymentEntity.id } : {}) },
    });
    return { handled: true, event };
  }

  return { handled: false, event };
}

export async function getUserPaymentsLedger(userId) {
  const [transactions, projects] = await Promise.all([
    prisma.paymentTransaction.findMany({
      where: {
        OR: [{ payerId: userId }, { payeeId: userId }],
      },
      include: {
        payer: { select: { id: true, name: true, email: true } },
        payee: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, title: true, status: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.project.findMany({
      where: {
        OR: [{ clientId: userId }, { studentId: userId }],
      },
      include: {
        client: { select: { id: true, name: true } },
        student: { select: { id: true, name: true } },
        paymentRecord: true,
        transactions: {
          where: { status: { in: ['CAPTURED', 'RELEASED', 'REFUNDED'] } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  // Escrow held counts ONLY projects where real gateway funds are currently CAPTURED and not yet PAID/REFUNDED
  let escrowHeld = 0;
  for (const proj of projects) {
    const hasCapturedEscrow = proj.transactions?.some(
      (tx) => tx.type === 'ESCROW_FUND' && tx.status === 'CAPTURED'
    );
    if (hasCapturedEscrow && proj.paymentRecord?.status === 'PENDING') {
      escrowHeld += proj.paymentRecord.amount;
    }
  }

  let totalSpent = 0;
  let totalEarned = 0;
  for (const tx of transactions) {
    if (tx.status === 'CAPTURED' || tx.status === 'RELEASED') {
      if (tx.payerId === userId && tx.type !== 'RELEASE') totalSpent += tx.amount;
      if (tx.payeeId === userId && (tx.status === 'RELEASED' || tx.type === 'DIRECT_PAYMENT')) {
        totalEarned += tx.amount;
      }
    }
  }

  const config = getGatewayConfig();

  return {
    transactions,
    projects,
    gatewayConfigured: config.configured,
    gatewayMode: config.mode,
    razorpayKeyId: config.razorpayKeyId,
    summary: {
      escrowHeld,
      totalSpent,
      totalEarned,
      totalTransactions: transactions.length,
    },
  };
}
