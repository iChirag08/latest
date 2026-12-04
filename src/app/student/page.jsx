'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Briefcase,
  Star,
  
  
  
  
  Trash2,
  ExternalLink,
  Sparkles,
  
  
  
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';

export default function StudentDashboardPage() {
  const { user, authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Skill Add Form
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Web Development');
  const [newSkillProficiency, setNewSkillProficiency] = useState('INTERMEDIATE');

  // Portfolio Add Form
  const [portfolioTitle, setPortfolioTitle] = useState('');
  const [portfolioDesc, setPortfolioDesc] = useState('');
  const [portfolioTech, setPortfolioTech] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [portfolioImg, setPortfolioImg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  const loadData = async () => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      // 1. Fetch Student Profile
      const profRes = await fetch(`/api/profile?userId=${user.id}`, {
        headers: { 'x-user-id': user.id },
        cache: 'no-store',
      });
      const profData = await profRes.json();
      if (profData.success) setProfile(profData.data.profile);

      // 2. Fetch Proposals
      const propRes = await fetch(`/api/proposals?studentId=${user.id}`, {
        headers: { 'x-user-id': user.id },
        cache: 'no-store',
      });
      const propData = await propRes.json();
      if (propData.success) setProposals(propData.data.proposals);

      // 3. Fetch Projects
      const projRes = await fetch(`/api/projects?userId=${user.id}&role=STUDENT`, {
        headers: { 'x-user-id': user.id },
        cache: 'no-store',
      });
      const projData = await projRes.json();
      if (projData.success) setProjects(projData.data.projects);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authLoading, user?.id]);

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!user || !newSkillName.trim()) return;
    try {
      const res = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({
          skillName: newSkillName.trim(),
          category: newSkillCategory,
          proficiency: newSkillProficiency,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setNewSkillName('');
        setFeedbackMsg({ type: 'success', text: 'Skill added to your profile.' });
        loadData();
      } else {
        setFeedbackMsg({ type: 'error', text: data.error || 'Could not add skill.' });
      }
    } catch (e) {
      console.error(e);
      setFeedbackMsg({ type: 'error', text: e?.message || 'Could not add skill.' });
    }
  };

  const handleRemoveSkill = async (studentSkillId) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/skills/${studentSkillId}`, {
        method: 'DELETE',
        headers: { 'x-user-id': user.id },
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg({ type: 'success', text: 'Skill removed.' });
        loadData();
      } else {
        setFeedbackMsg({ type: 'error', text: data.error || 'Could not remove skill.' });
      }
    } catch (e) {
      console.error(e);
      setFeedbackMsg({ type: 'error', text: e?.message || 'Could not remove skill.' });
    }
  };

  const handleAddPortfolio = async (e) => {
    e.preventDefault();
    if (!user || !portfolioTitle.trim()) return;
    try {
      const res = await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({
          title: portfolioTitle,
          description: portfolioDesc,
          technologies: portfolioTech,
          projectUrl: portfolioUrl,
          imageUrl: portfolioImg,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPortfolioTitle('');
        setPortfolioDesc('');
        setPortfolioTech('');
        setPortfolioUrl('');
        setPortfolioImg('');
        setFeedbackMsg({ type: 'success', text: 'Portfolio project published!' });
        loadData();
      } else {
        setFeedbackMsg({ type: 'error', text: data.error || 'Could not publish portfolio item.' });
      }
    } catch (e) {
      console.error(e);
      setFeedbackMsg({ type: 'error', text: e?.message || 'Could not publish portfolio item.' });
    }
  };

  const handleDeletePortfolio = async (portfolioId) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/portfolio/${portfolioId}`, {
        method: 'DELETE',
        headers: { 'x-user-id': user.id },
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg({ type: 'success', text: 'Portfolio project removed.' });
        loadData();
      } else {
        setFeedbackMsg({ type: 'error', text: data.error || 'Could not delete portfolio item.' });
      }
    } catch (e) {
      console.error(e);
      setFeedbackMsg({ type: 'error', text: e?.message || 'Could not delete portfolio item.' });
    }
  };

  const handleUpdateAvailability = async (availability) => {
    if (!user) return;
    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({ availability }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg({ type: 'success', text: `Availability updated to ${availability}.` });
        loadData();
      } else {
        setFeedbackMsg({ type: 'error', text: data.error || 'Could not update availability.' });
      }
    } catch (e) {
      console.error(e);
      setFeedbackMsg({ type: 'error', text: e?.message || 'Could not update availability.' });
    }
  };

  const handleWithdrawProposal = async (proposalId) => {
    if (!user) return;
    try {
      const res = await fetch(`/api/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({ action: 'WITHDRAW' }),
      });
      const data = await res.json();
      if (data.success) {
        setFeedbackMsg({ type: 'success', text: 'Proposal withdrawn.' });
        loadData();
      } else {
        setFeedbackMsg({ type: 'error', text: data.error || 'Could not withdraw proposal.' });
      }
    } catch (e) {
      setFeedbackMsg({ type: 'error', text: e?.message || 'Could not withdraw proposal.' });
    }
  };

  if (loading) {
    return <div className="max-w-6xl mx-auto py-20 text-center text-muted">Loading student dashboard...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4 shadow-soft">
        <h2 className="text-lg font-bold text-foreground">Sign in to access Student Hub</h2>
        <p className="text-xs text-muted">Manage your skills, portfolio, proposals, and active projects.</p>
        <Link href="/sign-in" className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  if (user.role === 'CLIENT') {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4 shadow-soft">
        <h2 className="text-lg font-bold text-foreground">Client Account Active</h2>
        <p className="text-xs text-muted">
          You are signed in as a <strong>Client</strong>. Post gigs, review incoming proposals, and manage milestone payments in Client Hub.
        </p>
        <Link href="/client" className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white">
          Go to Client Hub →
        </Link>
      </div>
    );
  }

  const acceptedCount = proposals.filter((p) => p.status === 'ACCEPTED').length;
  const activeProjectsCount = projects.filter((p) => p.status === 'ACTIVE').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-primary-50 text-xs font-semibold text-primary mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Student Workspace</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Manage your campus freelancing profile, active project milestones, and submitted proposals.
          </p>
        </div>

        {/* Availability Toggle */}
        <div className="flex items-center space-x-2 bg-white px-3 py-1.5 rounded-2xl border border-border shadow-soft text-xs">
          <span className="text-muted font-medium">Availability:</span>
          <select
            value={profile?.availability || 'AVAILABLE'}
            onChange={(e) => handleUpdateAvailability(e.target.value)}
            className="font-bold text-foreground focus:outline-none cursor-pointer bg-transparent"
          >
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>
        </div>
      </div>

      {feedbackMsg && (
        <div
          role={feedbackMsg.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between ${
            feedbackMsg.type === 'error'
              ? 'bg-red-50 border-red-200 text-error'
              : 'bg-green-50 border-green-200 text-success'
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button onClick={() => setFeedbackMsg(null)} className="font-bold">×</button>
        </div>
      )}

      {!user?.isCampusVerified && (
        <Link href="/verification" className="flex items-center justify-between gap-4 rounded-2xl border border-primary-200 bg-primary-50 p-4 text-sm hover:border-primary-400">
          <span>
            <strong className="block text-foreground">Verify your LPU student account</strong>
            <span className="text-xs text-muted">Submit your registration details and student ID card for review.</span>
          </span>
          <span className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white">Start verification</span>
        </Link>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Total Proposals</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{proposals.length}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Accepted</span>
          <span className="text-2xl font-black text-success mt-1 block">{acceptedCount}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Active Projects</span>
          <span className="text-2xl font-black text-primary mt-1 block">{activeProjectsCount}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Completed</span>
          <span className="text-2xl font-black text-foreground mt-1 block">{profile?.completedProjectsCount || 0}</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-border shadow-soft col-span-2 md:col-span-1">
          <span className="text-[11px] font-bold text-muted uppercase tracking-wider block">Average Rating</span>
          <div className="flex items-center space-x-1 mt-1 text-amber-500 font-black text-2xl">
            <Star className="w-5 h-5 fill-amber-500" />
            <span>{profile?.averageRating > 0 ? profile.averageRating.toFixed(1) : '5.0'}</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-border pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'overview' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          Active Projects ({activeProjectsCount})
        </button>
        <button
          onClick={() => setActiveTab('proposals')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'proposals' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          My Proposals ({proposals.length})
        </button>
        <button
          onClick={() => setActiveTab('skills')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'skills' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          Skills & Proficiencies ({profile?.skills?.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('portfolio')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'portfolio' ? 'bg-primary text-white shadow-sm' : 'text-muted hover:text-foreground'
          }`}
        >
          Portfolio Projects ({profile?.portfolioItems?.length || 0})
        </button>
      </div>

      {/* Tab: Active Projects */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {projects.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-border space-y-3">
              <Briefcase className="w-8 h-8 text-muted mx-auto" />
              <h3 className="font-bold text-sm text-foreground">No active campus projects</h3>
              <p className="text-xs text-muted max-w-sm mx-auto">
                Explore available campus gigs and submit proposals to begin work agreements with clients.
              </p>
              <Link
                href="/gigs"
                className="inline-block px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
              >
                Browse Gigs
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-white rounded-3xl p-6 border border-border shadow-soft flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-50 text-primary">
                        Work Agreement
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          proj.status === 'COMPLETED' ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {proj.status}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-foreground line-clamp-1">{proj.title}</h3>

                    <div className="flex items-center space-x-2 text-xs text-muted mt-2">
                      <span>Client: {proj.client?.name}</span>
                      <span>•</span>
                      <span>Budget: {formatCurrency(proj.agreedBudget)}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <span className="text-xs text-muted">
                      {proj.milestones?.length || 0} Milestones
                    </span>
                    <Link
                      href={`/projects/${proj.id}`}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
                    >
                      Open Workspace →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Proposals */}
      {activeTab === 'proposals' && (
        <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
          <h2 className="text-base font-bold text-foreground">Submitted Gig Applications</h2>

          {proposals.length === 0 ? (
            <p className="text-xs text-muted">You haven't submitted any proposals yet. Explore available gigs and find your next opportunity.</p>
          ) : (
            <div className="divide-y divide-border">
              {proposals.map((prop) => (
                <div key={prop.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <Link href={`/gigs/${prop.gigId}`} className="font-bold text-sm text-foreground hover:text-primary transition-colors">
                      {prop.gig?.title}
                    </Link>
                    <div className="flex items-center space-x-3 text-xs text-muted">
                      <span>Client: {prop.gig?.client?.name}</span>
                      <span>•</span>
                      <span>Bid: {formatCurrency(prop.proposedPrice)}</span>
                      <span>•</span>
                      <span>Est. Days: {prop.estimatedDays}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        prop.status === 'ACCEPTED'
                          ? 'bg-green-100 text-green-800'
                          : prop.status === 'REJECTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {prop.status}
                    </span>

                    {prop.status === 'PENDING' && (
                      <button
                        onClick={() => handleWithdrawProposal(prop.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-error hover:bg-red-50 border border-red-200 transition-colors"
                      >
                        Withdraw
                      </button>
                    )}

                    {prop.project && (
                      <Link
                        href={`/projects/${prop.project.id}`}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white"
                      >
                        Project Workspace
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Skills Management */}
      {activeTab === 'skills' && (
        <div className="space-y-6">
          {/* Add Skill Form */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            <h2 className="text-base font-bold text-foreground">Add New Skill to Your Profile</h2>

            <form onSubmit={handleAddSkill} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Skill name (e.g. Next.js, Figma, Python)"
                required
                className="p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
              />

              <select
                value={newSkillCategory}
                onChange={(e) => setNewSkillCategory(e.target.value)}
                className="p-2.5 text-xs rounded-xl border border-border bg-white text-foreground"
              >
                <option value="Web Development">Web Development</option>
                <option value="App Development">App Development</option>
                <option value="UI/UX Design">UI/UX Design</option>
                <option value="Graphic Design">Graphic Design</option>
                <option value="Data Science">Data Science</option>
                <option value="AI/ML">AI/ML</option>
                <option value="Content Writing">Content Writing</option>
              </select>

              <select
                value={newSkillProficiency}
                onChange={(e) => setNewSkillProficiency(e.target.value)}
                className="p-2.5 text-xs rounded-xl border border-border bg-white text-foreground"
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="EXPERT">Expert</option>
              </select>

              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
              >
                + Add Skill
              </button>
            </form>
          </div>

          {/* Current Skills List */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            <h2 className="text-base font-bold text-foreground">Your Verified Skills ({profile?.skills?.length || 0})</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {profile?.skills?.map((sk) => (
                <div
                  key={sk.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-xs text-foreground block">{sk.skill.name}</span>
                    <span className="text-[10px] font-semibold text-primary block">{sk.proficiency}</span>
                  </div>
                  <button
                    onClick={() => handleRemoveSkill(sk.id)}
                    className="p-1 text-muted hover:text-red-500 transition-colors"
                    title="Remove Skill"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Portfolio Management */}
      {activeTab === 'portfolio' && (
        <div className="space-y-6">
          {/* Add Project Form */}
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            <h2 className="text-base font-bold text-foreground">Add Portfolio Project</h2>

            <form onSubmit={handleAddPortfolio} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={portfolioTitle}
                  onChange={(e) => setPortfolioTitle(e.target.value)}
                  placeholder="Project Title *"
                  required
                  className="p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
                <input
                  type="text"
                  value={portfolioTech}
                  onChange={(e) => setPortfolioTech(e.target.value)}
                  placeholder="Technologies used (e.g. React, Tailwind, Supabase) *"
                  required
                  className="p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <textarea
                value={portfolioDesc}
                onChange={(e) => setPortfolioDesc(e.target.value)}
                placeholder="Project Description *"
                rows={3}
                required
                className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground leading-relaxed"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="Live Project URL (https://...)"
                  className="p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
                <input
                  type="url"
                  value={portfolioImg}
                  onChange={(e) => setPortfolioImg(e.target.value)}
                  placeholder="Preview Image URL (https://...)"
                  className="p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm"
                >
                  + Publish Portfolio Item
                </button>
              </div>
            </form>
          </div>

          {/* Portfolio List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {profile?.portfolioItems?.map((p) => (
              <div key={p.id} className="bg-white rounded-3xl border border-border p-5 shadow-soft flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between">
                    <h3 className="font-bold text-sm text-foreground">{p.title}</h3>
                    <button
                      onClick={() => handleDeletePortfolio(p.id)}
                      className="text-muted hover:text-red-500"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-muted leading-relaxed mt-2">{p.description}</p>
                  <span className="text-[10px] font-semibold text-primary block mt-2">
                    Technologies: {p.technologies}
                  </span>
                </div>

                {p.projectUrl && (
                  <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                    <a
                      href={p.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-primary hover:underline inline-flex items-center space-x-1"
                    >
                      <span>Live Site</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
