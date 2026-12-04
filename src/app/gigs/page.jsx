'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  
  Briefcase,
  
  Sparkles,
  Users,
  
  ArrowUpDown,
  CheckCircle2,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function BrowseGigsPage() {
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState('newest');

  const categories = [
    'ALL',
    'Web Development',
    'UI/UX Design',
    'App Development',
    'Graphic Design',
    'Data Science',
    'Content Writing',
    'Digital Marketing',
    'Business and Research',
  ];

  const fetchGigs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category !== 'ALL') params.set('category', category);
      params.set('status', 'ALL');
      params.set('sortBy', sortBy);

      const res = await fetch(`/api/gigs?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.gigs)) {
        setGigs(data.data.gigs);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGigs();
  }, [category, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchGigs();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-primary-50 text-xs font-semibold text-primary mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            <span>Campus Opportunities</span>
          </div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
            Browse Campus Gigs
          </h1>
          <p className="text-sm text-muted mt-1">
            Discover student freelancing projects, submit competitive proposals, and match your skills.
          </p>
        </div>

        <Link
          href="/gigs/create"
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-primary text-white hover:bg-primary-hover shadow-soft transition-all self-start md:self-auto"
        >
          <Sparkles className="w-4 h-4" />
          <span>Post a Requirement</span>
        </Link>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-border shadow-soft mb-8 space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by gig title, keywords, or required skills..."
              className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
          >
            Search Gigs
          </button>
        </form>

        {/* Filter Pills */}
        <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-border">
          <div className="flex items-center flex-wrap gap-1.5 overflow-x-auto py-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  category === cat
                    ? 'bg-primary text-white shadow-sm'
                    : 'bg-slate-100 text-muted hover:text-foreground hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center space-x-2 text-xs text-muted">
            <ArrowUpDown className="w-3.5 h-3.5 text-muted" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="budget_desc">Highest Budget</option>
              <option value="budget_asc">Lowest Budget</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-border p-6 h-64 animate-pulse space-y-4">
              <div className="h-4 bg-slate-200 rounded w-1/3" />
              <div className="h-6 bg-slate-200 rounded w-3/4" />
              <div className="h-16 bg-slate-100 rounded w-full" />
              <div className="h-8 bg-slate-200 rounded w-full mt-4" />
            </div>
          ))}
        </div>
      ) : gigs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border p-12 text-center max-w-lg mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-muted flex items-center justify-center mx-auto">
            <Briefcase className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-foreground">No campus gigs found</h3>
          <p className="text-xs text-muted leading-relaxed">
            We couldn't find any listings matching your search criteria. Try selecting another category or clear filters.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('ALL');
            }}
            className="px-4 py-2 text-xs font-bold text-primary border border-primary-200 rounded-lg hover:bg-primary-50 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {gigs.map((gig) => (
            <div
              key={gig.id}
              className="bg-white rounded-2xl border border-border p-6 shadow-soft hover:shadow-soft-lg transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {gig.category}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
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

                <Link href={`/gigs/${gig.id}`}>
                  <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1 mb-2">
                    {gig.title}
                  </h3>
                </Link>

                <p className="text-xs text-muted line-clamp-2 leading-relaxed mb-4">
                  {gig.description}
                </p>

                {/* Skills Tags */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {gig.skills?.map((sk) => (
                    <span
                      key={sk.id}
                      className="text-[10px] font-medium px-2 py-0.5 rounded bg-primary-50 text-primary"
                    >
                      {sk.skill.name}
                    </span>
                  ))}
                </div>

                {/* Client Snippet */}
                <div className="flex items-center space-x-2 text-[11px] text-muted mb-4 pt-3 border-t border-slate-100">
                  <div className="w-5 h-5 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-[10px]">
                    {gig.client?.name?.[0]}
                  </div>
                  <span className="truncate">{gig.client?.name}</span>
                  {gig.client?.isCampusVerified && (
                    <CheckCircle2 className="w-3 h-3 text-success flex-shrink-0" />
                  )}
                  <span className="text-slate-300">•</span>
                  <span className="truncate">{gig.client?.university}</span>
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-4 border-t border-border flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-muted block">Budget</span>
                  <span className="font-extrabold text-foreground">
                    {formatCurrency(gig.minBudget)} - {formatCurrency(gig.maxBudget)}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-muted flex items-center">
                    <Users className="w-3 h-3 mr-1" />
                    {gig._count?.proposals || gig.proposals?.length || 0} applied
                  </span>
                  <Link
                    href={`/gigs/${gig.id}`}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
