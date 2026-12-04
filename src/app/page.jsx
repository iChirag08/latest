import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import {
  Sparkles,
  
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Star,
  
  Layers,
  Award,
  ChevronRight,
  Code2,
  Palette,
  Smartphone,
  BarChart3,
  PenTool,
  Video,
  Users,
  Briefcase,
  Target,
  FileCheck2,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import CampusEvents from '@/components/CampusEvents';
import HeroIllustration from '@/components/HeroIllustration';
import UserAvatar from '@/components/UserAvatar';

export const revalidate = 0; // Dynamic data

async function getLandingData() {
  const [featuredStudents, recentGigs, totalStudents, totalProjects, totalGigs, reviewStats, gigCategoryGroups] = await Promise.all([
    prisma.studentProfile.findMany({
      where: {
        user: { status: 'ACTIVE' },
      },
      include: {
        user: true,
        skills: { include: { skill: true } },
        portfolioItems: { take: 1 },
      },
      orderBy: [{ averageRating: 'desc' }, { completedProjectsCount: 'desc' }],
      take: 3,
    }),
    prisma.gig.findMany({
      where: { status: { in: ['OPEN', 'ASSIGNED', 'COMPLETED'] } },
      include: {
        client: true,
        skills: { include: { skill: true } },
        _count: { select: { proposals: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    }),
    prisma.user.count({ where: { role: 'STUDENT' } }),
    prisma.project.count({ where: { status: 'COMPLETED' } }),
    prisma.gig.count(),
    prisma.review.aggregate({
      _avg: { rating: true },
      _count: { _all: true },
    }),
    prisma.gig.groupBy({
      by: ['category'],
      _count: { _all: true },
    }),
  ]);

  const categoryCountMap = {};
  for (const row of gigCategoryGroups) {
    categoryCountMap[row.category] = row._count._all;
  }

  const avgRating = reviewStats._avg.rating;
  const reviewCount = reviewStats._count._all;

  return {
    featuredStudents,
    recentGigs,
    categoryCountMap,
    stats: {
      totalStudents,
      totalProjects,
      totalGigs,
      satisfactionRate: reviewCount > 0 && avgRating ? `${Math.round((avgRating / 5) * 100)}%` : '—',
    },
  };
}

export default async function LandingPage() {
  const { featuredStudents, recentGigs, categoryCountMap, stats } = await getLandingData();

  const categoryDefs = [
    { name: 'Web Development', icon: Code2, desc: 'React, Next.js, Full-stack' },
    { name: 'UI/UX Design', icon: Palette, desc: 'Figma, Wireframing, UX' },
    { name: 'App Development', icon: Smartphone, desc: 'Flutter, React Native' },
    { name: 'Graphic Design', icon: PenTool, desc: 'Branding, Posters, SVG' },
    { name: 'Data Science', icon: BarChart3, desc: 'Python, ML, Analytics' },
    { name: 'Video Editing', icon: Video, desc: 'Premiere, Motion Graphics' },
  ];

  const categories = categoryDefs.map((cat) => {
    const count = categoryCountMap[cat.name] || 0;
    return {
      ...cat,
      count: `${count} ${count === 1 ? 'Gig' : 'Gigs'}`,
    };
  });

  return (
    <div className="flex flex-col space-y-16 pb-20 md:space-y-20">

      {/* Hero Section */}
      <section className="relative pt-10 md:pt-16 pb-12 overflow-hidden bg-grid-campus">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-96 w-[720px] rounded-full bg-gradient-to-r from-primary/15 via-secondary/10 to-amber-300/15 blur-3xl"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* Left Copy & Actions */}
            <div className="lg:col-span-6 text-center lg:text-left space-y-6 animate-fade-up">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-primary-50 border border-primary-200 text-xs font-semibold text-primary shadow-sm">
                <Sparkles className="w-4 h-4 text-primary animate-pulse-slow" />
                <span>P25 – Skills for Hire: Campus Edition</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-black text-foreground tracking-tight leading-[1.12]">
                Skills Meet Opportunity. <br />
                <span className="bg-gradient-to-r from-primary via-orange-500 to-secondary bg-clip-text text-transparent">
                  Talent Builds Together.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-muted max-w-xl mx-auto lg:mx-0 leading-relaxed">
                The verified student freelancing marketplace. Showcase your portfolio, discover campus gigs, match with verified clients, and collaborate through milestone-based escrow delivery.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center lg:justify-start justify-center gap-4 pt-2">
                <Link
                  href="/freelancers"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-primary text-white hover:bg-primary-hover shadow-soft-lg hover:shadow-glow hover:-translate-y-0.5 transition-all"
                >
                  <span>Find Talent</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/gigs"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-7 py-3.5 rounded-xl font-bold text-sm bg-white border border-border text-foreground hover:bg-slate-50 shadow-soft hover:-translate-y-0.5 transition-all"
                >
                  <span>Start Freelancing</span>
                  <Layers className="w-4 h-4 text-muted" />
                </Link>
              </div>

              {/* Verification Tag */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 pt-3 text-xs text-muted">
                <span className="flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-success" />
                  <span>Verified Campus IDs</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-primary" />
                  <span>Smart Matching Engine</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <Award className="w-4 h-4 text-amber-500" />
                  <span>Escrow Milestones</span>
                </span>
              </div>
            </div>

            {/* Right Interactive Graphic */}
            <div className="lg:col-span-6">
              <HeroIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* Platform Statistics */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          <div className="card-hover-lift bg-white rounded-3xl p-6 shadow-soft border border-border text-center space-y-2">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-50 text-primary">
              <Users className="w-5 h-5" />
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-foreground">
              {stats.totalStudents}
            </div>
            <p className="text-xs sm:text-sm text-muted">Registered Students</p>
          </div>
          <div className="card-hover-lift bg-white rounded-3xl p-6 shadow-soft border border-border text-center space-y-2">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-secondary">
              <Briefcase className="w-5 h-5" />
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-primary">
              {stats.totalGigs}
            </div>
            <p className="text-xs sm:text-sm text-muted">Campus Gigs Listed</p>
          </div>
          <div className="card-hover-lift bg-white rounded-3xl p-6 shadow-soft border border-border text-center space-y-2">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-green-50 text-success">
              <CheckCircle2 className="w-5 h-5" />
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-foreground">
              {stats.totalProjects}
            </div>
            <p className="text-xs sm:text-sm text-muted">Completed Projects</p>
          </div>
          <div className="card-hover-lift bg-white rounded-3xl p-6 shadow-soft border border-border text-center space-y-2">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Award className="w-5 h-5" />
            </span>
            <div className="text-3xl sm:text-4xl font-extrabold text-success">
              {stats.satisfactionRate}
            </div>
            <p className="text-xs sm:text-sm text-muted">Client Satisfaction</p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
            Connected Marketplace Architecture
          </h2>
          <h3 className="text-3xl font-extrabold text-foreground tracking-tight">
            How CampusCraft Works
          </h3>
          <p className="text-sm text-muted">
            From verified skill profile to proposal acceptance, milestone tracking, and 5-star ratings.
          </p>
        </div>

        <div className="relative grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card-hover-lift bg-white p-6 rounded-2xl border border-border shadow-soft relative overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary to-amber-400" />
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary bg-primary-50 px-2.5 py-1 rounded-full">
                  Step 1
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Code2 className="w-4 h-4" />
                </span>
              </div>
              <h4 className="text-base font-bold text-foreground mt-4 mb-2">
                Showcase Skills & Portfolio
              </h4>
              <p className="text-xs text-muted leading-relaxed">
                Build your verified profile, list proficiencies, upload sample projects with links, and set your availability status.
              </p>
            </div>
          </div>

          <div className="card-hover-lift bg-white p-6 rounded-2xl border border-border shadow-soft relative overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-secondary to-cyan-400" />
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-secondary bg-blue-50 px-2.5 py-1 rounded-full">
                  Step 2
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-secondary">
                  <Target className="w-4 h-4" />
                </span>
              </div>
              <h4 className="text-base font-bold text-foreground mt-4 mb-2">
                Smart Talent Matching
              </h4>
              <p className="text-xs text-muted leading-relaxed">
                Our weighted matching engine (70% skill + 20% availability + 10% experience) instantly recommends the best student talent.
              </p>
            </div>
          </div>

          <div className="card-hover-lift bg-white p-6 rounded-2xl border border-border shadow-soft relative overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                  Step 3
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <FileCheck2 className="w-4 h-4" />
                </span>
              </div>
              <h4 className="text-base font-bold text-foreground mt-4 mb-2">
                Milestone Work Agreement
              </h4>
              <p className="text-xs text-muted leading-relaxed">
                Accepted proposals generate official project agreements with phased milestones, due dates, and secure deliverable uploads.
              </p>
            </div>
          </div>

          <div className="card-hover-lift bg-white p-6 rounded-2xl border border-border shadow-soft relative overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-600 to-green-400" />
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-success bg-green-50 px-2.5 py-1 rounded-full">
                  Step 4
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-success">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <h4 className="text-base font-bold text-foreground mt-4 mb-2">
                Approval & Verified Reviews
              </h4>
              <p className="text-xs text-muted leading-relaxed">
                Clients approve final deliverables, release escrow payments, and leave verified 5-star ratings that build student reputations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Student Talent */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
              Module 1: Skill & Portfolio Showcase
            </h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mt-1">
              Featured Campus Freelancers
            </h3>
            <p className="text-sm text-muted mt-1">
              Top-rated students with proven delivery records and verified university credentials.
            </p>
          </div>
          <Link
            href="/freelancers"
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary hover:text-primary-hover transition-colors"
          >
            <span>View All Freelancers</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {featuredStudents.length === 0 ? (
          <div className="bg-white rounded-2xl border border-border p-8 text-center text-sm text-muted">
            No active student profiles yet. <Link href="/sign-up" className="font-bold text-primary hover:underline">Register as a student freelancer</Link> to appear here.
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredStudents.map((profile) => (
            <div
              key={profile.id}
              className="card-hover-lift bg-white rounded-2xl border border-border p-6 shadow-soft flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <UserAvatar
                      src={profile.user.avatarUrl}
                      name={profile.user.name}
                      className="w-12 h-12 rounded-full border-2 border-primary-100 text-sm"
                    />
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-sm text-foreground">{profile.user.name}</span>
                        {profile.user.isCampusVerified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                        )}
                      </div>
                      <span className="text-[11px] text-muted block truncate max-w-[160px]">
                        {profile.user.university}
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

                <h4 className="text-xs font-semibold text-foreground line-clamp-1 mb-2">
                  {profile.headline || 'Student Freelancer'}
                </h4>
                <p className="text-xs text-muted leading-relaxed line-clamp-2 mb-4">
                  {profile.bio || 'Experienced in campus project delivery.'}
                </p>

                {/* Skills Preview */}
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {profile.skills.slice(0, 4).map((sk) => (
                    <span
                      key={sk.id}
                      className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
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
                  <span className="text-muted">({profile.completedProjectsCount} done)</span>
                </div>
                <Link
                  href={`/freelancers/${profile.userId}`}
                  className="font-bold text-primary hover:underline"
                >
                  View Profile →
                </Link>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>

      {/* Popular Skill Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
            Explore Skills
          </h2>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Popular Campus Categories
          </h3>
          <p className="text-sm text-muted">Find specialists for every student initiative, club, and department project.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                href={`/gigs?category=${encodeURIComponent(cat.name)}`}
                className="bg-white p-4 rounded-2xl border border-border hover:border-primary/40 shadow-soft hover:shadow-soft-lg hover:-translate-y-1 transition-all flex flex-col items-center text-center group"
              >
                <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary flex items-center justify-center mb-3 group-hover:bg-primary group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">
                  {cat.name}
                </span>
                <span className="text-[10px] text-muted mt-0.5">{cat.count}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Posted Gigs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between mb-8 gap-4">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-primary">
              Module 2: Gig Discovery
            </h2>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mt-1">
              Recently Posted Campus Gigs
            </h3>
            <p className="text-sm text-muted mt-1">Apply directly or run the matching algorithm to view top candidate fits.</p>
          </div>
          <Link
            href="/gigs"
            className="inline-flex items-center space-x-1.5 text-xs font-bold text-primary hover:text-primary-hover transition-colors"
          >
            <span>Explore All Gigs</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {recentGigs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-border p-8 text-center text-sm text-muted">
            No active campus gigs posted yet. <Link href="/gigs/create" className="font-bold text-primary hover:underline">Post a gig</Link> to hire verified LPU talent.
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recentGigs.map((gig) => (
            <div
              key={gig.id}
              className="card-hover-lift bg-white rounded-2xl border border-border p-6 shadow-soft flex flex-col justify-between"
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

                <h4 className="text-sm font-bold text-foreground line-clamp-1 mb-2">
                  {gig.title}
                </h4>
                <p className="text-xs text-muted line-clamp-2 leading-relaxed mb-4">
                  {gig.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {gig.skills.slice(0, 3).map((sk) => (
                    <span
                      key={sk.id}
                      className="text-[10px] font-medium px-2 py-0.5 rounded bg-primary-50 text-primary"
                    >
                      {sk.skill.name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-muted block">Budget</span>
                  <span className="font-extrabold text-foreground">
                    {formatCurrency(gig.minBudget)} - {formatCurrency(gig.maxBudget)}
                  </span>
                </div>
                <Link
                  href={`/gigs/${gig.id}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
        )}
      </section>

      <CampusEvents />

      {/* Campus inspiration banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="bg-gradient-to-br from-navy to-[#155A8C] rounded-3xl p-8 sm:p-12 text-white shadow-soft-lg flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-200">A little inspiration</p>
            <blockquote className="text-xl font-semibold leading-relaxed text-white sm:text-2xl">
              “Your skills can take you further than you imagine.”
            </blockquote>
            <blockquote className="border-l-2 border-orange-300/70 pl-4 text-sm leading-relaxed text-white/95 sm:text-base">
              “Big opportunities often start with a small first project.”
            </blockquote>
            <blockquote className="border-l-2 border-orange-300/70 pl-4 text-sm leading-relaxed text-white/95 sm:text-base">
              “Make something. Share it. Let it open the next door.”
            </blockquote>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl max-w-sm text-center space-y-3">
            <h4 className="font-bold text-sm">Ready to build or hire on campus?</h4>
            <p className="text-xs text-white/80 leading-relaxed">
              Join students and campus project leads collaborating with verified university accounts.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Link
                href="/gigs/create"
                className="w-full py-2.5 rounded-xl font-bold text-xs bg-white text-primary hover:bg-slate-100 transition-colors shadow-sm"
              >
                Post a Campus Gig
              </Link>
              <Link
                href="/student"
                className="w-full py-2.5 rounded-xl font-bold text-xs bg-transparent border border-white/40 text-white hover:bg-white/10 transition-colors"
              >
                Create Student Profile
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
