'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { useAuth } from '@/context/AuthContext';
import {
  Sparkles,
  ChevronLeft,
  
  
  AlertCircle,
  Briefcase,
  
  
} from 'lucide-react';

export default function CreateGigPage() {
  const router = useRouter();
  const { user, authLoading } = useAuth();
  const { isSignedIn } = useUser();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [budgetType, setBudgetType] = useState('FIXED');
  const [minBudget, setMinBudget] = useState('2000');
  const [maxBudget, setMaxBudget] = useState('3500');
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [estimatedDuration, setEstimatedDuration] = useState('7 days');
  const [experienceRequirement, setExperienceRequirement] = useState('INTERMEDIATE');
  const [freelancersNeeded, setFreelancersNeeded] = useState('1');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [skillNames, setSkillNames] = useState([
    'HTML',
    'CSS',
    'JavaScript',
    'React',
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const categories = [
    'Web Development',
    'App Development',
    'Programming',
    'UI/UX Design',
    'Graphic Design',
    'Video Editing',
    'Content Writing',
    'Digital Marketing',
    'Data Science',
    'AI/ML',
    'Photography',
    'Business and Research',
  ];

  const handleAddSkill = () => {
    if (skillInput.trim() && !skillNames.includes(skillInput.trim())) {
      setSkillNames([...skillNames, skillInput.trim()]);
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill) => {
    setSkillNames(skillNames.filter((s) => s !== skill));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user && !isSignedIn) {
      setError('Sign in before publishing a gig.');
      return;
    }
    if (authLoading && !user) {
      setError('Still loading your session. Please try again in a moment.');
      return;
    }
    if (title.trim().length < 5) {
      setError('Project title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Project description must be at least 10 characters.');
      return;
    }
    setLoading(true);
    setError(null);

    if (parseFloat(maxBudget) < parseFloat(minBudget)) {
      setError('Maximum budget must be greater than or equal to minimum budget.');
      setLoading(false);
      return;
    }

    if (skillNames.length === 0) {
      setError('Please add at least one required skill.');
      setLoading(false);
      return;
    }

    try {
      const headers = {
        'Content-Type': 'application/json',
      };
      if (user?.id) {
        headers['x-user-id'] = user.id;
      }

      const res = await fetch('/api/gigs', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          budgetType,
          minBudget: parseFloat(minBudget),
          maxBudget: parseFloat(maxBudget),
          deadline: new Date(deadline).toISOString(),
          estimatedDuration,
          experienceRequirement,
          freelancersNeeded: parseInt(freelancersNeeded, 10),
          additionalInstructions,
          skillNames,
        }),
      });

      const data = await res.json();
      if (data.success && data.data?.gig) {
        // Redirect to matching engine for this new gig!
        router.push(`/client/matching/${data.data.gig.id}`);
      } else {
        setError(data.error || 'Failed to post gig');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (user && user.role === 'STUDENT') {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 bg-white rounded-3xl border border-border text-center space-y-4 shadow-soft">
        <Briefcase className="w-10 h-10 text-primary mx-auto" />
        <h2 className="text-xl font-bold text-foreground">Client Account Required to Post Gigs</h2>
        <p className="text-xs text-muted leading-relaxed">
          You are currently signed in as a <strong>Student Freelancer</strong>. Students browse open campus gigs and submit proposals, while Clients post project requirements and hire talent.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link href="/gigs" className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover">
            Browse Open Gigs
          </Link>
          <Link href="/student" className="px-4 py-2.5 rounded-xl border border-border text-foreground text-xs font-semibold hover:bg-slate-50">
            Go to Student Hub
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Back button */}
      <Link
        href="/gigs"
        className="inline-flex items-center space-x-1 text-xs font-semibold text-muted hover:text-primary transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>Back to Gigs</span>
      </Link>

      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-border shadow-soft space-y-8">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-primary-50 text-xs font-semibold text-primary mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Campus Marketplace</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
            Publish a Gig
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1 leading-relaxed">
            Add the project details and required skills. Once published, CampusCraft will match it with active student accounts.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-error flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Gig Title */}
          <div>
            <label className="block text-xs font-bold text-foreground mb-1">
              Project Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Build a College Event Website with React"
              required
              className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
            />
          </div>

          {/* Category & Experience Requirement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground bg-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Experience Requirement *
              </label>
              <select
                value={experienceRequirement}
                onChange={(e) => setExperienceRequirement(e.target.value)}
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground bg-white"
              >
                <option value="BEGINNER">Beginner (1st/2nd Year)</option>
                <option value="INTERMEDIATE">Intermediate (Practiced Student)</option>
                <option value="EXPERT">Expert (Advanced / Published Work)</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-foreground mb-1">
              Project Description *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={5}
              required
              placeholder="Provide a comprehensive breakdown of what needs to be built, expected deliverables, and design expectations..."
              className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground leading-relaxed"
            />
          </div>

          {/* Required Skills Tag Input */}
          <div>
            <label className="block text-xs font-bold text-foreground mb-1">
              Required Skills (for Talent Matching) *
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Type a skill (e.g. React, Tailwind CSS, Figma) and press Add"
                className="flex-1 p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-foreground rounded-xl transition-colors"
              >
                Add Skill
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {skillNames.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-semibold bg-primary-50 text-primary border border-primary-100"
                >
                  <span>{sk}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(sk)}
                    className="hover:text-red-500 font-bold ml-1"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Budget Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Minimum Budget (INR) *
              </label>
              <input
                type="number"
                value={minBudget}
                onChange={(e) => setMinBudget(e.target.value)}
                min={500}
                required
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Maximum Budget (INR) *
              </label>
              <input
                type="number"
                value={maxBudget}
                onChange={(e) => setMaxBudget(e.target.value)}
                min={minBudget}
                required
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
              />
            </div>
          </div>

          {/* Deadline & Duration */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Project Deadline *
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Estimated Duration
              </label>
              <input
                type="text"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="e.g. 7 days, 2 weeks"
                className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
              />
            </div>
          </div>

          {/* Additional Instructions */}
          <div>
            <label className="block text-xs font-bold text-foreground mb-1">
              Additional Instructions / Formatting Guidelines (Optional)
            </label>
            <textarea
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              rows={3}
              placeholder="Any specific campus guidelines, club color schemes, or deployment servers..."
              className="w-full p-3 text-xs sm:text-sm rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground leading-relaxed"
            />
          </div>

          <div className="pt-4 flex items-center justify-end space-x-3">
            <Link
              href="/gigs"
              className="px-5 py-3 text-xs font-semibold text-muted hover:text-foreground"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading}
              className="px-7 py-3 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-soft transition-all"
            >
              {loading ? 'Publishing...' : 'Publish Gig & Find Matches →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
