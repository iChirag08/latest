'use client';

import React, { useEffect, useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Building2,
  ShieldCheck,
  CheckCircle2,
  X,
  Lock,
  Printer,
  AlertCircle,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function PaymentGatewayModal({
  open,
  onClose,
  userId,
  userName,
  userEmail,
  projectId,
  payeeId,
  payeeName,
  amount,
  purpose,
  description,
  onSuccess,
}) {
  const [gatewayMode, setGatewayMode] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setReceipt(null);
    setProcessing(false);

    fetch('/api/payments/gateway/order', { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (json?.data?.mode) {
          setGatewayMode(json.data.mode);
        }
      })
      .catch(() => {
        // Defer config validation to order creation if preflight check fails
      });
  }, [open]);

  if (!open) return null;

  const handleRazorpayCheckout = async (e) => {
    e.preventDefault();
    setError(null);

    if (!Number.isFinite(amount) || amount < 1) {
      setError('Minimum payment amount is ₹1.00.');
      return;
    }

    setProcessing(true);
    try {
      const orderRes = await fetch('/api/payments/gateway/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
        },
        body: JSON.stringify({
          projectId: projectId || undefined,
          payeeId: projectId ? undefined : payeeId,
          amount,
          paymentPurpose: purpose,
          description,
        }),
      });
      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.success) {
        throw new Error(orderJson.error || 'Could not create Razorpay payment order.');
      }

      const { transaction, razorpayKeyId } = orderJson.data;
      if (!razorpayKeyId || !transaction?.orderId) {
        throw new Error('Payment gateway credentials are incomplete.');
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout SDK. Check your internet connection.');
      }

      const rzp = new window.Razorpay({
        key: razorpayKeyId,
        amount: Math.round(transaction.amount * 100),
        currency: transaction.currency || 'INR',
        name: 'CampusCraft LPU',
        description: transaction.description || 'CampusCraft Escrow Payment',
        order_id: transaction.orderId,
        prefill: {
          name: userName || '',
          email: userEmail || '',
        },
        notes: {
          receiptNo: transaction.receiptNo,
          purpose,
        },
        theme: { color: '#F68121' },
        handler: async (rzpResponse) => {
          try {
            const verifyRes = await fetch('/api/payments/gateway/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-user-id': userId,
              },
              body: JSON.stringify({
                orderId: rzpResponse.razorpay_order_id,
                paymentId: rzpResponse.razorpay_payment_id,
                signature: rzpResponse.razorpay_signature,
              }),
            });
            const verifyJson = await verifyRes.json();
            if (!verifyRes.ok || !verifyJson.success) {
              throw new Error(verifyJson.error || 'Razorpay payment capture verification failed.');
            }
            setReceipt(verifyJson.data.transaction);
            onSuccess?.(verifyJson.data.transaction);
          } catch (err) {
            setError(err.message || 'Server payment verification failed.');
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            setError('Checkout closed before payment completed. No funds were charged.');
          },
        },
      });

      rzp.on('payment.failed', async (failedEvt) => {
        const reason = failedEvt?.error?.description || 'Payment failed in Razorpay checkout.';
        try {
          await fetch('/api/payments/gateway/order', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-user-id': userId,
            },
            body: JSON.stringify({
              orderId: transaction.orderId,
              paymentId: failedEvt?.error?.metadata?.payment_id,
              reason,
            }),
          });
        } catch {
          // Ignore failure telemetry error
        }
        setError(reason);
        setProcessing(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.message || 'Could not start Razorpay checkout.');
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full border border-border shadow-soft-lg overflow-hidden relative">
        <div className="h-1.5 bg-gradient-to-r from-primary via-amber-400 to-secondary" />

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-50 text-primary text-[10px] font-bold uppercase tracking-wider">
                <Lock className="w-3 h-3" />
                <span>
                  {gatewayMode === 'RAZORPAY_LIVE'
                    ? 'Razorpay Live Checkout'
                    : gatewayMode === 'RAZORPAY_TEST'
                    ? 'Razorpay Test Gateway'
                    : 'Razorpay Payment Gateway'}
                </span>
              </div>
              <h3 className="text-lg font-extrabold text-foreground mt-1.5">
                {receipt ? 'Verified Payment Receipt' : 'Authorize Real Payment'}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment modal"
              className="p-1.5 rounded-xl text-muted hover:text-foreground hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {receipt ? (
            <div className="space-y-5">
              <div className="rounded-2xl bg-green-50 border border-green-200 p-5 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto" />
                <p className="text-sm font-extrabold text-green-800">
                  {receipt.status === 'RELEASED' ? 'Razorpay Direct Payment Confirmed' : 'Razorpay Escrow Captured'}
                </p>
                <p className="text-2xl font-black text-foreground">{formatCurrency(receipt.amount)}</p>
                <p className="text-xs text-muted">Receipt No: {receipt.receiptNo}</p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-border p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Recipient</span>
                  <span className="font-bold text-foreground">{receipt.payee?.name || payeeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Verified Method</span>
                  <span className="font-semibold text-foreground">
                    {receipt.method} {receipt.paymentInstrument ? `(${receipt.paymentInstrument})` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Razorpay Order ID</span>
                  <span className="font-mono text-[11px] text-foreground">{receipt.orderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Razorpay Payment ID</span>
                  <span className="font-mono text-[11px] text-foreground">{receipt.paymentId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Timestamp</span>
                  <span className="font-medium text-foreground">{formatDate(receipt.createdAt)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRazorpayCheckout} className="space-y-4">
              {/* Amount Summary Box */}
              <div className="rounded-2xl bg-slate-50 border border-border p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[11px] text-muted block">
                    {purpose === 'ESCROW_FUND' ? 'Escrow Protection Deposit' : 'Direct Freelancer Payment'}
                  </span>
                  <span className="text-sm font-bold text-foreground truncate block">
                    To: {payeeName}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[11px] text-muted block">Total Payable</span>
                  <span className="text-xl font-black text-primary">{formatCurrency(amount)}</span>
                </div>
              </div>

              {gatewayMode === 'UNCONFIGURED' ? (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-amber-900">
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Razorpay Gateway Keys Required</span>
                  </div>
                  <p className="text-amber-800 leading-relaxed">
                    Payments cannot confirm without a real gateway transaction. Add <code className="font-mono">RAZORPAY_KEY_ID</code> and{' '}
                    <code className="font-mono">RAZORPAY_KEY_SECRET</code> (from Razorpay Dashboard) to <code className="font-mono">.env</code> and restart the server.
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 border border-border p-4 space-y-2.5">
                  <p className="text-xs font-bold text-foreground">Supported inside Razorpay Checkout</p>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold text-muted">
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-border py-2 px-2">
                      <Smartphone className="w-3.5 h-3.5 text-primary" />
                      <span>UPI / QR</span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-border py-2 px-2">
                      <CreditCard className="w-3.5 h-3.5 text-primary" />
                      <span>Cards</span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-white border border-border py-2 px-2">
                      <Building2 className="w-3.5 h-3.5 text-primary" />
                      <span>NetBanking</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted leading-relaxed">
                    Payment is verified server-side via HMAC signature and Razorpay Payment Capture API before any receipt or escrow confirmation is issued.
                  </p>
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-error flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                  <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
                  <span>Server-verified Razorpay API</span>
                </span>
                <button
                  type="submit"
                  disabled={processing || gatewayMode === 'UNCONFIGURED'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-50 shadow-sm transition-all"
                >
                  {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {processing ? 'Awaiting Razorpay...' : `Pay ${formatCurrency(amount)} via Razorpay`}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
