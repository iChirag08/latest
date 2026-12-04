'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  
  Users,
  Sparkles,
  PlusCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';

export default function ClientDashboardPage() {
  const router = useRouter();
  const { user, authLoading } = useAuth();

  const [gigs, setGigs] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadData = async () => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const [gigRes, propRes, projRes] = await Promise.all([
        fetch('/api/gigs?status=ALL', { cache: 'no-store' }),
        fetch(`/api/proposals?clientId=${encodeURIComponent(user.id)}`, {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        }),
        fetch(`/api/projects?userId=${encodeURIComponent(user.id)}&role=CLIENT`, {
          headers: { 'x-user-id': user.id },
          cache: 'no-store',
        }),
      ]);

      const [gigData, propData, projData] = await Promise.all([
        gigRes.json(),
        propRes.json(),
        projRes.json(),
      ]);

      if (gigData.success && Array.isArray(gigData.data?.gigs)) {
        const userGigs = gigData.data.gigs.filter(
          (g) => g.client?.id === user.id || g.clientId === user.id
        );
        setGigs(userGigs);
      }

      if (propData.success && Array.isArray(propData.data?.proposals)) {
        setProposals(propData.data.proposals);
      }

      if (projData.success && Array.isArray(projData.data?.projects)) {
        setProjects(projData.data.projects);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authLoading, user?.id]);

  const handleProposalAction = async (proposalId, action) => {
    if (!user) return;
    setActionBusy(proposalId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: 'error', text: json.error || `Could not ${action.toLowerCase()} proposal.` });
        return;
      }
      if (action === 'ACCEPT' && json.data?.project?.id) {
        setFeedback({ type: 'success', text: 'Proposal accepted! Work Agreement & Milestones initialized.' });
        router.push(`/projects/${json.data.project.id}`);
        return;
      }
      setFeedback({ type: 'success', text: 'Proposal rejected.' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Action failed.' });
    } finally {
      setActionBusy(null);
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto py-20 text-center text-muted">Loading Client Hub...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4 shadow-soft">
        <h2 className="text-lg font-bold text-foreground">Sign in to access Client Hub</h2>
        <p className="text-xs text-muted">Post campus requirements, review student proposals, and manage milestone escrows.</p>
        <Link href="/sign-in" className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  if (user.role === 'STUDENT') {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4 shadow-soft">
        <h2 className="text-lg font-bold text-foreground">Student Freelancer Account Active</h2>
        <p className="text-xs text-muted">
          You are signed in as a <strong>Student Freelancer</strong>. Browse open campus gigs and manage your proposals & deliverables in Student Hub.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/student" className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white">
            Go to Student Hub →
          </Link>
          <Link href="/gigs" className="inline-flex rounded-xl border border-border px-4 py-2.5 text-xs font-semibold text-foreground">
            Browse Gigs
          </Link>
        </div>
      </div>
    );
  }

  const activeGigsCount = gigs.filter((g) => g.status === 'OPEN').length;
  const pendingProposals = proposals.filter((p) => p.status === 'PENDING');
  const activeProjectsCount = projects.filter((p) => p.status === 'ACTIVE').length;
  const completedProjectsCount = projects.filter((p) => p.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-primary-50 text-xs font-semibold text-primary mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Client Hiring Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            Client Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Post project requirements, accept student proposals directly, match talent, and approve milestone payouts.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/gigs/create"
            className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-soft transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post a Gig</span>
          </Link>
          <Link
            href="/freelancers"
            className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white border border-border text-foreground hover:bg-slate-50 shadow-soft transition-all"
          >
            <Users className="w-4 h-4 text-muted" />
            <span>Find Talent</span>
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-error'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Gigs Posted</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{gigs.length}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Pending Proposals</span>
          <span className="text-2xl font-black text-primary mt-1 block">{pendingProposals.length}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Active Projects</span>
          <span className="text-2xl font-black text-success mt-1 block">{activeProjectsCount}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Completed ({activeGigsCount} Open)</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{completedProjectsCount}</span>
        </div>
      </div>

      {/* Direct Incoming Proposals Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-5">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Incoming Student Proposals ({pendingProposals.length} pending)
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Accept a student proposal directly here to create the Work Agreement, Milestones, and Escrow record.
            </p>
          </div>
        </div>

        {pendingProposals.length === 0 ? (
          <p className="text-xs text-muted py-4">
            No pending student proposals right now. Open gigs will collect applications from verified students here.
          </p>
        ) : (
          <div className="space-y-4">
            {pendingProposals.map((prop) => (
              <div
                key={prop.id}
                className="p-5 rounded-2xl border border-border bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-foreground">{prop.student?.name}</span>
                    <span className="text-muted">applied for</span>
                    <Link href={`/gigs/${prop.gigId}`} className="font-bold text-primary hover:underline">
                      {prop.gig?.title}
                    </Link>
                  </div>
                  <p className="text-xs text-foreground leading-relaxed">{prop.coverMessage}</p>
                  <p className="text-[11px] font-semibold text-muted">
                    Bid: {formatCurrency(prop.proposedPrice)} • Est. Delivery: {prop.estimatedDays} days
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={`/freelancers/${prop.studentId}`}
                    className="px-3 py-2 rounded-xl text-xs font-semibold border border-border bg-white text-foreground hover:bg-slate-50"
                  >
                    View Profile
                  </Link>
                  <button
                    type="button"
                    disabled={actionBusy === prop.id}
                    onClick={() => handleProposalAction(prop.id, 'ACCEPT')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-success text-white hover:bg-green-700 disabled:opacity-50 shadow-sm"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{actionBusy === prop.id ? 'Starting...' : 'Accept & Hire'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy === prop.id}
                    onClick={() => handleProposalAction(prop.id, 'REJECT')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-error border border-red-200 bg-red-50 hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Posted Gigs Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div>
            <h2 className="text-base font-bold text-foreground">Your Posted Gigs ({gigs.length})</h2>
            <p className="text-xs text-muted mt-0.5">Review incoming proposals or run the Talent Matching Engine.</p>
          </div>
          <Link href="/gigs/create" className="text-xs font-bold text-primary hover:underline">
            + Post Another
          </Link>
        </div>

        {gigs.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted space-y-3">
            <p>You haven't posted a gig yet. Start by creating your first project.</p>
            <Link
              href="/gigs/create"
              className="inline-block px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white"
            >
              Post a Gig
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {gigs.map((g) => (
              <div
                key={g.id}
                className="py-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {g.category}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        g.status === 'COMPLETED'
                          ? 'bg-purple-100 text-purple-800'
                          : g.status === 'ASSIGNED'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {g.status}
                    </span>
                  </div>

                  <Link href={`/gigs/${g.id}`} className="font-bold text-base text-foreground hover:text-primary transition-colors block">
                    {g.title}
                  </Link>

                  <div className="flex items-center space-x-3 text-xs text-muted">
                    <span>Budget: {formatCurrency(g.minBudget)} - {formatCurrency(g.maxBudget)}</span>
                    <span>•</span>
                    <span>Deadline: {formatDate(g.deadline)}</span>
                    <span>•</span>
                    <span className="font-semibold text-primary">
                      {g._count?.proposals || g.proposals?.length || 0} Proposals
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-2.5">
                  <Link
                    href={`/client/matching/${g.id}`}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run Matcher</span>
                  </Link>
                  <Link
                    href={`/gigs/${g.id}`}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-muted hover:text-foreground bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Work Agreements Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
        <h2 className="text-base font-bold text-foreground">Active Work Agreements & Projects ({projects.length})</h2>

        {projects.length === 0 ? (
          <p className="text-xs text-muted">No active project agreements yet. Accept a student proposal to start a project.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="p-6 rounded-2xl border border-border bg-slate-50/50 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-50 text-primary">
                      Agreement Active
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        proj.status === 'COMPLETED' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {proj.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm text-foreground">{proj.title}</h3>

                  <div className="flex items-center space-x-2 text-xs text-muted mt-2">
                    <span>Freelancer: {proj.student?.name}</span>
                    <span>•</span>
                    <span>Budget: {formatCurrency(proj.agreedBudget)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs text-muted font-medium">
                    Payment: {proj.paymentRecord?.status || 'PENDING'}
                  </span>
                  <Link
                    href={`/projects/${proj.id}`}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
                  >
                    Manage Work →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
