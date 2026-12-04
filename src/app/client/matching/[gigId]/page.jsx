'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  
  Star,
  ExternalLink,
  ChevronLeft,
  
  Send,
  AlertCircle,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import UserAvatar from '@/components/UserAvatar';

export default function TalentMatchingPage() {
  const params = useParams();
  const gigId = (params?.id || params?.gigId);
  const { user } = useAuth();

  const [gig, setGig] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeUnavailable, setIncludeUnavailable] = useState(false);
  const [invited, setInvited] = useState({});
  const [inviting, setInviting] = useState({});
  const [error, setError] = useState('');

  const fetchMatches = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch Gig details
      const gigRes = await fetch(`/api/gigs/${gigId}`);
      const gigData = await gigRes.json();
      if (!gigRes.ok || !gigData.success || !gigData.data?.gig) {
        throw new Error(gigData.error || 'Could not load this gig.');
      }
      setGig(gigData.data.gig);

      // 2. Run Matching Engine
      const matchRes = await fetch(
        `/api/matching/${gigId}?includeUnavailable=${includeUnavailable}`
      );
      const matchData = await matchRes.json();
      if (!matchRes.ok || !matchData.success) throw new Error(matchData.error || 'Could not find student matches.');
      setRecommendations(matchData.data.recommendations || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find student matches.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (gigId) fetchMatches();
  }, [gigId, includeUnavailable]);

  const handleInvite = async (studentId, studentName) => {
    if (!user) {
      setError('Sign in to invite a student to apply.');
      return;
    }
    setInviting((prev) => ({ ...prev, [studentId]: true }));
    setError('');
    try {
      const conversationResponse = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({ recipientId: studentId, gigId }),
      });
      const conversationResult = await conversationResponse.json();
      if (!conversationResponse.ok || !conversationResult.success) {
        throw new Error(conversationResult.error || 'Could not start a conversation with this student.');
      }

      const messageResponse = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({
          conversationId: conversationResult.data.conversation.id,
          receiverId: studentId,
          content: `Hi ${studentName}, I found your profile while matching students for “${gig?.title}”. I’d like to invite you to apply. You can view the gig here: ${window.location.origin}/gigs/${gigId}`,
        }),
      });
      const messageResult = await messageResponse.json();
      if (!messageResponse.ok || !messageResult.success) {
        throw new Error(messageResult.error || 'Could not send the invitation.');
      }
      setInvited((prev) => ({ ...prev, [studentId]: true }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the invitation.');
    } finally {
      setInviting((prev) => ({ ...prev, [studentId]: false }));
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button */}
      <Link
        href={gig ? `/gigs/${gig.id}` : '/gigs'}
        className="inline-flex items-center space-x-1 text-xs font-semibold text-muted hover:text-primary transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Gig Details</span>
      </Link>

      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-primary-900 via-primary-800 to-secondary-900 rounded-3xl p-6 sm:p-8 text-white shadow-soft-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-white/90">
              <Sparkles className="w-3.5 h-3.5 text-secondary-300" />
              <span>Smart Campus Talent Matching Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Talent Matches for "{gig?.title || 'Campus Gig'}"
            </h1>
            <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
              Weighted formula: 70% Skill Overlap + 20% Availability + 10% Experience Level. Ranked in real time against active student accounts.
            </p>
          </div>

          <div className="flex items-center bg-white/10 backdrop-blur-md px-3 py-2 rounded-xl text-xs space-x-2">
            <input
              type="checkbox"
              id="unavailableToggle"
              checked={includeUnavailable}
              onChange={(e) => setIncludeUnavailable(e.target.checked)}
              className="rounded text-primary focus:ring-primary h-4 w-4"
            />
            <label htmlFor="unavailableToggle" className="cursor-pointer font-medium text-white">
              Include busy/unavailable
            </label>
          </div>
        </div>

        {/* Required skills tags */}
        {gig?.skills && (
          <div className="pt-2 flex flex-wrap items-center gap-1.5 border-t border-white/10">
            <span className="text-[11px] text-white/70 mr-1 font-semibold">Required Skills:</span>
            {gig.skills.map((sk) => (
              <span
                key={sk.id}
                className="text-xs px-2.5 py-0.5 rounded-full bg-white/20 text-white font-medium"
              >
                {sk.skill.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Recommendations List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-6 border border-border h-48 animate-pulse" />
          ))}
        </div>
      ) : recommendations.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-border space-y-3">
          <AlertCircle className="w-10 h-10 text-muted mx-auto" />
          <h3 className="font-bold text-base text-foreground">No matches found</h3>
          <p className="text-xs text-muted max-w-md mx-auto">
            There are no other active student accounts to match yet. Student accounts will appear here automatically; adding skills and profile details helps improve their match scores.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-muted px-1">
            <span>Found {recommendations.length} recommended student candidates</span>
            <span>Sorted by highest matching score</span>
          </div>

          <div className="space-y-4">
            {recommendations.map((rec) => (
              <div
                key={rec.studentId}
                className="bg-white rounded-3xl p-6 sm:p-7 border border-border shadow-soft hover:shadow-soft-lg transition-all space-y-5"
              >
                {/* Top Section: Avatar, Name, Score Badge */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <UserAvatar
                      src={rec.avatarUrl}
                      name={rec.studentName}
                      className="w-14 h-14 rounded-2xl border-2 border-primary-100 text-base"
                    />
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-bold text-base text-foreground">{rec.studentName}</h3>
                        {rec.isCampusVerified && <CheckCircle2 className="w-4 h-4 text-success" />}
                      </div>
                      <p className="text-xs text-primary font-medium">{rec.headline}</p>
                      <div className="flex items-center space-x-3 text-[11px] text-muted">
                        <span>{rec.university}</span>
                        <span>•</span>
                        <span className="flex items-center space-x-1">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                          <span className="font-bold text-foreground">
                            {rec.averageRating > 0 ? rec.averageRating.toFixed(1) : 'New'}
                          </span>
                          <span>({rec.completedProjectsCount} projects completed)</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Matching Percentage Badge */}
                  <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between bg-slate-50 sm:bg-transparent p-3 sm:p-0 rounded-xl sm:rounded-none">
                    <div className="flex items-center space-x-2">
                      <div className="text-right">
                        <span className="text-[10px] text-muted block uppercase tracking-wider font-bold">
                          Fit Score
                        </span>
                        <div
                          className={`text-2xl sm:text-3xl font-black ${
                            rec.finalScore >= 80
                              ? 'text-success'
                              : rec.finalScore >= 60
                              ? 'text-primary'
                              : 'text-amber-600'
                          }`}
                        >
                          {rec.finalScore}%
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                        rec.availability === 'AVAILABLE'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rec.availability}
                    </span>
                  </div>
                </div>

                {/* Recommendation Reason Callout */}
                <div className="p-3.5 rounded-2xl bg-primary-50/50 border border-primary-100/70 text-xs text-primary-900 leading-relaxed">
                  <span className="font-bold">Match Rationale: </span>
                  {rec.recommendationReason}
                </div>

                {/* Skills Analysis: Matched vs Missing */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                    <span className="text-[10px] font-bold text-success uppercase tracking-wider flex items-center space-x-1">
                      <CheckCircle2 className="w-3 h-3 text-success" />
                      <span>Matched Skills ({rec.matchedSkills.length})</span>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {rec.matchedSkills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded-md bg-green-100 text-green-800 font-semibold text-[11px]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                    <span className="text-[10px] font-bold text-muted uppercase tracking-wider flex items-center space-x-1">
                      <XCircle className="w-3 h-3 text-muted" />
                      <span>Missing Skills ({rec.missingSkills.length})</span>
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {rec.missingSkills.length === 0 ? (
                        <span className="text-slate-400 text-[11px] italic">None (100% matched)</span>
                      ) : (
                        rec.missingSkills.map((sk) => (
                          <span
                            key={sk}
                            className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-medium text-[11px]"
                          >
                            {sk}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Portfolio Preview */}
                {rec.portfolioPreview?.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">
                      Portfolio Showcase
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {rec.portfolioPreview.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-xl border border-border bg-white flex items-center justify-between text-xs"
                        >
                          <div className="truncate mr-2">
                            <span className="font-semibold text-foreground block truncate">
                              {item.title}
                            </span>
                            <span className="text-[10px] text-muted truncate block">
                              {item.description}
                            </span>
                          </div>
                          {item.projectUrl && (
                            <a
                              href={item.projectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:text-primary-hover flex-shrink-0"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="pt-4 border-t border-border flex items-center justify-between">
                  <span className="text-xs text-muted font-medium">
                    Rate: {rec.hourlyRate ? `${formatCurrency(rec.hourlyRate)}/hr` : 'Negotiable'}
                  </span>
                  <div className="flex items-center space-x-3">
                    {rec.hasProfile && <Link
                      href={`/freelancers/${rec.studentId}`}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-foreground bg-slate-100 hover:bg-slate-200 transition-colors"
                    >
                      View Profile
                    </Link>}
                    <button
                      onClick={() => handleInvite(rec.studentId, rec.studentName)}
                      disabled={invited[rec.studentId] || inviting[rec.studentId]}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                        invited[rec.studentId]
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-primary text-white hover:bg-primary-hover shadow-sm'
                      }`}
                    >
                      {invited[rec.studentId] ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Invitation Sent</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>{inviting[rec.studentId] ? 'Sending…' : 'Invite to Apply'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
