'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  CheckCircle2,
  XCircle,
  GraduationCap,
  ShieldCheck,
  BookOpenCheck,
  Clock,
  AlertCircle,
  ArrowRight,
  Send,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatDate } from '@/lib/utils';

export default function EligibilityPage() {
  const { user, authLoading } = useAuth();

  const [tiers, setTiers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);

  const [registrationNumber, setRegistrationNumber] = useState('');
  const [program, setProgram] = useState('B.Tech Computer Science & Engineering');
  const [semester, setSemester] = useState('6th Semester');
  const [cgpa, setCgpa] = useState('7.6');
  const [tenthPercent, setTenthPercent] = useState('82');
  const [twelfthPercent, setTwelfthPercent] = useState('79');
  const [attendancePercent, setAttendancePercent] = useState('84');
  const [activeBacklogs, setActiveBacklogs] = useState('0');
  const [hasDutyLeaveRelaxation, setHasDutyLeaveRelaxation] = useState(false);
  const [hasDisciplinaryHold, setHasDisciplinaryHold] = useState(false);
  const [answers, setAnswers] = useState({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [latestResult, setLatestResult] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const url = user?.id ? `/api/eligibility?userId=${encodeURIComponent(user.id)}` : '/api/eligibility';
      const res = await fetch(url, {
        headers: user?.id ? { 'x-user-id': user.id } : undefined,
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setTiers(json.data.tiers || []);
        setQuestions(json.data.questions || []);
        setAssessments(json.data.assessments || []);
        setVerification(json.data.verification || null);

        const defaultReg =
          json.data.verification?.registrationNumber || json.data.user?.registrationNumber || '';
        if (defaultReg && !registrationNumber) setRegistrationNumber(defaultReg);
        if (json.data.verification?.department) setProgram(json.data.verification.department);

        if (Array.isArray(json.data.assessments) && json.data.assessments.length > 0 && !latestResult) {
          const top = json.data.assessments[0];
          setLatestResult({
            assessment: top,
            rules: Array.isArray(top.rulesPassedJson) ? top.rulesPassedJson : [],
            quizDetails: Array.isArray(top.answersJson) ? top.answersJson : [],
          });
        }
      }
    } catch (err) {
      console.error('Failed to load eligibility data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      void loadData();
    }
  }, [authLoading, user?.id]);

  const answeredCount = Object.keys(answers).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setError(null);

    if (answeredCount < questions.length) {
      setError(`Please answer all ${questions.length} LPU University Rules questions before submitting.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/eligibility', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          registrationNumber,
          program,
          semester,
          cgpa: Number(cgpa),
          tenthPercent: Number(tenthPercent),
          twelfthPercent: Number(twelfthPercent),
          attendancePercent: Number(attendancePercent),
          activeBacklogs: Number(activeBacklogs),
          hasDutyLeaveRelaxation,
          hasDisciplinaryHold,
          answers,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || 'Could not evaluate eligibility criteria.');
        return;
      }

      setLatestResult(json.data);
      await loadData();
    } catch {
      setError('Network error while saving eligibility assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 border border-primary/20 text-xs font-semibold text-primary">
            <GraduationCap className="w-4 h-4" />
            <span>Lovely Professional University • Placement & Campus Policy</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight">
            LPU Eligibility Criteria & Readiness Test
          </h1>
          <p className="text-sm text-muted max-w-2xl">
            Verify your academic standing against official LPU placement & attendance rules, complete the policy readiness assessment, and save your result to your student record ahead of upcoming placement drives.
          </p>
        </div>

        <Link
          href="/verification"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-white text-xs font-bold text-foreground hover:bg-slate-50 shadow-sm self-start md:self-auto"
        >
          <ShieldCheck className="w-4 h-4 text-primary" />
          <span>
            ID Status: {verification?.status === 'VERIFIED' || user?.isCampusVerified ? 'Verified' : 'Verify LPU ID'}
          </span>
        </Link>
      </div>

      {/* University Rules Matrix */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {tiers.map((tier, idx) => (
          <div
            key={tier.tier}
            className="card-hover-lift bg-white rounded-2xl p-5 border border-border shadow-soft relative overflow-hidden space-y-3"
          >
            <div
              className={`absolute inset-x-0 top-0 h-1 ${
                idx === 0
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                  : idx === 1
                  ? 'bg-gradient-to-r from-secondary to-cyan-400'
                  : 'bg-gradient-to-r from-primary to-amber-400'
              }`}
            />
            <h2 className="text-sm font-bold text-foreground pt-1">{tier.tier}</h2>
            <ul className="space-y-1.5 text-xs text-muted">
              <li><strong className="text-foreground">CGPA:</strong> {tier.cgpa}</li>
              <li><strong className="text-foreground">10th & 12th:</strong> {tier.academics}</li>
              <li><strong className="text-foreground">Backlogs:</strong> {tier.backlogs}</li>
              <li><strong className="text-foreground">Attendance:</strong> {tier.attendance}</li>
            </ul>
          </div>
        ))}
      </section>

      {/* Latest Saved Assessment Verdict */}
      {latestResult?.assessment && (
        <section
          className={`rounded-3xl border p-6 sm:p-8 shadow-soft space-y-6 ${
            latestResult.assessment.overallEligible
              ? 'bg-green-50/60 border-green-200'
              : 'bg-amber-50/70 border-amber-200'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
                {latestResult.assessment.overallEligible ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-amber-600" />
                )}
                <span>Saved Placement Eligibility Result</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                {latestResult.assessment.eligibleTier}
              </h2>
              <p className="text-xs text-muted">{latestResult.assessment.summary}</p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="bg-white rounded-2xl px-4 py-3 border border-border text-center">
                <span className="text-[10px] uppercase font-bold text-muted block">Rules Quiz</span>
                <span className="text-lg font-extrabold text-primary">
                  {latestResult.assessment.quizScore} / {latestResult.assessment.quizTotal}
                </span>
              </div>
              <div className="bg-white rounded-2xl px-4 py-3 border border-border text-center">
                <span className="text-[10px] uppercase font-bold text-muted block">CGPA / Att.</span>
                <span className="text-lg font-extrabold text-foreground">
                  {latestResult.assessment.cgpa} / {latestResult.assessment.attendancePercent}%
                </span>
              </div>
            </div>
          </div>

          {latestResult.rules?.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {latestResult.rules.map((rule) => (
                <div
                  key={rule.code}
                  className="bg-white rounded-2xl p-4 border border-border flex items-start gap-3"
                >
                  {rule.passed ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-error shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground">{rule.label}</p>
                    <p className="text-[11px] text-muted mt-0.5">Actual: {rule.actual}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Rule: {rule.required}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {latestResult.quizDetails?.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-border space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                University Rules Answer Review
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {latestResult.quizDetails.map((item, idx) => (
                  <div key={item.id || idx} className="p-3 rounded-xl bg-slate-50 border border-border text-xs space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      {item.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-error shrink-0" />
                      )}
                      <span>Q{idx + 1}: {item.isCorrect ? 'Correct' : 'Needs Review'}</span>
                    </div>
                    <p className="text-[11px] text-muted leading-relaxed">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive Eligibility Form + Rules Test */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-6">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-border">
            <div>
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <BookOpenCheck className="w-5 h-5 text-primary" />
                <span>Take LPU Eligibility Assessment</span>
              </h2>
              <p className="text-xs text-muted mt-0.5">
                All results are saved permanently in your CampusCraft database record.
              </p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary-50 text-primary">
              Quiz: {answeredCount} / {questions.length}
            </span>
          </div>

          {!user ? (
            <div className="rounded-2xl bg-slate-50 border border-border p-8 text-center space-y-4">
              <GraduationCap className="w-10 h-10 text-primary mx-auto" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">Sign in to Take & Save Your Eligibility Test</h3>
                <p className="text-xs text-muted max-w-md mx-auto">
                  Your LPU academic criteria & quiz score are evaluated server-side and linked to your verified student record.
                </p>
              </div>
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover"
              >
                <span>Sign In to Continue</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Academic & University Standing */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  1. Academic & Attendance Profile (LPU Records)
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="block text-xs font-semibold text-foreground">
                    LPU Registration No *
                    <input
                      type="text"
                      value={registrationNumber}
                      onChange={(e) => setRegistrationNumber(e.target.value)}
                      placeholder="e.g. 12409735"
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-foreground">
                    Program / Department *
                    <input
                      type="text"
                      value={program}
                      onChange={(e) => setProgram(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-foreground">
                    Current Semester *
                    <select
                      value={semester}
                      onChange={(e) => setSemester(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    >
                      <option>1st Semester</option>
                      <option>2nd Semester</option>
                      <option>3rd Semester</option>
                      <option>4th Semester</option>
                      <option>5th Semester</option>
                      <option>6th Semester</option>
                      <option>7th Semester</option>
                      <option>8th Semester</option>
                      <option>Postgraduate</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  <label className="block text-xs font-semibold text-foreground">
                    CGPA (0–10) *
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={cgpa}
                      onChange={(e) => setCgpa(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-foreground">
                    10th % *
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={tenthPercent}
                      onChange={(e) => setTenthPercent(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-foreground">
                    12th / Dip. % *
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={twelfthPercent}
                      onChange={(e) => setTwelfthPercent(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-foreground">
                    Attendance % *
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={attendancePercent}
                      onChange={(e) => setAttendancePercent(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-foreground">
                    Active Backlogs
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={activeBacklogs}
                      onChange={(e) => setActiveBacklogs(e.target.value)}
                      required
                      className="mt-1 w-full rounded-xl border border-border bg-slate-50 px-3 py-2 text-sm text-foreground"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDutyLeaveRelaxation}
                      onChange={(e) => setHasDutyLeaveRelaxation(e.target.checked)}
                      className="rounded border-border text-primary"
                    />
                    <span>Approved Duty / Medical Leave Attendance Relaxation (65%+ threshold)</span>
                  </label>

                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasDisciplinaryHold}
                      onChange={(e) => setHasDisciplinaryHold(e.target.checked)}
                      className="rounded border-border text-primary"
                    />
                    <span>Currently have an active UMC / Disciplinary Hold</span>
                  </label>
                </div>
              </div>

              {/* Step 2: University Rules Quiz */}
              <div className="space-y-4 pt-4 border-t border-border">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
                  2. LPU University Rules & Placement Policy Quiz ({questions.length} Questions)
                </h3>

                {loading ? (
                  <div className="h-40 rounded-2xl bg-slate-100 animate-pulse" />
                ) : (
                  <div className="space-y-4">
                    {questions.map((q, idx) => (
                      <div key={q.id} className="p-4 rounded-2xl bg-slate-50 border border-border space-y-3">
                        <p className="text-sm font-bold text-foreground">
                          Q{idx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const selected = answers[q.id] === optIdx;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                className={`p-3 rounded-xl border text-left text-xs font-medium transition-all ${
                                  selected
                                    ? 'bg-primary-50 border-primary text-primary font-bold shadow-sm'
                                    : 'bg-white border-border text-foreground hover:border-slate-300'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-error flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary-hover disabled:opacity-60 shadow-sm transition-all"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Evaluating & Saving...' : 'Submit & Save Eligibility Result'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Saved Attempt History Sidebar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-muted flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span>Saved Assessment History</span>
            </h2>

            {!user ? (
              <p className="text-xs text-muted">Sign in to view your saved university eligibility evaluations.</p>
            ) : assessments.length === 0 ? (
              <p className="text-xs text-muted">
                No eligibility test attempts saved yet. Complete the test to record your official baseline.
              </p>
            ) : (
              <div className="space-y-3">
                {assessments.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setLatestResult({
                        assessment: item,
                        rules: Array.isArray(item.rulesPassedJson) ? item.rulesPassedJson : [],
                        quizDetails: Array.isArray(item.answersJson) ? item.answersJson : [],
                      })
                    }
                    className="w-full text-left p-3.5 rounded-2xl bg-slate-50 border border-border hover:border-primary/40 transition-all space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.overallEligible
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.overallEligible ? 'ELIGIBLE' : 'ACTION NEEDED'}
                      </span>
                      <span className="text-[10px] text-muted">{formatDate(item.createdAt)}</span>
                    </div>
                    <p className="text-xs font-bold text-foreground line-clamp-1">{item.eligibleTier}</p>
                    <p className="text-[11px] text-muted">
                      CGPA {item.cgpa} • Att. {item.attendancePercent}% • Quiz {item.quizScore}/{item.quizTotal}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl p-6 border border-border shadow-soft space-y-3">
            <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>Upcoming LPU Placement Drives</span>
            </div>
            <p className="text-xs text-muted leading-relaxed">
              Track live placement announcements, hiring MoUs, and corporate campus updates directly from LPU Happenings.
            </p>
            <Link
              href="/#lpu-events"
              className="inline-flex items-center gap-1 text-xs font-bold text-secondary hover:underline"
            >
              <span>View LPU Placements & Events Feed</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
