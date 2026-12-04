'use client';

import {  useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function VerificationPage() {
  const { user, authLoading, switchUser } = useAuth();
  const [verification, setVerification] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const refresh = async () => {
    if (authLoading) return;
    if (!user) {
      setLoaded(true);
      return;
    }
    try {
      const response = await fetch('/api/verification', {
        headers: { 'x-user-id': user.id },
        cache: 'no-store',
      });
      const data = await response.json();
      if (response.ok) setVerification(data.verification);
    } catch {
      // Ignore transient load error
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    void refresh();
  }, [authLoading, user?.id]);

  const submit = async (event) => {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setMessage('');
    setIsError(false);

    const form = new FormData(event.currentTarget);
    const idCard = form.get('idCard');
    if (idCard instanceof File && idCard.size > 25 * 1024 * 1024) {
      setIsError(true);
      setMessage('The ID card file must be 25 MB or smaller.');
      setBusy(false);
      return;
    }

    try {
      const response = await fetch('/api/verification', {
        method: 'POST',
        headers: { 'x-user-id': user.id },
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Verification submission failed.');
      setVerification(data.verification);
      setIsError(false);
      setMessage('Your student verification request was uploaded and saved for admin review.');
      await refresh();
      await switchUser(user.id);
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : 'Verification submission failed.');
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return <div className="mx-auto max-w-2xl py-20 text-center text-muted">Loading verification status…</div>;

  if (!user) {
    return (
      <div className="mx-auto max-w-md my-20 rounded-3xl border border-border bg-white p-8 text-center shadow-soft space-y-4">
        <h1 className="text-xl font-black text-foreground">Sign in for LPU verification</h1>
        <p className="text-xs text-muted">Sign in to your student account to upload your ID card for verification.</p>
        <Link href="/sign-in" className="inline-flex rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-hover">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Link href="/student" className="text-xs font-semibold text-primary hover:underline">← Back to student dashboard</Link>
      <section className="mt-5 rounded-3xl border border-border bg-white p-6 shadow-soft sm:p-8">
        <h1 className="text-2xl font-black text-foreground">LPU student verification</h1>
        <p className="mt-2 text-sm text-muted">Submit your registration details and a clear student ID card image or PDF. Your document is stored privately for admin review.</p>

        {verification && verification.status !== 'REJECTED' ? (
          <div className="mt-6 rounded-2xl border border-primary-100 bg-primary-50 p-5 text-sm space-y-2">
            <p className="font-bold text-foreground">Request status: {verification.status}</p>
            <p className="text-muted">
              {verification.status === 'VERIFIED'
                ? 'Your student account is verified.'
                : 'An administrator will review your submission in the Admin Portal.'}
            </p>
            <div className="mt-3 pt-3 border-t border-primary-200/60 text-xs text-foreground space-y-1">
              {verification.registrationNumber && (
                <p><span className="font-semibold text-muted">Registration No:</span> {verification.registrationNumber}</p>
              )}
              {verification.department && (
                <p><span className="font-semibold text-muted">Department:</span> {verification.department} {verification.academicYear ? `(${verification.academicYear})` : ''}</p>
              )}
              {verification.idCardFileName && (
                <p><span className="font-semibold text-muted">Uploaded ID Card:</span> {verification.idCardFileName}</p>
              )}
              {verification.createdAt && (
                <p><span className="font-semibold text-muted">Submitted:</span> {new Date(verification.createdAt).toLocaleString()}</p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {verification?.rejectionReason && <p className="rounded-xl bg-red-50 p-3 text-sm text-error">Previous request: {verification.rejectionReason}</p>}
            <label className="block text-xs font-bold text-foreground">Full name
              <input name="fullName" required defaultValue={user?.name || ''} className="mt-1 w-full rounded-xl border border-border p-3 text-sm" />
            </label>
            <label className="block text-xs font-bold text-foreground">LPU registration number
              <input name="registrationNumber" required className="mt-1 w-full rounded-xl border border-border p-3 text-sm" />
            </label>
            <label className="block text-xs font-bold text-foreground">Department
              <input name="department" required className="mt-1 w-full rounded-xl border border-border p-3 text-sm" />
            </label>
            <label className="block text-xs font-bold text-foreground">Academic year
              <select name="academicYear" required className="mt-1 w-full rounded-xl border border-border bg-white p-3 text-sm">
                <option value="">Select year</option>
                <option>1st Year</option><option>2nd Year</option><option>3rd Year</option><option>4th Year</option><option>Postgraduate</option>
              </select>
            </label>
            <label className="block text-xs font-bold text-foreground">Student ID card (image or PDF, max 25 MB)
              <input name="idCard" type="file" accept="image/*,application/pdf" required className="mt-1 w-full rounded-xl border border-border p-3 text-sm" />
            </label>
            {message && (
              <p role="status" className={`text-sm font-medium ${isError ? 'text-error' : 'text-success'}`}>
                {message}
              </p>
            )}
            <button disabled={busy} className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">
              {busy ? 'Uploading & Submitting…' : 'Submit for verification'}
            </button>
          </form>
        )}
        {message && verification && verification.status !== 'REJECTED' && (
          <p role="status" className={`mt-4 text-sm font-medium ${isError ? 'text-error' : 'text-success'}`}>
            {message}
          </p>
        )}
      </section>
    </div>
  );
}
