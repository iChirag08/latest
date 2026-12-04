'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  
  
  CheckCircle2,
  
  DollarSign,
  FileCheck,
  
  Upload,
  AlertCircle,
  Star,
  ChevronLeft,
  ExternalLink,
  MessageSquare,
  
  
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import UserAvatar from '@/components/UserAvatar';
import PaymentGatewayModal from '@/components/PaymentGatewayModal';

export default function ProjectWorkspacePage() {
  const params = useParams();
  const projectId = params?.id;
  const router = useRouter();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Delivery Submission Modal
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState('');
  const [deliveryDesc, setDeliveryDesc] = useState('');
  const [deliveryFileUrl, setDeliveryFileUrl] = useState('');
  const [deliveryFileName, setDeliveryFileName] = useState('');
  const [uploadingDeliveryFile, setUploadingDeliveryFile] = useState(false);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);

  // Review Modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Add Milestone Modal
  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDesc, setMilestoneDesc] = useState('');
  const [milestoneDueDate, setMilestoneDueDate] = useState('');
  const [milestoneAmount, setMilestoneAmount] = useState('');
  const [submittingMilestone, setSubmittingMilestone] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [completingProject, setCompletingProject] = useState(false);

  const fetchProject = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && data.data?.project) {
        setProject(data.data.project);
      } else {
        setError(data.error || 'Project not found');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) fetchProject();
  }, [projectId]);

  const handleUploadDeliverableFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDeliveryFile(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('bucket', 'deliverables');
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.success && data.data?.url) {
        setDeliveryFileUrl(data.data.url);
        setDeliveryFileName(data.data.fileName || file.name);
        setSuccessMsg('Deliverable file uploaded and attached.');
      } else {
        setError(data.error || 'File upload failed');
      }
    } catch (err) {
      setError(err.message || 'File upload failed');
    } finally {
      setUploadingDeliveryFile(false);
    }
  };

  const handleSubmitDelivery = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingDelivery(true);
    setError(null);

    try {
      const res = await fetch('/api/deliveries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          projectId,
          milestoneId: selectedMilestoneId || undefined,
          description: deliveryDesc,
          fileUrl: deliveryFileUrl,
          fileName: deliveryFileName || 'deliverable-archive.zip',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Work submitted successfully! Client has been notified.');
        setShowDeliveryModal(false);
        setDeliveryDesc('');
        setDeliveryFileUrl('');
        fetchProject();
      } else {
        setError(data.error || 'Failed to submit delivery');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const handleReviewDelivery = async (deliveryId, status) => {
    if (!user) return;
    try {
      const feedback = status === 'REVISION_REQUESTED' ? prompt('Enter revision feedback:') : undefined;
      if (status === 'REVISION_REQUESTED' && !feedback) return;

      const res = await fetch(`/api/deliveries/${deliveryId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ status, feedback }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessMsg(status === 'APPROVED' ? 'Deliverable approved!' : 'Revision requested.');
        fetchProject();
      } else {
        setError(data.error || 'Failed to review delivery');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddMilestone = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingMilestone(true);
    setError(null);
    try {
      const res = await fetch('/api/milestones', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          projectId,
          title: milestoneTitle,
          description: milestoneDesc,
          dueDate: new Date(milestoneDueDate).toISOString(),
          amount: parseFloat(milestoneAmount),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Milestone added successfully!');
        setShowMilestoneModal(false);
        setMilestoneTitle('');
        setMilestoneDesc('');
        setMilestoneDueDate('');
        setMilestoneAmount('');
        fetchProject();
      } else {
        setError(data.error || 'Failed to add milestone');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingMilestone(false);
    }
  };

  const handlePaymentAction = async (action) => {
    if (!user || !project) return;
    setPaymentBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          action,
          projectId: project.id,
          paymentId: project.paymentRecord?.id,
          amount: project.agreedBudget,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg(data.data?.message || `Payment updated (${action}).`);
        fetchProject();
      } else {
        setError(data.error || 'Payment action failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setPaymentBusy(false);
    }
  };

  const handleCompleteProject = async () => {
    if (!user || !project) return;
    setCompletingProject(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({ action: 'COMPLETE' }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Project marked as completed and payment released!');
        fetchProject();
      } else {
        setError(data.error || 'Could not complete project');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setCompletingProject(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          projectId,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMsg('Review and rating published! Thank you.');
        setShowReviewModal(false);
        fetchProject();
      } else {
        setError(data.error || 'Failed to submit review');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return <div className="max-w-5xl mx-auto py-20 text-center text-muted">Loading workspace...</div>;
  }

  if (error && !project) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-error mx-auto" />
        <h2 className="text-lg font-bold text-foreground">Project Not Found</h2>
        <p className="text-xs text-muted">{error}</p>
      </div>
    );
  }

  const isClient = user?.id === project.clientId;
  const isStudent = user?.id === project.studentId;

  // Calculate Progress Percentage
  const approvedMilestones = project.milestones?.filter((m) => m.status === 'APPROVED').length || 0;
  const totalMilestones = project.milestones?.length || 1;
  const progressPercent = Math.round((approvedMilestones / totalMilestones) * 100);

  const existingReview = project.reviews?.find((r) => r.reviewerId === user?.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button */}
      <Link
        href={isClient ? '/client' : '/student'}
        className="inline-flex items-center space-x-1 text-xs font-semibold text-muted hover:text-primary transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Dashboard</span>
      </Link>

      {/* Notification Alerts */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-xs font-semibold text-success flex items-center justify-between">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} className="font-bold">×</button>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-error flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="font-bold">×</button>
        </div>
      )}

      {/* Project Overview Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft flex flex-col md:flex-row items-start justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-primary-50 text-primary">
              Module 3: Work Agreement
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                project.status === 'COMPLETED'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-green-100 text-green-800'
              }`}
            >
              Status: {project.status}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            {project.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
            <span>Deadline: {formatDate(project.deadline)}</span>
            <span>•</span>
            <span>Budget: {formatCurrency(project.agreedBudget)}</span>
            <span>•</span>
            <span className="flex items-center space-x-1 text-success font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Agreement Active</span>
            </span>
          </div>
        </div>

        {/* Action Buttons Column */}
        <div className="flex flex-col sm:items-end space-y-3 min-w-[220px]">
          <div className="text-right">
            <span className="text-[10px] text-muted block uppercase tracking-wider font-bold">
              Payment Status
            </span>
            <span className="text-sm font-extrabold text-foreground px-2.5 py-1 rounded-lg bg-slate-100 inline-block mt-0.5">
              {project.paymentRecord?.status || 'PENDING'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 w-full sm:justify-end">
            {isStudent && project.status === 'ACTIVE' && (
              <button
                onClick={() => setShowDeliveryModal(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Submit Deliverable</span>
              </button>
            )}

            {isClient && project.status === 'ACTIVE' && (
              <button
                onClick={handleCompleteProject}
                disabled={completingProject}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-success text-white hover:bg-green-700 shadow-sm transition-all disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{completingProject ? 'Completing...' : 'Complete Project'}</span>
              </button>
            )}

            {isClient && project.status === 'COMPLETED' && !existingReview && (
              <button
                onClick={() => setShowReviewModal(true)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 shadow-sm transition-all"
              >
                <Star className="w-3.5 h-3.5 fill-white" />
                <span>Leave 5-Star Review</span>
              </button>
            )}

            <Link
              href={`/messages?userId=${isClient ? project.studentId : project.clientId}`}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-foreground hover:bg-slate-200 transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5 text-muted" />
              <span>Chat</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Visual Project Progress Tracker */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
              Milestone Progress Tracker
            </h2>
            <span className="text-xs font-bold text-primary bg-primary-50 px-2 py-0.5 rounded-full">
              {approvedMilestones}/{totalMilestones} Milestones Approved
            </span>
          </div>
          <span className="text-base font-extrabold text-foreground">{progressPercent}%</span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-primary to-secondary h-full rounded-full transition-all duration-500"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Grid: Milestones & Work Agreements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Milestones Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h2 className="text-base font-bold text-foreground">Project Milestones</h2>
              {isClient && project.status === 'ACTIVE' && (
                <button
                  onClick={() => setShowMilestoneModal(true)}
                  className="text-xs font-bold text-primary hover:underline"
                >
                  + Add Milestone
                </button>
              )}
            </div>

            <div className="space-y-4">
              {project.milestones?.map((m, idx) => (
                <div
                  key={m.id}
                  className="p-5 rounded-2xl border border-border hover:border-slate-300 transition-all bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-primary">#{m.orderIndex || idx + 1}</span>
                        <h3 className="font-bold text-sm text-foreground">{m.title}</h3>
                      </div>
                      <p className="text-xs text-muted leading-relaxed mt-1">
                        {m.description}
                      </p>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ml-2 ${
                        m.status === 'APPROVED'
                          ? 'bg-green-100 text-green-800'
                          : m.status === 'SUBMITTED'
                          ? 'bg-blue-100 text-blue-800'
                          : m.status === 'REVISION_REQUESTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                    <span className="text-muted">Due: {formatDate(m.dueDate)}</span>
                    <span className="font-extrabold text-foreground">{formatCurrency(m.amount)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Deliveries Section */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
            <h2 className="text-base font-bold text-foreground">Deliverables & Work Submissions</h2>

            {project.deliveries?.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted">
                No deliverables uploaded yet.
              </div>
            ) : (
              <div className="space-y-4">
                {project.deliveries.map((del) => (
                  <div
                    key={del.id}
                    className="p-5 rounded-2xl border border-border bg-slate-50/40 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <FileCheck className="w-4 h-4 text-primary" />
                          <span className="font-bold text-xs text-foreground">{del.fileName}</span>
                          <span className="text-[10px] text-muted">({formatDate(del.createdAt)})</span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                          {del.description}
                        </p>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ml-2 flex-shrink-0 ${
                          del.status === 'APPROVED'
                            ? 'bg-green-100 text-green-800'
                            : del.status === 'REVISION_REQUESTED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-blue-100 text-blue-800'
                        }`}
                      >
                        {del.status}
                      </span>
                    </div>

                    {del.feedback && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
                        <span className="font-bold">Client Feedback: </span>
                        {del.feedback}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 text-xs">
                      <a
                        href={del.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-primary hover:underline inline-flex items-center space-x-1"
                      >
                        <span>Download / View Deliverable</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      {/* Client Review Actions */}
                      {isClient && del.status === 'SUBMITTED' && (
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleReviewDelivery(del.id, 'APPROVED')}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-success text-white hover:bg-green-700 shadow-sm transition-all"
                          >
                            Approve Work
                          </button>
                          <button
                            onClick={() => handleReviewDelivery(del.id, 'REVISION_REQUESTED')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-error hover:bg-red-50 border border-red-200 transition-colors"
                          >
                            Request Revision
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Work Agreement & Parties */}
        <div className="space-y-6">
          {/* Parties Card */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Project Parties</h3>

            {/* Student */}
            <div className="flex items-center space-x-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <UserAvatar
                src={project.student?.avatarUrl}
                name={project.student?.name}
                className="w-10 h-10 rounded-full text-xs"
              />
              <div className="truncate">
                <span className="text-[10px] text-muted uppercase font-bold block">Student Freelancer</span>
                <span className="font-bold text-xs text-foreground block truncate">{project.student?.name}</span>
                <span className="text-[10px] text-muted-foreground block truncate">{project.student?.university}</span>
              </div>
            </div>

            {/* Client */}
            <div className="flex items-center space-x-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
              <UserAvatar
                src={project.client?.avatarUrl}
                name={project.client?.name}
                className="w-10 h-10 rounded-full text-xs"
              />
              <div className="truncate">
                <span className="text-[10px] text-muted uppercase font-bold block">Campus Client</span>
                <span className="font-bold text-xs text-foreground block truncate">{project.client?.name}</span>
                <span className="text-[10px] text-muted-foreground block truncate">{project.client?.department}</span>
              </div>
            </div>
          </div>

          {/* Work Agreement Card */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Formal Scope of Work</h3>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-2xl border border-slate-100">
              {project.agreement?.scopeOfWork || project.description}
            </p>
            <div className="pt-2 text-[11px] text-muted flex justify-between">
              <span>Agreed Budget:</span>
              <span className="font-bold text-foreground">{formatCurrency(project.agreedBudget)}</span>
            </div>
            <div className="text-[11px] text-muted flex justify-between">
              <span>Delivery Target:</span>
              <span className="font-bold text-foreground">{formatDate(project.deadline)}</span>
            </div>
          </div>

          {/* Escrow & Payment Gate Card */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            {(() => {
              const hasCapturedEscrow = Boolean(
                project.transactions?.some((tx) => tx.type === 'ESCROW_FUND' && tx.status === 'CAPTURED')
              );
              const recordStatus = project.paymentRecord?.status;
              const escrowStatusLabel =
                recordStatus === 'PAID'
                  ? 'PAID'
                  : recordStatus === 'REFUNDED'
                  ? 'REFUNDED'
                  : hasCapturedEscrow
                  ? 'FUNDED (HELD)'
                  : 'UNFUNDED';

              return (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted flex items-center space-x-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-primary" />
                      <span>Escrow & Payment Gate</span>
                    </h3>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        recordStatus === 'PAID'
                          ? 'bg-green-100 text-green-800'
                          : recordStatus === 'REFUNDED'
                          ? 'bg-red-100 text-red-800'
                          : hasCapturedEscrow
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {escrowStatusLabel}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">Escrow Amount:</span>
                      <span className="font-extrabold text-foreground">
                        {formatCurrency(project.paymentRecord?.amount ?? project.agreedBudget)}
                      </span>
                    </div>
                    {project.paymentRecord?.notes && (
                      <p className="text-[11px] text-muted leading-relaxed">{project.paymentRecord.notes}</p>
                    )}
                    {!hasCapturedEscrow && recordStatus !== 'PAID' && (
                      <p className="text-[11px] font-medium text-amber-700 leading-relaxed">
                        Escrow is unfunded. Complete payment through Razorpay before releasing funds.
                      </p>
                    )}
                  </div>

                  {isClient && (
                    <div className="flex flex-col gap-2">
                      {!hasCapturedEscrow && recordStatus !== 'PAID' && (
                        <button
                          onClick={() => setShowGatewayModal(true)}
                          disabled={paymentBusy}
                          className="w-full py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all disabled:opacity-60"
                        >
                          Pay Escrow via Razorpay ({formatCurrency(project.agreedBudget)})
                        </button>
                      )}
                      {hasCapturedEscrow && recordStatus === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handlePaymentAction('RELEASE')}
                            disabled={paymentBusy}
                            className="w-full py-2.5 rounded-xl text-xs font-bold bg-success text-white hover:bg-green-700 shadow-sm transition-all disabled:opacity-60"
                          >
                            {paymentBusy ? 'Processing...' : 'Release Payment to Freelancer'}
                          </button>
                          <button
                            onClick={() => handlePaymentAction('REFUND')}
                            disabled={paymentBusy}
                            className="w-full py-2 rounded-xl text-xs font-semibold text-error border border-red-200 hover:bg-red-50 transition-colors disabled:opacity-60"
                          >
                            Refund Escrow via Razorpay
                          </button>
                        </>
                      )}
                      <Link
                        href="/payments"
                        className="text-center text-[11px] font-semibold text-primary hover:underline pt-1"
                      >
                        Open Payments & Receipts →
                      </Link>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Modal: Submit Delivery */}
      {showDeliveryModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-soft-lg border border-border space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Submit Deliverable</h3>
              <button onClick={() => setShowDeliveryModal(false)} className="text-muted hover:text-foreground">✕</button>
            </div>

            <form onSubmit={handleSubmitDelivery} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Assign to Milestone (Optional)
                </label>
                <select
                  value={selectedMilestoneId}
                  onChange={(e) => setSelectedMilestoneId(e.target.value)}
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground bg-white"
                >
                  <option value="">General Project Submission</option>
                  {project.milestones?.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({formatCurrency(m.amount)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Submission Description *
                </label>
                <textarea
                  value={deliveryDesc}
                  onChange={(e) => setDeliveryDesc(e.target.value)}
                  rows={4}
                  required
                  placeholder="Detail what was built, testing performed, and any review instructions..."
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground leading-relaxed"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  File URL or Repository Link *
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={deliveryFileUrl}
                    onChange={(e) => setDeliveryFileUrl(e.target.value)}
                    required
                    placeholder="https://github.com/... or upload a file below"
                    className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                  />
                  <label className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg border border-border bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-foreground cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-primary" />
                    <span>{uploadingDeliveryFile ? 'Uploading file...' : 'Or upload deliverable file (max 25MB)'}</span>
                    <input type="file" onChange={handleUploadDeliverableFile} disabled={uploadingDeliveryFile} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  File Name Label
                </label>
                <input
                  type="text"
                  value={deliveryFileName}
                  onChange={(e) => setDeliveryFileName(e.target.value)}
                  placeholder="e.g. event-fest-website-v1.zip"
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowDeliveryModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingDelivery}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
                >
                  {submittingDelivery ? 'Uploading...' : 'Submit Work'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Milestone */}
      {showMilestoneModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-soft-lg border border-border space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Add Project Milestone</h3>
              <button onClick={() => setShowMilestoneModal(false)} className="text-muted hover:text-foreground">✕</button>
            </div>

            <form onSubmit={handleAddMilestone} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">Milestone Title *</label>
                <input
                  type="text"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  required
                  placeholder="e.g. API Integration & Testing"
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">Description *</label>
                <textarea
                  value={milestoneDesc}
                  onChange={(e) => setMilestoneDesc(e.target.value)}
                  rows={3}
                  required
                  placeholder="Describe deliverables expected for this milestone..."
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Due Date *</label>
                  <input
                    type="date"
                    value={milestoneDueDate}
                    onChange={(e) => setMilestoneDueDate(e.target.value)}
                    required
                    className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={milestoneAmount}
                    onChange={(e) => setMilestoneAmount(e.target.value)}
                    required
                    placeholder="1000"
                    className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowMilestoneModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMilestone}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
                >
                  {submittingMilestone ? 'Adding...' : 'Add Milestone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Leave 5-Star Review */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-soft-lg border border-border space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-foreground">Client Review & Rating</h3>
              <button onClick={() => setShowReviewModal(false)} className="text-muted hover:text-foreground">✕</button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-2">
                  Rating (1 to 5 Stars)
                </label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setReviewRating(star)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= reviewRating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-foreground ml-2">
                    {reviewRating} out of 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Written Review *
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                  required
                  placeholder="Share your experience working with this student freelancer, quality of deliverables, and communication..."
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground leading-relaxed"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
                >
                  {submittingReview ? 'Publishing...' : 'Publish Verified Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {user && (
        <PaymentGatewayModal
          open={showGatewayModal}
          onClose={() => setShowGatewayModal(false)}
          userId={user.id}
          userName={user.name}
          userEmail={user.email}
          projectId={project.id}
          payeeName={project.student?.name || 'Student Freelancer'}
          amount={project.agreedBudget}
          purpose="ESCROW_FUND"
          description={`Escrow funding for "${project.title}"`}
          onSuccess={() => {
            setSuccessMsg('Escrow funded and verified via Payment Gateway.');
            fetchProject();
          }}
        />
      )}
    </div>
  );
}
