'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Star,
  MapPin,
  Globe,
  Github,
  Linkedin,
  
  
  ChevronLeft,
  ExternalLink,
  MessageSquare,
  
  
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import UserAvatar from '@/components/UserAvatar';

export default function PublicStudentProfilePage() {
  const params = useParams();
  const userId = params?.id;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch(`/api/profile/${userId}`);
        const data = await res.json();
        if (data.success && data.data?.profile) {
          setProfile(data.data.profile);
        } else {
          setError(data.error || 'Profile not found');
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (userId) loadProfile();
  }, [userId]);

  if (loading) {
    return <div className="max-w-4xl mx-auto py-20 text-center text-muted">Loading student profile...</div>;
  }

  if (error || !profile) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4">
        <h2 className="text-lg font-bold text-foreground">Profile Not Found</h2>
        <p className="text-xs text-muted">{error || 'Could not locate this student.'}</p>
        <Link href="/freelancers" className="text-xs font-bold text-primary hover:underline">
          ← Back to Freelancers
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Breadcrumb */}
      <Link
        href="/freelancers"
        className="inline-flex items-center space-x-1 text-xs font-semibold text-muted hover:text-primary transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Freelancers</span>
      </Link>

      {/* Header Profile Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft flex flex-col md:flex-row items-start justify-between gap-6">
        <div className="flex items-start space-x-5">
          <UserAvatar
            src={profile.user?.avatarUrl}
            name={profile.user?.name}
            className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl border-4 border-primary-50 shadow-sm text-2xl"
          />

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-foreground">{profile.user?.name}</h1>
              {profile.user?.isCampusVerified && (
                <span className="inline-flex items-center text-xs font-bold text-success bg-green-50 px-2 py-0.5 rounded-full border border-green-200">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Campus Verified
                </span>
              )}
            </div>

            <p className="text-sm font-semibold text-primary">{profile.headline || 'Student Freelancer'}</p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
              <span>{profile.user?.university}</span>
              {profile.user?.department && (
                <>
                  <span>•</span>
                  <span>{profile.user.department}</span>
                </>
              )}
              {profile.location && (
                <>
                  <span>•</span>
                  <span className="flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-muted" />
                    <span>{profile.location}</span>
                  </span>
                </>
              )}
            </div>

            {/* Social Links */}
            <div className="flex items-center space-x-3 pt-2 text-muted">
              {profile.githubUrl && (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground transition-colors"
                  title="GitHub Profile"
                >
                  <Github className="w-4 h-4" />
                </a>
              )}
              {profile.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                  title="LinkedIn Profile"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
              {profile.portfolioWebsite && (
                <a
                  href={profile.portfolioWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                  title="Portfolio Website"
                >
                  <Globe className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats Column */}
        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 min-w-[200px] space-y-3 self-stretch md:self-auto">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">Availability</span>
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                profile.availability === 'AVAILABLE'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {profile.availability}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">Hourly Rate</span>
            <span className="font-extrabold text-foreground">
              {profile.hourlyRate ? `${formatCurrency(profile.hourlyRate)}/hr` : 'Negotiable'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">Completed Gigs</span>
            <span className="font-extrabold text-foreground">
              {profile.completedProjectsCount} projects
            </span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">Rating</span>
            <span className="font-extrabold text-amber-600 flex items-center space-x-1">
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>{profile.averageRating > 0 ? profile.averageRating.toFixed(1) : 'New'}</span>
            </span>
          </div>

          <Link
            href={`/messages?userId=${profile.userId}`}
            className="w-full inline-flex items-center justify-center space-x-2 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all mt-2"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Send Message</span>
          </Link>
        </div>
      </div>

      {/* Bio Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">About Me</h2>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {profile.bio || 'Passionate student freelancer ready to deliver high quality campus projects.'}
        </p>
      </div>

      {/* Skills & Proficiencies */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
          Skills & Proficiencies
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {profile.skills?.map((sk) => (
            <div
              key={sk.id}
              className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1"
            >
              <span className="font-bold text-xs text-foreground block truncate">
                {sk.skill.name}
              </span>
              <span className="text-[10px] font-semibold text-primary uppercase tracking-wider block">
                {sk.proficiency}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Portfolio Showcase */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
            Portfolio Projects ({profile.portfolioItems?.length || 0})
          </h2>
        </div>

        {profile.portfolioItems?.length === 0 ? (
          <p className="text-xs text-muted">No portfolio projects uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profile.portfolioItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-border overflow-hidden bg-slate-50/50 flex flex-col justify-between"
              >
                {item.imageUrl && (
                  <div className="h-40 w-full overflow-hidden bg-slate-200">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover hover:scale-105 transition-transform"
                    />
                  </div>
                )}
                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-sm text-foreground">{item.title}</h3>
                  <p className="text-xs text-muted leading-relaxed line-clamp-3">
                    {item.description}
                  </p>
                  <div className="pt-2 text-[10px] font-semibold text-primary">
                    Tech: {item.technologies}
                  </div>
                </div>

                {(item.projectUrl || item.githubUrl) && (
                  <div className="p-4 bg-white border-t border-border flex items-center space-x-3 text-xs">
                    {item.projectUrl && (
                      <a
                        href={item.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold text-primary hover:underline inline-flex items-center space-x-1"
                      >
                        <span>Live Preview</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {item.githubUrl && (
                      <a
                        href={item.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-muted hover:text-foreground inline-flex items-center space-x-1"
                      >
                        <span>Code</span>
                        <Github className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Client Reviews Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
            Client Feedback & Verified Reviews ({profile.reviews?.length || 0})
          </h2>
          <Link
            href={`/reviews?freelancer=${profile.userId}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <Star className="w-3.5 h-3.5 fill-primary" />
            <span>Write a Review for {profile.user?.name?.split(' ')[0]}</span>
          </Link>
        </div>

        {profile.reviews?.length === 0 ? (
          <p className="text-xs text-muted">No client reviews submitted yet.</p>
        ) : (
          <div className="space-y-4">
            {profile.reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <UserAvatar
                      src={rev.reviewer?.avatarUrl}
                      name={rev.reviewer?.name}
                      className="w-10 h-10 rounded-full text-xs"
                    />
                    <div>
                      <span className="font-bold text-xs text-foreground block">
                        {rev.reviewer?.name}
                      </span>
                      <span className="text-[10px] text-muted block">
                        {rev.reviewer?.university} • {formatDate(rev.createdAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 text-amber-500">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-500" />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed italic">
                  "{rev.comment}"
                </p>

                {rev.project?.title && (
                  <span className="text-[10px] font-semibold text-primary block">
                    Project: {rev.project.title}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
