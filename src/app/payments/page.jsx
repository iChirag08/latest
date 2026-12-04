'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CreditCard,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Receipt,
  Wallet,
  Lock,
  Search,
  Printer,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate, formatRelativeTime } from '@/lib/utils';
import PaymentGatewayModal from '@/components/PaymentGatewayModal';

export default function PaymentsPage() {
  const { user, authLoading } = useAuth();

  const [transactions, setTransactions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [freelancers, setFreelancers] = useState([]);
  const [gatewayMode, setGatewayMode] = useState('UNCONFIGURED');
  const [summary, setSummary] = useState({
    escrowHeld: 0,
    totalSpent: 0,
    totalEarned: 0,
    totalTransactions: 0,
  });
  const [loading, setLoading] = useState(true);

  // Payment Launcher State
  const [payType, setPayType] = useState('FREELANCER');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedFreelancerId, setSelectedFreelancerId] = useState('');
  const [amount, setAmount] = useState('1500');
  const [description, setDescription] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  // Ledger Filtering & Receipt Preview
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const loadPaymentsData = async () => {
    if (authLoading) return;
    setLoading(true);
    try {
      const [gwRes, fRes] = await Promise.all([
        fetch('/api/payments/gateway/order', { cache: 'no-store' }),
        fetch('/api/profile?list=true', { cache: 'no-store' }),
      ]);
      const gwJson = await gwRes.json().catch(() => null);
      if (gwJson?.success && gwJson.data?.mode) {
        setGatewayMode(gwJson.data.mode);
      }

      const fJson = await fRes.json();
      if (fJson.success && Array.isArray(fJson.data?.freelancers)) {
        const list = fJson.data.freelancers.filter(
          (f) => (f.userId || f.user?.id) && (f.userId || f.user?.id) !== user?.id
        );
        setFreelancers(list);
        if (list.length > 0 && !selectedFreelancerId) {
          setSelectedFreelancerId(list[0].userId || list[0].user?.id);
        }
      }

      if (user?.id) {
        const pRes = await fetch('/api/payments', {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        });
        const pJson = await pRes.json();
        if (pJson.success && pJson.data) {
          setTransactions(pJson.data.transactions || []);
          const allProjects = pJson.data.projects || [];
          setProjects(allProjects);
          if (pJson.data.gatewayMode) setGatewayMode(pJson.data.gatewayMode);
          if (pJson.data.summary) setSummary(pJson.data.summary);

          const payableProjects = allProjects.filter((proj) => {
            const alreadyFunded = proj.transactions?.some(
              (tx) => tx.type === 'ESCROW_FUND' && tx.status === 'CAPTURED'
            );
            return proj.clientId === user.id && proj.paymentRecord?.status !== 'PAID' && !alreadyFunded;
          });
          if (payableProjects.length > 0) {
            setPayType('PROJECT');
            setSelectedProjectId(payableProjects[0].id);
            setAmount(String(payableProjects[0].agreedBudget || 1500));
          }
        }
      }
    } catch (err) {
      console.error('Failed to load payments ledger:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPaymentsData();
  }, [authLoading, user?.id]);

  const payableClientProjects = useMemo(
    () =>
      projects.filter((p) => {
        const alreadyFunded = p.transactions?.some(
          (tx) => tx.type === 'ESCROW_FUND' && tx.status === 'CAPTURED'
        );
        return p.clientId === user?.id && p.paymentRecord?.status !== 'PAID' && !alreadyFunded;
      }),
    [projects, user?.id]
  );

  const selectedProjectObj = useMemo(
    () => payableClientProjects.find((p) => p.id === selectedProjectId),
    [payableClientProjects, selectedProjectId]
  );

  const selectedFreelancerObj = useMemo(
    () => freelancers.find((f) => (f.userId || f.user?.id) === selectedFreelancerId),
    [freelancers, selectedFreelancerId]
  );

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        tx.receiptNo?.toLowerCase().includes(q) ||
        tx.orderId?.toLowerCase().includes(q) ||
        tx.payer?.name?.toLowerCase().includes(q) ||
        tx.payee?.name?.toLowerCase().includes(q) ||
        tx.description?.toLowerCase().includes(q) ||
        tx.project?.title?.toLowerCase().includes(q)
      );
    });
  }, [transactions, statusFilter, search]);

  const activePayeeName =
    payType === 'PROJECT' && selectedProjectObj
      ? selectedProjectObj.student?.name || 'Student Freelancer'
      : selectedFreelancerObj?.user?.name || 'Campus Freelancer';

  const statusBadge = (status) => {
    if (status === 'RELEASED') return 'bg-green-50 text-green-700 border-green-200';
    if (status === 'CAPTURED') return 'bg-blue-50 text-blue-700 border-blue-200';
    if (status === 'REFUNDED') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (status === 'FAILED') return 'bg-red-50 text-red-700 border-red-200';
    return 'bg-slate-100 text-muted border-border';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary/20 text-xs font-semibold text-primary">
            <Lock className="w-3.5 h-3.5" />
            <span>
              {gatewayMode === 'RAZORPAY_LIVE'
                ? 'Razorpay Live Payment Gateway'
                : gatewayMode === 'RAZORPAY_TEST'
                ? 'Razorpay Test Mode Gateway'
                : 'Razorpay Setup Required (.env Keys Missing)'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Payments & Escrow Gateway
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Fund project escrows securely via UPI, Card, or NetBanking, track milestone payouts, and download verified transaction receipts.
          </p>
        </div>

        <Link
          href="/client"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border bg-white text-xs font-bold text-foreground hover:bg-slate-50 shadow-sm self-start md:self-auto"
        >
          <span>Client Workspace</span>
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">Escrow Held</span>
          <span className="text-2xl font-black text-primary mt-1 block">{formatCurrency(summary.escrowHeld)}</span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">Total Paid Out</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{formatCurrency(summary.totalSpent)}</span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">Student Earnings</span>
          <span className="text-2xl font-black text-success mt-1 block">{formatCurrency(summary.totalEarned)}</span>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-border shadow-soft">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted block">Verified Receipts</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{summary.totalTransactions}</span>
        </div>
      </div>

      {/* Main Grid: Checkout Launcher + Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Gateway Payment Form */}
        <section className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-border shadow-soft space-y-5 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-amber-400 to-secondary" />
          <div>
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-primary" />
              <span>Make a Payment</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Fund an active project escrow or send a direct payment to a campus freelancer.
            </p>
          </div>

          {gatewayMode === 'UNCONFIGURED' && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900 space-y-1.5">
              <p className="font-bold">Razorpay API Keys Missing in .env</p>
              <p className="text-amber-800 leading-relaxed">
                Fake/instant test confirmation is disabled. Add <code className="font-mono">RAZORPAY_KEY_ID</code> and{' '}
                <code className="font-mono">RAZORPAY_KEY_SECRET</code> to <code className="font-mono">.env</code> and restart the server to process real Razorpay payments.
              </p>
            </div>
          )}

          {!user ? (
            <div className="rounded-2xl bg-slate-50 border border-border p-6 text-center space-y-3">
              <Wallet className="w-8 h-8 text-primary mx-auto" />
              <p className="text-sm font-bold text-foreground">Sign in to Use Payment Gateway</p>
              <p className="text-xs text-muted">
                All payments and receipts are tied securely to your CampusCraft account.
              </p>
              <Link
                href="/sign-in"
                className="inline-flex px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {payableClientProjects.length > 0 && (
                <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-border w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setPayType('PROJECT');
                      if (selectedProjectObj) setAmount(String(selectedProjectObj.agreedBudget || 1500));
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      payType === 'PROJECT' ? 'bg-white text-primary shadow-sm' : 'text-muted'
                    }`}
                  >
                    Project Escrow ({payableClientProjects.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayType('FREELANCER')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      payType === 'FREELANCER' ? 'bg-white text-primary shadow-sm' : 'text-muted'
                    }`}
                  >
                    Direct to Freelancer
                  </button>
                </div>
              )}

              {payType === 'PROJECT' && payableClientProjects.length > 0 ? (
                <label className="block text-xs font-semibold text-foreground">
                  Select Project
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedProjectId(nextId);
                      const found = payableClientProjects.find((p) => p.id === nextId);
                      if (found) setAmount(String(found.agreedBudget || 1500));
                    }}
                    className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground"
                  >
                    {payableClientProjects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.title} — {proj.student?.name} ({formatCurrency(proj.agreedBudget)})
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="block text-xs font-semibold text-foreground">
                  Select Student Freelancer
                  {freelancers.length === 0 ? (
                    <div className="mt-1 rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-xs text-muted">
                      No other student freelancers found to pay.
                    </div>
                  ) : (
                    <select
                      value={selectedFreelancerId}
                      onChange={(e) => setSelectedFreelancerId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground"
                    >
                      {freelancers.map((f) => {
                        const uid = f.userId || f.user?.id;
                        return (
                          <option key={uid} value={uid}>
                            {f.user?.name}
                            {f.user?.department ? ` (${f.user.department})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </label>
              )}

              <label className="block text-xs font-semibold text-foreground">
                Amount (INR) *
                <input
                  type="number"
                  min="1"
                  max="500000"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-foreground"
                  required
                />
              </label>

              <label className="block text-xs font-semibold text-foreground">
                Payment Note (Optional)
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Milestone 1 UI design advance"
                  className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground"
                />
              </label>

              <button
                type="button"
                disabled={
                  !amount ||
                  Number(amount) <= 0 ||
                  (payType === 'PROJECT' ? !selectedProjectId : !selectedFreelancerId)
                }
                onClick={() => setModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-hover disabled:opacity-50 shadow-sm transition-all"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Proceed to Payment Gateway ({formatCurrency(Number(amount) || 0)})</span>
              </button>
            </div>
          )}
        </section>

        {/* Right: Transaction History & Receipts */}
        <section className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-border shadow-soft space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Receipt className="w-5 h-5 text-primary" />
                <span>Transaction History & Receipts</span>
              </h2>
              <p className="text-xs text-muted mt-0.5">All verified orders, captures, releases, and refunds.</p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'CAPTURED', label: 'Escrow' },
                { id: 'RELEASED', label: 'Paid' },
                { id: 'REFUNDED', label: 'Refunded' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${
                    statusFilter === tab.id
                      ? 'bg-primary text-white border-primary'
                      : 'bg-slate-50 text-muted border-border hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by receipt number, order ID, freelancer, or project..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-slate-50 text-sm text-foreground"
            />
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-2xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : !user ? (
            <p className="text-xs text-muted py-6 text-center">Sign in to view your payment transactions.</p>
          ) : filteredTransactions.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-border p-8 text-center space-y-2">
              <Clock className="w-7 h-7 text-muted mx-auto" />
              <p className="text-sm font-bold text-foreground">No transactions yet</p>
              <p className="text-xs text-muted">
                Use the Payment Gateway on the left (or inside any Project workspace) to make your first payment.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((tx) => {
                const isOutgoing = tx.payerId === user.id;
                return (
                  <div
                    key={tx.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusBadge(tx.status)}`}
                        >
                          {tx.status}
                        </span>
                        <span className="text-[11px] font-mono text-muted">{tx.receiptNo}</span>
                        <span className="text-[11px] text-muted">• {tx.method}</span>
                      </div>
                      <p className="text-sm font-bold text-foreground truncate">
                        {tx.description || tx.project?.title || 'CampusCraft Payment'}
                      </p>
                      <p className="text-xs text-muted">
                        {isOutgoing ? `To: ${tx.payee?.name}` : `From: ${tx.payer?.name}`} •{' '}
                        {formatRelativeTime(tx.createdAt)}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1.5 shrink-0">
                      <span
                        className={`text-base font-black ${
                          isOutgoing ? 'text-foreground' : 'text-success'
                        }`}
                      >
                        {isOutgoing ? '-' : '+'}
                        {formatCurrency(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedReceipt(tx)}
                        className="text-xs font-bold text-primary hover:underline"
                      >
                        View Receipt
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Checkout Modal */}
      {user && (
        <PaymentGatewayModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          userId={user.id}
          userName={user.name}
          userEmail={user.email}
          projectId={payType === 'PROJECT' ? selectedProjectId : undefined}
          payeeId={payType === 'FREELANCER' ? selectedFreelancerId : undefined}
          payeeName={activePayeeName}
          amount={Number(amount) || 0}
          purpose={payType === 'PROJECT' ? 'ESCROW_FUND' : 'DIRECT_PAYMENT'}
          description={description || undefined}
          onSuccess={() => {
            setDescription('');
            void loadPaymentsData();
          }}
        />
      )}

      {/* Receipt Preview Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full border border-border shadow-soft-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                <h3 className="text-base font-bold text-foreground">Payment Receipt</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="p-1 text-muted hover:text-foreground"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Receipt Number</span>
                <span className="font-mono font-bold text-foreground">{selectedReceipt.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Order ID</span>
                <span className="font-mono text-foreground">{selectedReceipt.orderId}</span>
              </div>
              {selectedReceipt.paymentId && (
                <div className="flex justify-between">
                  <span className="text-muted">Payment ID</span>
                  <span className="font-mono text-foreground">{selectedReceipt.paymentId}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted">Amount</span>
                <span className="font-extrabold text-primary">{formatCurrency(selectedReceipt.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Status</span>
                <span className="font-bold text-foreground">{selectedReceipt.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Method</span>
                <span className="font-semibold text-foreground">
                  {selectedReceipt.method}
                  {selectedReceipt.paymentInstrument ? ` (${selectedReceipt.paymentInstrument})` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">From</span>
                <span className="font-semibold text-foreground">{selectedReceipt.payer?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">To</span>
                <span className="font-semibold text-foreground">{selectedReceipt.payee?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Timestamp</span>
                <span className="text-foreground">{formatDate(selectedReceipt.createdAt)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-slate-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
