'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  
  Calendar,
  Clock,
  
  UserCheck,
  CheckCircle2,
  Sparkles,
  
  Send,
  
  AlertCircle,
  
  ChevronLeft,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import UserAvatar from '@/components/UserAvatar';

export default function GigDetailPage() {
  const params = useParams();
  const gigId = params?.id;
  const router = useRouter();
  const { user } = useAuth();

  const [gig, setGig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Proposal Form State
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverMessage, setCoverMessage] = useState('');
  const [proposedPrice, setProposedPrice] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('5');
  const [relevantExperience, setRelevantExperience] = useState('');
  const [portfolioReference, setPortfolioReference] = useState('');
  const [applying, setApplying] = useState(false);
  const [actionSuccess, setActionSuccess] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading or inappropriate listing');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const fetchGig = async () => {
    try {
      const res = await fetch(`/api/gigs/${gigId}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data?.gig) {
        setGig(data.data.gig);
        if (data.data.gig.minBudget) {
          setProposedPrice(data.data.gig.minBudget.toString());
        }
      } else {
        setError(data.error || 'Gig not found');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (gigId) fetchGig();
  }, [gigId]);

  const handleApply = async (e) => {
    e.preventDefault();
    if (!user) return;
    setApplying(true);
    setError(null);

    try {
      const res = await fetch('/api/proposals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          gigId,
          coverMessage,
          proposedPrice: parseFloat(proposedPrice),
          estimatedDays: parseInt(estimatedDays, 10),
          relevantExperience,
          portfolioReference,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setActionSuccess('Proposal submitted successfully!');
        setShowApplyModal(false);
        fetchGig();
      } else {
        setError(data.error || 'Failed to submit proposal');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setApplying(false);
    }
  };

  const handleAcceptProposal = async (proposalId) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ action: 'ACCEPT' }),
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccess('Proposal accepted! Project and agreement initialized.');
        fetchGig();
        if (data.data?.project?.id) {
          router.push(`/projects/${data.data.project.id}`);
        }
      } else {
        setError(data.error || 'Failed to accept proposal');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRejectProposal = async (proposalId) => {
    if (!user) return;
    setError(null);
    try {
      const res = await fetch(`/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ action: 'REJECT' }),
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccess('Proposal declined.');
        fetchGig();
      } else {
        setError(data.error || 'Failed to decline proposal');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleGigStatus = async (status) => {
    if (!user || !gig) return;
    setError(null);
    try {
      const res = await fetch(`/api/gigs/${gig.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccess(`Gig status updated to ${status}.`);
        fetchGig();
      } else {
        setError(data.error || 'Could not update gig status');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReportGig = async (e) => {
    e.preventDefault();
    if (!user || !gig) return;
    setSubmittingReport(true);
    setError(null);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          gigId: gig.id,
          targetUserId: gig.clientId,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowReportModal(false);
        setReportDetails('');
        setActionSuccess('Report submitted to CampusCraft administrators.');
      } else {
        setError(data.error || 'Could not submit report');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center text-muted">
        Loading gig details...
      </div>
    );
  }

  if (error && !gig) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-error mx-auto" />
        <h2 className="text-lg font-bold text-foreground">Gig Not Found</h2>
        <p className="text-xs text-muted">{error}</p>
        <Link
          href="/gigs"
          className="inline-flex items-center space-x-2 text-xs font-bold text-primary"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Gigs</span>
        </Link>
      </div>
    );
  }

  const isClientOwner = user?.id === gig.clientId;
  const isStudentAccount = user?.role === 'STUDENT';
  const userExistingProposal = gig.proposals?.find((p) => p.studentId === user?.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <Link
        href="/gigs"
        className="inline-flex items-center space-x-1 text-xs font-semibold text-muted hover:text-primary transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Gigs</span>
      </Link>

      {/* Success & Error Notification Banners */}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-xs font-semibold text-success flex items-center justify-between">
          <span>{actionSuccess}</span>
          <button onClick={() => setActionSuccess(null)} className="text-green-700 font-bold">
            ×
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-error flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-red-700 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft flex flex-col md:flex-row items-start justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
              {gig.category}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                gig.status === 'COMPLETED'
                  ? 'bg-purple-50 text-purple-700'
                  : gig.status === 'ASSIGNED'
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-green-50 text-green-700'
              }`}
            >
              {gig.status}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            {gig.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted pt-1">
            <span className="flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Deadline: {formatDate(gig.deadline)}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Duration: {gig.estimatedDuration || '7 days'}</span>
            </span>
            <span className="flex items-center space-x-1">
              <UserCheck className="w-3.5 h-3.5 text-primary" />
              <span>Experience: {gig.experienceRequirement}</span>
            </span>
          </div>
        </div>

        {/* Action Panel for Client vs Student */}
        <div className="flex flex-col sm:items-end justify-between bg-slate-50 p-5 rounded-2xl border border-slate-100 min-w-[240px] space-y-3">
          <div>
            <span className="text-[11px] text-muted block sm:text-right">Project Budget</span>
            <div className="text-2xl font-black text-foreground sm:text-right">
              {formatCurrency(gig.minBudget)} - {formatCurrency(gig.maxBudget)}
            </div>
            <span className="text-[10px] text-muted-foreground block sm:text-right">
              {gig.budgetType} Budget
            </span>
          </div>

          {isClientOwner ? (
            <div className="w-full space-y-2">
              <Link
                href={`/client/matching/${gig.id}`}
                className="w-full inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-xs bg-primary text-white hover:bg-primary-hover shadow-soft transition-all"
              >
                <Sparkles className="w-4 h-4" />
                <span>Find Matched Talent</span>
              </Link>
              {['OPEN', 'PAUSED'].includes(gig.status) && (
                <button
                  onClick={() => handleToggleGigStatus(gig.status === 'OPEN' ? 'PAUSED' : 'OPEN')}
                  className="w-full py-2 rounded-xl text-xs font-semibold border border-border bg-white text-foreground hover:bg-slate-50 transition-colors"
                >
                  {gig.status === 'OPEN' ? 'Pause Applications' : 'Reopen Applications'}
                </button>
              )}
            </div>
          ) : userExistingProposal ? (
            <div className="w-full p-2.5 bg-green-50 border border-green-200 rounded-xl text-center">
              <span className="text-xs font-bold text-green-800 block">Proposal Submitted</span>
              <span className="text-[10px] text-green-600 block mt-0.5">
                Status: {userExistingProposal.status}
              </span>
            </div>
          ) : gig.status === 'OPEN' ? (
            !user ? (
              <Link
                href="/sign-in"
                className="w-full inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl font-bold text-xs bg-primary text-white hover:bg-primary-hover shadow-soft transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Sign In as Student to Apply</span>
              </Link>
            ) : isStudentAccount ? (
              <button
                onClick={() => {
                  setError(null);
                  setShowApplyModal(true);
                }}
                className="w-full inline-flex items-center justify-center space-x-2 px-6 py-2.5 rounded-xl font-bold text-xs bg-primary text-white hover:bg-primary-hover shadow-soft transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Apply for this Gig</span>
              </button>
            ) : (
              <div className="w-full p-2.5 bg-slate-100 rounded-xl text-center text-[11px] text-muted font-semibold">
                {user.role === 'CLIENT'
                  ? 'Client accounts post gigs & hire student talent'
                  : 'Admin preview — Students apply from their accounts'}
              </div>
            )
          ) : (
            <div className="w-full p-2.5 bg-slate-100 rounded-xl text-center text-xs text-muted font-medium">
              Not accepting new applications
            </div>
          )}
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Scope & Skills */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
            <div>
              <h2 className="text-base font-bold text-foreground mb-3">Project Description</h2>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {gig.description}
              </p>
            </div>

            {gig.additionalInstructions && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60">
                <h3 className="text-xs font-bold text-amber-900 mb-1">Special Client Instructions</h3>
                <p className="text-xs text-amber-800 leading-relaxed">
                  {gig.additionalInstructions}
                </p>
              </div>
            )}

            <div>
              <h2 className="text-base font-bold text-foreground mb-3">Required Skills</h2>
              <div className="flex flex-wrap gap-2">
                {gig.skills?.map((sk) => (
                  <span
                    key={sk.id}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-50 text-primary border border-primary-100"
                  >
                    {sk.skill.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Proposals Section (Visible to Client Owner) */}
          {isClientOwner && (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Candidate Proposals ({gig.proposals?.length || 0})
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Review incoming student proposals and select a freelancer to begin the work agreement.
                  </p>
                </div>
              </div>

              {gig.proposals?.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted space-y-3">
                  <p>No proposals submitted yet.</p>
                  <Link
                    href={`/client/matching/${gig.id}`}
                    className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run Talent Matching Engine to invite candidates</span>
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {gig.proposals.map((prop) => (
                    <div
                      key={prop.id}
                      className="p-5 rounded-2xl border border-border hover:border-slate-300 transition-all bg-slate-50/40 space-y-4"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <UserAvatar
                            src={prop.student?.avatarUrl}
                            name={prop.student?.name}
                            className="w-10 h-10 rounded-full text-xs"
                          />
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-sm text-foreground">{prop.student?.name}</span>
                              <span className="text-[10px] text-muted">({prop.student?.university})</span>
                            </div>
                            <span className="text-xs font-semibold text-primary">
                              Bid: {formatCurrency(prop.proposedPrice)} • Delivery in {prop.estimatedDays} days
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            prop.status === 'ACCEPTED'
                              ? 'bg-green-100 text-green-800'
                              : prop.status === 'REJECTED'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {prop.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                        "{prop.coverMessage}"
                      </p>

                      {prop.portfolioReference && (
                        <div className="text-[11px] text-muted">
                          <span className="font-semibold text-foreground">Portfolio link: </span>
                          <a
                            href={prop.portfolioReference}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline"
                          >
                            {prop.portfolioReference}
                          </a>
                        </div>
                      )}

                      {prop.status === 'PENDING' && (
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <button
                            onClick={() => handleAcceptProposal(prop.id)}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
                          >
                            Accept Proposal & Create Agreement
                          </button>
                          <button
                            onClick={() => handleRejectProposal(prop.id)}
                            className="px-3 py-2 rounded-xl text-xs font-semibold text-error hover:bg-red-50 border border-red-200 transition-colors"
                          >
                            Decline
                          </button>
                          <Link
                            href={`/freelancers/${prop.studentId}`}
                            className="px-3 py-2 rounded-xl text-xs font-semibold text-muted hover:text-foreground hover:bg-white border border-border"
                          >
                            View Student Profile
                          </Link>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Client Info Card */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Posted By</h3>

            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-sm overflow-hidden">
                {gig.client?.avatarUrl ? (
                  <img src={gig.client.avatarUrl} alt={gig.client.name} className="w-full h-full object-cover" />
                ) : (
                  gig.client?.name?.[0]
                )}
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-sm text-foreground">{gig.client?.name}</span>
                  {gig.client?.isCampusVerified && (
                    <CheckCircle2 className="w-4 h-4 text-success" />
                  )}
                </div>
                <span className="text-xs text-muted block truncate max-w-[200px]">
                  {gig.client?.department || 'Campus Client'}
                </span>
                <span className="text-[11px] text-muted-foreground block truncate max-w-[200px]">
                  {gig.client?.university}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-border space-y-2 text-xs text-muted">
              <div className="flex justify-between">
                <span>Campus Verification:</span>
                <span className="font-semibold text-success">
                  {gig.client?.isCampusVerified ? 'Verified Academic Account' : 'Campus Member'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Proposals Received:</span>
                <span className="font-semibold text-foreground">{gig.proposals?.length || 0}</span>
              </div>
              {user && !isClientOwner && (
                <div className="space-y-2 pt-2">
                  <Link
                    href={`/messages?userId=${gig.clientId}`}
                    className="w-full inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-foreground hover:bg-slate-200 transition-colors"
                  >
                    Message Client
                  </Link>
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="w-full py-1.5 text-[11px] font-semibold text-muted hover:text-error transition-colors"
                  >
                    Report this listing
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Apply / Proposal Submission */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-soft-lg border border-border space-y-5 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-foreground">Submit Your Proposal</h3>
                <span className="text-xs text-muted">{gig.title}</span>
              </div>
              <button
                onClick={() => setShowApplyModal(false)}
                className="text-muted hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleApply} className="space-y-4">
              {error && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-error">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Proposed Price (INR)
                </label>
                <input
                  type="number"
                  value={proposedPrice}
                  onChange={(e) => setProposedPrice(e.target.value)}
                  min={gig.minBudget}
                  max={gig.maxBudget * 1.5}
                  required
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
                <span className="text-[10px] text-muted">
                  Client's budget range: {formatCurrency(gig.minBudget)} - {formatCurrency(gig.maxBudget)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Estimated Delivery Time (Days)
                </label>
                <input
                  type="number"
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(e.target.value)}
                  min={1}
                  max={30}
                  required
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Cover Message
                </label>
                <textarea
                  value={coverMessage}
                  onChange={(e) => setCoverMessage(e.target.value)}
                  rows={4}
                  required
                  placeholder="Explain why you're a strong fit for this campus requirement and how you plan to deliver..."
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Relevant Experience / Portfolio Link
                </label>
                <input
                  type="url"
                  value={portfolioReference}
                  onChange={(e) => setPortfolioReference(e.target.value)}
                  placeholder="https://..."
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <div className="pt-3 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowApplyModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applying}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
                >
                  {applying ? 'Submitting...' : 'Send Proposal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Report Listing */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-soft-lg border border-border space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Report Gig Listing</h3>
              <button onClick={() => setShowReportModal(false)} className="text-muted hover:text-foreground font-bold">✕</button>
            </div>
            <form onSubmit={handleReportGig} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">Reason *</label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-border bg-white text-foreground"
                >
                  <option>Misleading or inappropriate listing</option>
                  <option>Unfair or spam requirements</option>
                  <option>Academic integrity concern</option>
                  <option>Other safety issue</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">Details (Optional)</label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  rows={3}
                  placeholder="Provide details for campus moderators..."
                  className="w-full p-2.5 text-xs rounded-xl border border-border text-foreground"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <button type="button" onClick={() => setShowReportModal(false)} className="px-4 py-2 text-xs font-semibold text-muted">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-error text-white hover:bg-red-700"
                >
                  {submittingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
