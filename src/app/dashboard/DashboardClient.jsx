'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowUpRight, BriefcaseBusiness, CheckCircle2, Clock3, FolderKanban, RefreshCw, Users, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency } from '@/lib/utils';

const ranges = ['1H', '24H', '1W', '1M', '1Y', 'ALL'];

function StatCard({ icon: Icon, label, value, detail, tint }) {
  return (
    <div className="card-hover-lift rounded-2xl border border-border bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-muted">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
        </div>
        <span className={`rounded-xl p-2.5 ${tint}`}><Icon className="h-5 w-5" /></span>
      </div>
      <p className="mt-3 text-xs text-muted">{detail}</p>
    </div>
  );
}

export default function DashboardClient() {
  const { user: appUser } = useAuth();
  const { user: clerkUser } = useUser();
  const [range, setRange] = useState('1W');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    fetch(`/api/dashboard/overview?range=${range}`, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load marketplace metrics.');
        setData(result);
      })
      .catch((cause) => {
        if (cause instanceof Error && cause.name !== 'AbortError') setError(cause.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [range, refreshKey]);

  const accountName = clerkUser?.fullName || appUser?.name || 'CampusCraft member';
  const activityTotal = useMemo(() => data?.activity.reduce((sum, point) => sum + point.value, 0) || 0, [data]);
  const stats = data?.stats;

  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">CampusCraft overview</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">Marketplace activity</h1>
            <p className="mt-1 text-sm text-muted">Live totals from users, gigs, projects, proposals, and escrow records.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-border bg-white px-4 py-2 text-right shadow-soft">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Signed in as</p>
              <p className="text-sm font-bold text-foreground">{accountName}</p>
            </div>
            <button onClick={() => setRefreshKey((key) => key + 1)} className="rounded-xl border border-border bg-white p-3 text-foreground shadow-soft hover:bg-slate-50" aria-label="Refresh overview">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </header>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Marketplace totals">
          <StatCard icon={Users} label="Registered users" value={loading ? '—' : String(stats?.totalUsers ?? 0)} detail={`${stats?.students ?? 0} students · ${stats?.clients ?? 0} clients`} tint="bg-emerald-50 text-emerald-800" />
          <StatCard icon={BriefcaseBusiness} label="Open gigs" value={loading ? '—' : String(stats?.openGigs ?? 0)} detail={`${stats?.totalGigs ?? 0} gigs created overall`} tint="bg-teal-50 text-teal-800" />
          <StatCard icon={FolderKanban} label="Active projects" value={loading ? '—' : String(stats?.activeProjects ?? 0)} detail={`${stats?.completedProjects ?? 0} projects completed`} tint="bg-cyan-50 text-cyan-800" />
          <StatCard icon={Wallet} label="In escrow" value={loading ? '—' : formatCurrency(stats?.escrowBalance ?? 0)} detail={`${formatCurrency(stats?.paidVolume ?? 0)} paid to date`} tint="bg-green-50 text-green-800" />
        </section>

        <section className="grid gap-5 lg:grid-cols-3">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 sm:p-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h2 className="text-lg font-bold text-slate-900">New marketplace activity</h2>
                <p className="mt-1 text-xs text-slate-600">Accounts, gigs, proposals, and projects created in each period.</p>
              </div>
              <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
                {ranges.map((option) => (
                  <button key={option} onClick={() => setRange(option)} className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${range === option ? 'bg-white text-primary shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-5 h-64 w-full">
              {data?.activity?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.activity} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="usageFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#047857" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#047857" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="rgba(148, 163, 184, 0.28)" strokeDasharray="4 4" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: 'var(--border)', backgroundColor: 'var(--color-card-bg)', color: 'var(--color-primary-text)', fontSize: 12 }} />
                    <Area type="monotone" dataKey="value" name="New records" stroke="#047857" strokeWidth={2.5} fill="url(#usageFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="flex h-full items-center justify-center text-sm text-slate-600">{loading ? 'Loading activity…' : 'No activity in this period yet.'}</div>}
            </div>
            <p className="mt-2 text-xs text-slate-600">{activityTotal} new records in the selected period</p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <h2 className="text-lg font-bold text-slate-900">Campus health</h2>
            <p className="mt-1 text-xs text-slate-600">Verification and proposal queues that need attention.</p>
            <div className="mt-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm text-slate-700"><CheckCircle2 className="h-4 w-4 text-emerald-700" />Verified students</span>
                <strong className="text-lg text-slate-900">{loading ? '—' : stats?.verifiedStudents ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm text-slate-700"><Clock3 className="h-4 w-4 text-amber-700" />Pending verifications</span>
                <strong className="text-lg text-slate-900">{loading ? '—' : stats?.pendingVerifications ?? 0}</strong>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-sm text-slate-700"><BriefcaseBusiness className="h-4 w-4 text-teal-700" />Pending proposals</span>
                <strong className="text-lg text-slate-900">{loading ? '—' : stats?.pendingProposals ?? 0}</strong>
              </div>
            </div>
            <Link href="/admin" className="mt-7 inline-flex items-center gap-1 text-sm font-bold text-primary hover:text-primary-hover">
              Open admin portal <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:px-7">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recently posted gigs</h2>
              <p className="mt-1 text-xs text-slate-600">Latest open listings from the marketplace.</p>
            </div>
            <Link href="/gigs" className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:text-primary-hover">Browse all gigs <ArrowUpRight className="h-4 w-4" /></Link>
          </div>
          {data?.gigs.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr><th className="px-6 py-3">Gig</th><th className="px-6 py-3">Client</th><th className="px-6 py-3">Budget</th><th className="px-6 py-3">Proposals</th><th className="px-6 py-3">Posted</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.gigs.map((gig) => (
                    <tr key={gig.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4"><Link href={`/gigs/${gig.id}`} className="font-bold text-slate-900 hover:text-primary">{gig.title}</Link><span className="mt-1 block text-xs text-slate-600">{gig.category}</span></td>
                      <td className="px-6 py-4 text-slate-700">{gig.client}</td>
                      <td className="px-6 py-4 font-semibold text-slate-900">{formatCurrency(gig.minBudget)}–{formatCurrency(gig.maxBudget)}</td>
                      <td className="px-6 py-4 text-slate-700">{gig.proposals}</td>
                      <td className="px-6 py-4 text-slate-600">{new Date(gig.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="p-8 text-center text-sm text-slate-600">{loading ? 'Loading open gigs…' : 'There are no open gigs yet.'}</div>}
        </section>
      </div>
    </main>
  );
}
