'use client';

import React, { useEffect, useMemo, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Star,
  MessageSquareQuote,
  CheckCircle2,
  Search,
  Send,
  Sparkles,
  UserCheck,
  Briefcase,
  Award,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatDate, formatRelativeTime, getInitials } from '@/lib/utils';

const RATING_LABELS = {
  1: 'Needs Improvement',
  2: 'Below Expectations',
  3: 'Good Work',
  4: 'Very Satisfied',
  5: 'Outstanding Experience',
};

function ReviewsContent() {
  const { user, activeRole, switchActiveRole } = useAuth();
  const searchParams = useSearchParams();
  const preselectedFreelancerId = searchParams?.get('freelancer') || '';

  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    totalReviews: 0,
    averageRating: 0,
    fiveStarCount: 0,
    breakdown: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })),
  });
  const [freelancers, setFreelancers] = useState([]);
  const [clientProjects, setClientProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reviewMode, setReviewMode] = useState('FREELANCER');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedFreelancerId, setSelectedFreelancerId] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState('ALL');

  const loadReviewsData = async () => {
    setLoading(true);
    try {
      const [reviewsRes, freelancersRes] = await Promise.all([
        fetch('/api/reviews', { cache: 'no-store' }),
        fetch('/api/profile?list=true', { cache: 'no-store' }),
      ]);

      const reviewsJson = await reviewsRes.json();
      if (reviewsJson.success && reviewsJson.data) {
        setReviews(reviewsJson.data.reviews || []);
        if (reviewsJson.data.stats) setStats(reviewsJson.data.stats);
      }

      const freelancersJson = await freelancersRes.json();
      if (freelancersJson.success && Array.isArray(freelancersJson.data?.freelancers)) {
        setFreelancers(freelancersJson.data.freelancers);
      }
    } catch (err) {
      console.error('Failed to load reviews page data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadClientProjects = async (userId) => {
    try {
      const res = await fetch(`/api/projects?role=CLIENT&userId=${encodeURIComponent(userId)}`, {
        headers: { 'x-user-id': userId },
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && Array.isArray(json.data?.projects)) {
        const unreviewed = json.data.projects.filter(
          (proj) => !proj.reviews?.some((rev) => rev.reviewerId === userId)
        );
        setClientProjects(unreviewed);
        if (unreviewed.length > 0 && !preselectedFreelancerId) {
          setSelectedProjectId(unreviewed[0].id);
          setReviewMode('PROJECT');
        }
      }
    } catch (err) {
      console.error('Failed to load client projects:', err);
    }
  };

  useEffect(() => {
    loadReviewsData();
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadClientProjects(user.id);
    } else {
      setClientProjects([]);
      setReviewMode('FREELANCER');
    }
  }, [user?.id]);

  const reviewableFreelancers = useMemo(
    () => freelancers.filter((f) => (f.userId || f.user?.id) && (f.userId || f.user?.id) !== user?.id),
    [freelancers, user?.id]
  );

  useEffect(() => {
    if (reviewableFreelancers.length === 0) {
      setSelectedFreelancerId('');
      return;
    }

    if (
      preselectedFreelancerId &&
      reviewableFreelancers.some((f) => (f.userId || f.user?.id) === preselectedFreelancerId)
    ) {
      setSelectedFreelancerId(preselectedFreelancerId);
      setReviewMode('FREELANCER');
      return;
    }

    if (
      !selectedFreelancerId ||
      !reviewableFreelancers.some((f) => (f.userId || f.user?.id) === selectedFreelancerId)
    ) {
      const firstId = reviewableFreelancers[0].userId || reviewableFreelancers[0].user?.id || '';
      setSelectedFreelancerId(firstId);
    }
  }, [reviewableFreelancers, preselectedFreelancerId, selectedFreelancerId]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((rev) => {
      if (ratingFilter === '5' && rev.rating !== 5) return false;
      if (ratingFilter === '4' && rev.rating !== 4) return false;
      if (ratingFilter === 'LOW' && rev.rating > 3) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        rev.comment.toLowerCase().includes(q) ||
        rev.reviewer?.name?.toLowerCase().includes(q) ||
        rev.targetUser?.name?.toLowerCase().includes(q) ||
        rev.project?.title?.toLowerCase().includes(q)
      );
    });
  }, [reviews, ratingFilter, searchQuery]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setFeedback(null);

    if (reviewMode === 'PROJECT' && !selectedProjectId) {
      setFeedback({ type: 'error', message: 'Please select a project to review.' });
      return;
    }

    if (reviewMode === 'FREELANCER' && !selectedFreelancerId) {
      setFeedback({ type: 'error', message: 'Please select a campus freelancer to review.' });
      return;
    }

    if (comment.trim().length < 5) {
      setFeedback({ type: 'error', message: 'Please write at least 5 characters in your review.' });
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        reviewMode === 'PROJECT'
          ? { projectId: selectedProjectId, rating, comment: comment.trim() }
          : { targetUserId: selectedFreelancerId, rating, comment: comment.trim() };

      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        setFeedback({ type: 'error', message: json.error || 'Could not submit your review.' });
        return;
      }

      setComment('');
      setRating(5);
      setFeedback({ type: 'success', message: 'Thank you! Your review has been published to CampusCraft.' });
      await Promise.all([loadReviewsData(), loadClientProjects(user.id)]);
    } catch {
      setFeedback({ type: 'error', message: 'Network error while submitting review. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const activeStar = hoverRating || rating;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary/20 text-xs font-semibold text-primary">
            <Award className="w-3.5 h-3.5" />
            <span>Client Feedback & Campus Reputation</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            Client Reviews & Ratings
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Read verified reviews from university clients and share transparent feedback for campus freelancers you have collaborated with.
          </p>
        </div>

        <a
          href="#write-review"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-hover shadow-sm transition-all self-start md:self-auto"
        >
          <Star className="w-4 h-4 fill-white" />
          <span>Write a Review</span>
        </a>
      </div>

      {/* Overview Stats + Submit Review Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Rating Breakdown Card */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-border shadow-soft space-y-6">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-border">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-muted block">
                Overall Platform Score
              </span>
              <div className="flex items-baseline gap-2.5 mt-1">
                <span className="text-5xl font-extrabold text-foreground tracking-tight">
                  {stats.totalReviews > 0 ? stats.averageRating.toFixed(1) : '0.0'}
                </span>
                <span className="text-sm font-medium text-muted">/ 5.0</span>
              </div>
              <div className="flex items-center gap-1 mt-2 text-amber-500">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(stats.averageRating)
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
                <span className="text-xs text-muted font-medium ml-1.5">
                  ({stats.totalReviews} {stats.totalReviews === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            </div>

            <div className="text-right">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-green-50 border border-green-200 text-green-700 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{stats.fiveStarCount} Five-Star</span>
              </div>
              <p className="text-[11px] text-muted mt-2">Verified client feedback</p>
            </div>
          </div>

          <div className="space-y-3">
            {stats.breakdown.map((row) => {
              const pct = stats.totalReviews > 0 ? Math.round((row.count / stats.totalReviews) * 100) : 0;
              return (
                <div key={row.stars} className="flex items-center gap-3 text-xs">
                  <span className="w-10 font-semibold text-foreground flex items-center gap-1">
                    {row.stars} <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-primary transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-12 text-right font-medium text-muted">
                    {row.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Client Write Review Card */}
        <div
          id="write-review"
          className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-7 border border-border shadow-soft relative overflow-hidden"
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-amber-400 to-secondary" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <MessageSquareQuote className="w-5 h-5 text-primary" />
                <span>Add a Client Review</span>
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Rate delivery quality, communication, and professionalism.
              </p>
            </div>
          </div>

          {user && user.role === 'STUDENT' ? (
            <div className="rounded-2xl bg-slate-50 border border-border p-6 text-center space-y-3">
              <div className="w-11 h-11 rounded-2xl bg-primary-50 text-primary flex items-center justify-center mx-auto">
                <Briefcase className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Client Accounts Submit Student Reviews</h3>
              <p className="text-xs text-muted max-w-md mx-auto">
                You are signed in as a <strong>Student Freelancer</strong>. Client hirers submit ratings on completed gigs and deliveries, which update your verified freelancer score below.
              </p>
              <Link
                href={`/freelancers/${user.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
              >
                <span>View My Public Reviews</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : !user ? (
            <div className="rounded-2xl bg-slate-50 border border-border p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-primary-50 text-primary flex items-center justify-center mx-auto">
                <UserCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-foreground">Sign in as a Client to Leave a Review</h3>
                <p className="text-xs text-muted max-w-md mx-auto">
                  Verified accounts help keep CampusCraft ratings authentic. Sign in to review your hired student freelancer or completed project.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3">
                <Link
                  href="/sign-in"
                  className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/sign-up"
                  className="px-4 py-2 rounded-xl border border-border text-foreground text-xs font-semibold hover:bg-slate-100 transition-colors"
                >
                  Create Client Account
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitReview} className="space-y-5">
              {/* Review Mode Switcher */}
              {clientProjects.length > 0 && (
                <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-border">
                  <button
                    type="button"
                    onClick={() => setReviewMode('PROJECT')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      reviewMode === 'PROJECT'
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-muted hover:text-foreground'
                    }`}
                  >
                    By Completed/Active Project ({clientProjects.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewMode('FREELANCER')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      reviewMode === 'FREELANCER'
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-muted hover:text-foreground'
                    }`}
                  >
                    By Freelancer
                  </button>
                </div>
              )}

              {/* Target Selector */}
              {reviewMode === 'PROJECT' && clientProjects.length > 0 ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground">
                    Select Project to Review
                  </label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    className="w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {clientProjects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.title} — Freelancer: {proj.student?.name} ({proj.status})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-foreground">
                    Select Student Freelancer
                  </label>
                  {reviewableFreelancers.length === 0 ? (
                    <div className="rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-xs text-muted">
                      No other student freelancer profiles are available to review right now.
                    </div>
                  ) : (
                    <select
                      value={selectedFreelancerId}
                      onChange={(e) => setSelectedFreelancerId(e.target.value)}
                      className="w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                      required
                    >
                      <option value="">Choose a campus freelancer...</option>
                      {reviewableFreelancers.map((freelancer) => {
                        const uid = freelancer.userId || freelancer.user?.id;
                        const name = freelancer.user?.name || 'Campus Freelancer';
                        const subtitle =
                          freelancer.headline ||
                          freelancer.user?.department ||
                          freelancer.user?.university ||
                          '';
                        return (
                          <option key={uid} value={uid}>
                            {name}
                            {subtitle ? ` — ${subtitle}` : ''}
                            {freelancer.user?.isCampusVerified ? ' (Verified)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
              )}

              {/* Interactive Star Rating */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">Your Rating</label>
                  <span className="text-xs font-semibold text-primary">
                    {activeStar}★ — {RATING_LABELS[activeStar]}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                      className="p-2 rounded-xl border border-border bg-slate-50 hover:border-amber-400 transition-transform hover:scale-105"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          star <= activeStar
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Comment */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Review Comment
                  </label>
                  <span className="text-[11px] text-muted">{comment.trim().length} / 500</span>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, 500))}
                  rows={3}
                  placeholder="Share how the freelancer performed, communication speed, and quality of deliverables..."
                  className="w-full rounded-xl border border-border bg-slate-50 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30"
                  required
                />
              </div>

              {feedback && (
                <div
                  className={`flex items-start gap-2 rounded-xl p-3 text-xs font-medium border ${
                    feedback.type === 'success'
                      ? 'bg-green-50 border-green-200 text-green-700'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {feedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-muted">
                  Posting as <strong className="text-foreground">{user.name}</strong>
                </span>
                <button
                  type="submit"
                  disabled={submitting || (reviewMode === 'FREELANCER' && reviewableFreelancers.length === 0)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover disabled:opacity-60 shadow-sm transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Publishing...' : 'Publish Review'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Filter Bar & Reviews Grid */}
      <div className="space-y-6">
        <div className="bg-white rounded-2xl p-4 border border-border shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reviews by freelancer, client, project title, or keyword..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-border bg-slate-50 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: 'All Ratings' },
              { id: '5', label: '5★ Only' },
              { id: '4', label: '4★ Only' },
              { id: 'LOW', label: '3★ & Below' },
            ].map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setRatingFilter(filter.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  ratingFilter === filter.id
                    ? 'bg-primary text-white border-primary shadow-sm'
                    : 'bg-slate-50 text-muted border-border hover:text-foreground'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((skeleton) => (
              <div key={skeleton} className="h-44 rounded-3xl bg-white border border-border animate-pulse" />
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-white rounded-3xl border border-border p-12 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-primary mx-auto" />
            <h3 className="text-base font-bold text-foreground">No reviews match your filter yet</h3>
            <p className="text-xs text-muted max-w-md mx-auto">
              Be the first client to share feedback on a CampusCraft freelancer using the form above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredReviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white rounded-3xl p-6 border border-border shadow-soft card-hover-lift flex flex-col justify-between space-y-4 relative overflow-hidden"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                        {rev.reviewer?.avatarUrl ? (
                          <img
                            src={rev.reviewer.avatarUrl}
                            alt={rev.reviewer.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          getInitials(rev.reviewer?.name || 'CL')
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">
                          {rev.reviewer?.name || 'Campus Client'}
                        </p>
                        <p className="text-[11px] text-muted truncate">
                          {rev.reviewer?.university || 'Lovely Professional University'} • {formatRelativeTime(rev.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-600 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      <span className="text-xs font-bold">{rev.rating}.0</span>
                    </div>
                  </div>

                  <p className="text-sm text-foreground leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>

                <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-muted">For:</span>
                    <Link
                      href={`/freelancers/${rev.targetUser?.id}`}
                      className="font-bold text-primary hover:underline inline-flex items-center gap-1 truncate"
                    >
                      <span>{rev.targetUser?.name}</span>
                      <ArrowRight className="w-3 h-3 shrink-0" />
                    </Link>
                  </div>

                  {rev.project?.title ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{rev.project.title}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-border text-muted text-[11px] font-medium">
                      <span>Direct Client Review • {formatDate(rev.createdAt)}</span>
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-16 text-center text-sm text-muted">Loading reviews...</div>}>
      <ReviewsContent />
    </Suspense>
  );
}
