'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  
  CheckCircle2,
  Star,
  Sparkles,
  
  ChevronRight,
  
} from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';

export default function FreelancersPage() {
  const [freelancers, setFreelancers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [skill, setSkill] = useState('ALL');
  const [availability, setAvailability] = useState('ALL');

  const popularSkills = [
    'ALL',
    'React',
    'HTML',
    'CSS',
    'JavaScript',
    'TypeScript',
    'Figma',
    'Flutter',
    'Python',
    'Tailwind CSS',
  ];

  const fetchFreelancers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('list', 'true');
      if (search) params.set('search', search);
      if (skill !== 'ALL') params.set('skill', skill);
      if (availability !== 'ALL') params.set('availability', availability);

      const res = await fetch(`/api/profile?${params.toString()}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.freelancers)) {
        setFreelancers(data.data.freelancers);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFreelancers();
  }, [skill, availability]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchFreelancers();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-primary-50 text-xs font-semibold text-primary mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Campus Talent Pool</span>
          </div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
            Discover Student Freelancers
          </h1>
          <p className="text-sm text-muted mt-1">
            Browse verified students with proven skills in software, design, marketing, and media.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-border shadow-soft space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search freelancers by student name, headline, or keywords..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
          >
            Find Talent
          </button>
        </form>

        <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-border">
          <div className="flex items-center flex-wrap gap-1.5 overflow-x-auto py-1">
            {popularSkills.map((sk) => (
              <button
                key={sk}
                onClick={() => setSkill(sk)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  skill === sk
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-slate-100 text-muted hover:text-foreground'
                }`}
              >
                {sk}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 text-xs">
            <span className="text-muted">Availability:</span>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="bg-slate-100 text-xs font-semibold text-foreground px-2.5 py-1 rounded-lg focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="BUSY">Busy</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-6 border border-border h-64 animate-pulse" />
          ))}
        </div>
      ) : freelancers.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-border max-w-md mx-auto space-y-3">
          <p className="text-sm text-muted">No student freelancers found matching your criteria.</p>
          <button
            onClick={() => {
              setSearch('');
              setSkill('ALL');
              setAvailability('ALL');
            }}
            className="text-xs font-bold text-primary hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {freelancers.map((profile) => (
            <div
              key={profile.id}
              className="bg-white rounded-3xl p-6 border border-border shadow-soft hover:shadow-soft-lg transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <UserAvatar
                      src={profile.user?.avatarUrl}
                      name={profile.user?.name}
                      className="w-12 h-12 rounded-2xl border-2 border-primary-100 text-sm"
                    />
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-sm text-foreground">{profile.user?.name}</span>
                        {profile.user?.isCampusVerified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                        )}
                      </div>
                      <span className="text-xs text-muted block truncate max-w-[170px]">
                        {profile.user?.university}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      profile.availability === 'AVAILABLE'
                        ? 'bg-green-50 text-green-700 border border-green-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    {profile.availability}
                  </span>
                </div>

                <h3 className="text-xs font-bold text-primary line-clamp-1 mb-2">
                  {profile.headline || 'Student Specialist'}
                </h3>

                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed mb-4">
                  {profile.bio || 'Available for campus projects and milestones.'}
                </p>

                {/* Skills tags */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {profile.skills?.slice(0, 4).map((sk) => (
                    <span
                      key={sk.id}
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                    >
                      {sk.skill.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-between text-xs">
                <div className="flex items-center space-x-1">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span className="font-bold text-foreground">
                    {profile.averageRating > 0 ? profile.averageRating.toFixed(1) : 'New'}
                  </span>
                  <span className="text-muted">({profile.completedProjectsCount} projects)</span>
                </div>

                <Link
                  href={`/freelancers/${profile.userId}`}
                  className="font-bold text-primary hover:underline inline-flex items-center space-x-0.5"
                >
                  <span>Profile</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
