'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Briefcase,
  CalendarDays,
  GraduationCap,
  Megaphone,
  Newspaper,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';

const TABS = [
  { id: 'all', label: 'All LPU Updates' },
  { id: 'placements', label: 'Placements & Drives' },
  { id: 'events', label: 'Campus Events' },
  { id: 'announcements', label: 'Announcements' },
];

export default function CampusEvents() {
  const [events, setEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [source, setSource] = useState('LPU Happenings');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadEvents = async (category) => {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(`/api/campus-events?category=${encodeURIComponent(category)}`, {
        cache: 'no-store',
      });
      const result = await response.json();
      if (!response.ok || !Array.isArray(result.events)) throw new Error('Could not load events.');
      setEvents(result.events);
      if (result.source) setSource(result.source);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadEvents(activeTab);
  }, [activeTab]);

  const badgeStyle = (category) => {
    if (category === 'Placements') {
      return {
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: Briefcase,
        label: 'Placement & Career',
      };
    }
    if (category === 'Announcements') {
      return {
        cls: 'bg-amber-50 text-amber-700 border-amber-200',
        icon: Megaphone,
        label: 'University Notice',
      };
    }
    return {
      cls: 'bg-blue-50 text-secondary border-blue-200',
      icon: CalendarDays,
      label: 'Campus Event',
    };
  };

  return (
    <section id="lpu-events" className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
            {source}
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            LPU Happenings: Events & Placement Drives
          </h2>
          <p className="mt-1 text-sm text-muted">
            Live campus announcements, workshops, and placement updates synced from Lovely Professional University.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/eligibility"
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 shadow-sm transition-all"
          >
            <GraduationCap className="h-4 w-4 text-amber-300" />
            <span>Check Placement Eligibility</span>
          </Link>
          <button
            type="button"
            onClick={() => loadEvents(activeTab)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-foreground hover:bg-slate-50 transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <a
            href="https://happenings.lpu.in/category/placements/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline px-2"
          >
            LPU Placements <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-2xl bg-slate-100 border border-border">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-muted hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link
          href="/eligibility"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Take LPU University Eligibility Criteria Test →</span>
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading LPU events">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-52 animate-pulse rounded-2xl border border-border bg-white" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-border bg-white p-8 text-center">
          <RefreshCw className="mx-auto h-6 w-6 text-primary" />
          <p className="mt-3 text-sm font-semibold text-foreground">LPU Happenings feed couldn’t be loaded right now.</p>
          <a
            href="https://happenings.lpu.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-semibold text-secondary hover:underline"
          >
            Visit LPU Happenings
          </a>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => {
            const badge = badgeStyle(event.category);
            const BadgeIcon = badge.icon;
            return (
              <article
                key={event.link}
                className="card-hover-lift relative overflow-hidden flex flex-col rounded-2xl border border-border bg-white p-5 shadow-soft"
              >
                <div
                  className={`absolute inset-x-0 top-0 h-1 ${
                    event.category === 'Placements'
                      ? 'bg-gradient-to-r from-emerald-500 via-teal-400 to-secondary'
                      : event.category === 'Announcements'
                      ? 'bg-gradient-to-r from-amber-500 via-orange-400 to-primary'
                      : 'bg-gradient-to-r from-primary via-secondary to-emerald-500'
                  }`}
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                  >
                    <BadgeIcon className="h-3 w-3" />
                    <span>{badge.label}</span>
                  </span>
                  <time
                    dateTime={event.date}
                    className="text-[11px] font-medium text-muted shrink-0"
                  >
                    {event.date
                      ? new Date(event.date).toLocaleDateString(undefined, {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'Recent update'}
                  </time>
                </div>

                <h3 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-foreground">
                  {event.title}
                </h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
                  {event.description || 'Read the full LPU announcement on LPU Happenings.'}
                </p>
                <a
                  href={event.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-secondary hover:underline"
                >
                  <Newspaper className="h-4 w-4" /> Read official update <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
