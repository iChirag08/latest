'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  ShieldCheck,
  
  
  
  CheckCircle2,
  
  
  
  
  RefreshCw,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function AdminDashboardPage() {
  const { user, authLoading } = useAuth();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [gigs, setGigs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [verificationLoadError, setVerificationLoadError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('users');
  const [msg, setMsg] = useState(null);

  const loadData = async () => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const headers = { 'x-user-id': user.id };
      const [statsRes, usersRes, reportsRes, verificationsRes, gigsRes, projectsRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/users', { headers }),
        fetch('/api/admin/reports', { headers }),
        fetch('/api/admin/verification', { headers }),
        fetch('/api/admin/gigs', { headers }),
        fetch('/api/admin/projects', { headers }),
      ]);

      const [sData, uData, rData, vData, gData, pData] = await Promise.all([
        statsRes.json(),
        usersRes.json(),
        reportsRes.json(),
        verificationsRes.json(),
        gigsRes.json(),
        projectsRes.json(),
      ]);

      if (sData.success) setStats(sData.data.stats);
      if (uData.success) setUsers(uData.data.users);
      if (rData.success) setReports(rData.data.reports);
      if (gData.success) setGigs(gData.data.gigs || []);
      if (pData.success) setProjects(pData.data.projects || []);
      if (verificationsRes.ok) {
        setVerifications(vData.requests || []);
        setVerificationLoadError(null);
      } else {
        setVerificationLoadError(vData.error || 'Could not load verification requests.');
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

  useEffect(() => {
    if (!user || activeTab !== 'verification') return;
    const interval = window.setInterval(() => { void loadData(); }, 15000);
    return () => window.clearInterval(interval);
  }, [user?.id, activeTab]);

  const handleToggleUser = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user?.id || '' },
        body: JSON.stringify({ userId, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setMsg(`User status updated to ${newStatus}.`);
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResolveReport = async (reportId, status) => {
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user?.id || '' },
        body: JSON.stringify({ reportId, status }),
      });
      const data = await res.json();
      if (data.success) {
        setMsg(`Report marked as ${status}.`);
        loadData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const reviewVerification = async (verificationId, action) => {
    if (!user) return;
    const reason = action === 'reject' ? window.prompt('Reason for rejecting this verification?') : null;
    if (action === 'reject' && reason === null) return;
    try {
      const response = await fetch(`/api/admin/verification/${verificationId}/${action}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: action === 'reject' ? JSON.stringify({ reason }) : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update verification.');
      setMsg(result.message);
      await loadData();
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Could not update verification.');
    }
  };

  const viewVerificationDocument = async (verificationId) => {
    if (!user) return;
    try {
      const response = await fetch(`/api/admin/verification/${verificationId}/signed-url`, {
        headers: { 'x-user-id': user.id },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not open the ID document.');
      window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (error) {
      setMsg(error instanceof Error ? error.message : 'Could not open the ID document.');
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto py-20 text-center text-muted">Loading governance portal...</div>;
  }

  if (user?.role !== 'ADMIN') {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-primary" />
        <h1 className="mt-4 text-2xl font-black text-foreground">Administrator access required</h1>
        <p className="mt-2 text-sm text-muted">Sign in with the configured administrator account to open the governance portal.</p>
        <Link href="/sign-in" className="mt-5 inline-flex rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white">Go to sign in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-purple-50 text-xs font-semibold text-purple-700 mb-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Platform Governance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            Administrator Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Monitor platform health, verify campus student accounts, review reported activity, and moderate listings.
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-border text-foreground hover:bg-slate-50 transition-colors shadow-soft"
        >
          <RefreshCw className="w-3.5 h-3.5 text-muted" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {msg && (
        <div className="p-4 rounded-2xl bg-green-50 border border-green-200 text-xs font-semibold text-success flex items-center justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg(null)} className="font-bold">×</button>
        </div>
      )}

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Total Users</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{stats?.totalUsers || 0}</span>
          <span className="text-[10px] text-muted">{stats?.totalStudents} students • {stats?.totalClients} clients</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Total Gigs</span>
          <span className="text-2xl font-black text-primary mt-1 block">{stats?.totalGigs || 0}</span>
          <span className="text-[10px] text-muted">{stats?.activeGigs} active open</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Projects</span>
          <span className="text-2xl font-black text-success mt-1 block">{stats?.totalProjects || 0}</span>
          <span className="text-[10px] text-muted">{stats?.completedProjects} completed</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Escrow Volume</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{formatCurrency(stats?.totalVolume || 0)}</span>
          <span className="text-[10px] text-muted">Platform agreements</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft col-span-2 md:col-span-1">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Pending Reports</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">{stats?.pendingReports || 0}</span>
          <span className="text-[10px] text-muted">Requires moderation</span>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'users' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          User Accounts ({users.length})
        </button>
        <button
          onClick={() => setActiveTab('gigs_projects')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'gigs_projects' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          Gigs & Escrow ({projects.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'reports' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          Reports & Moderation ({reports.length})
        </button>
        <button
          onClick={() => setActiveTab('verification')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'verification' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          LPU Verification ({verifications.filter((item) => item.status === 'PENDING').length})
        </button>
      </div>

      {activeTab === 'gigs_projects' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-border shadow-soft overflow-hidden">
            <div className="p-6 border-b border-border">
              <h2 className="text-base font-bold text-foreground">Active & Completed Projects (Escrow Tracking)</h2>
              <p className="text-xs text-muted mt-0.5">Monitor student-client agreements, agreed budgets, and escrow status.</p>
            </div>
            {projects.length === 0 ? (
              <p className="p-8 text-center text-xs text-muted">No projects created yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {projects.map((proj) => (
                  <div key={proj.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <Link href={`/projects/${proj.id}`} className="font-bold text-sm text-foreground hover:text-primary">
                        {proj.title}
                      </Link>
                      <p className="text-muted">
                        Client: {proj.client?.name} · Student: {proj.student?.name} · Budget: {formatCurrency(proj.agreedBudget)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">
                        Project: {proj.status}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          proj.paymentRecord?.status === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : proj.paymentRecord?.status === 'REFUNDED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Escrow: {proj.paymentRecord?.status || 'PENDING'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-border shadow-soft overflow-hidden">
            <div className="p-6 border-b border-border">
              <h2 className="text-base font-bold text-foreground">All Marketplace Gigs ({gigs.length})</h2>
            </div>
            {gigs.length === 0 ? (
              <p className="p-8 text-center text-xs text-muted">No gigs posted yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {gigs.map((g) => (
                  <div key={g.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <Link href={`/gigs/${g.id}`} className="font-bold text-sm text-foreground hover:text-primary">
                        {g.title}
                      </Link>
                      <p className="text-muted">
                        {g.category} · Posted by {g.client?.name} · {formatCurrency(g.minBudget)}–{formatCurrency(g.maxBudget)} · {g._count?.proposals || 0} proposals
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700 self-start sm:self-center">
                      {g.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'verification' && (
        <div className="bg-white rounded-3xl border border-border shadow-soft overflow-hidden">
          <div className="p-6 border-b border-border">
            <h2 className="text-base font-bold text-foreground">Student ID verification</h2>
            <p className="text-xs text-muted mt-0.5">Review LPU registration details and private ID card uploads.</p>
            <button onClick={loadData} className="mt-3 text-xs font-semibold text-primary hover:underline">Refresh verification requests</button>
          </div>
          {verificationLoadError && <p role="alert" className="border-b border-border bg-red-50 px-5 py-3 text-xs font-medium text-red-700">{verificationLoadError}</p>}
          {verifications.length === 0 ? (
            <p className="p-8 text-center text-xs text-muted">{verificationLoadError ? 'Verification requests could not be loaded.' : 'No student verification requests yet.'}</p>
          ) : (
            <div className="divide-y divide-border">
              {verifications.map((item) => (
                <div key={item.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <p className="font-bold text-foreground">{item.user.name} · {item.user.email}</p>
                    <p className="text-muted">Registration: {item.registrationNumber} · {item.department} · {item.academicYear}</p>
                    <p className="text-muted">
                      Submitted {new Date(item.createdAt).toLocaleDateString()}
                      {item.idCardFileName ? ` · File: ${item.idCardFileName}` : ''}
                      {item.idCardPath ? ` (${item.idCardPath.startsWith('local:') ? 'Private Server Storage' : 'Supabase Storage'})` : ''}
                    </p>
                    {item.rejectionReason && <p className="text-error">Reason: {item.rejectionReason}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">{item.status}</span>
                    <button onClick={() => viewVerificationDocument(item.id)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-slate-50">
                      View ID card
                    </button>
                    <Link
                      href={`/messages?userId=${item.user.id}`}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-50"
                    >
                      Message Student
                    </Link>
                    {item.status === 'PENDING' && <>
                      <button onClick={() => reviewVerification(item.id, 'approve')} className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-700">Approve</button>
                      <button onClick={() => reviewVerification(item.id, 'reject')} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100">Reject</button>
                    </>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Users Management Table */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-3xl border border-border shadow-soft overflow-hidden">
          <div className="p-6 border-b border-border">
            <h2 className="text-base font-bold text-foreground">Registered Campus Accounts</h2>
            <p className="text-xs text-muted mt-0.5">Manage user access and verify institutional credentials.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-muted uppercase text-[10px] font-bold tracking-wider border-b border-border">
                <tr>
                  <th className="px-6 py-3.5">User</th>
                  <th className="px-6 py-3.5">University</th>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Verification</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-xs">
                          {u.name?.[0]}
                        </div>
                        <div>
                          <span className="font-bold text-foreground block">{u.name}</span>
                          <span className="text-[11px] text-muted block">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-muted">
                      <span>{u.university || 'N/A'}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {u.isCampusVerified ? (
                        <span className="inline-flex items-center space-x-1 text-success font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">Unverified</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          u.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {u.role !== 'ADMIN' && (
                        <button
                          onClick={() => handleToggleUser(u.id, u.status)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                            u.status === 'ACTIVE'
                              ? 'bg-red-50 text-red-600 hover:bg-red-100'
                              : 'bg-green-50 text-green-600 hover:bg-green-100'
                          }`}
                        >
                          {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reports Table */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-3xl border border-border shadow-soft overflow-hidden">
          <div className="p-6 border-b border-border">
            <h2 className="text-base font-bold text-foreground">Community Reports & Safety</h2>
            <p className="text-xs text-muted mt-0.5">Review reported listings and account flags.</p>
          </div>

          {reports.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted">
              No reports filed. Campus community health is clean!
            </div>
          ) : (
            <div className="divide-y divide-border">
              {reports.map((rep) => (
                <div key={rep.id} className="p-6 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-error block">Reason: {rep.reason}</span>
                    <p className="text-xs text-slate-700">{rep.details || 'No details provided.'}</p>
                    <span className="text-[11px] text-muted block">
                      Reported by: {rep.reporter?.name} ({rep.reporter?.email})
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        rep.status === 'PENDING' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {rep.status}
                    </span>
                    {rep.status === 'PENDING' && (
                      <>
                        <button
                          onClick={() => handleResolveReport(rep.id, 'RESOLVED')}
                          className="px-3 py-1 rounded-lg text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100"
                        >
                          Resolve
                        </button>
                        <button
                          onClick={() => handleResolveReport(rep.id, 'DISMISSED')}
                          className="px-3 py-1 rounded-lg text-xs font-semibold text-muted hover:bg-slate-100"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
