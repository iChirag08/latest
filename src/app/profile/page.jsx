'use client';

import {   useEffect, useState } from 'react';
import { Camera, CheckCircle2, LoaderCircle, UserRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function ProfilePage() {
  const { user, authLoading, switchUser } = useAuth();
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    fetch('/api/profile', { headers: { 'x-user-id': user.id }, cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || 'Could not load your profile.');
        if (!cancelled) {
          setBio(result.data.profile?.bio || '');
          setAvatarUrl(result.data.profile?.user?.avatarUrl || user.avatarUrl || '');
        }
      })
      .catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load your profile.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [authLoading, user?.id]);

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const selectPhoto = (event) => {
    const selected = event.target.files?.[0] || null;
    setFile(selected);
    setNotice('');
    setError('');
    setPreviewUrl(selected ? URL.createObjectURL(selected) : '');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      if (file) {
        const form = new FormData();
        form.set('avatar', file);
        const upload = await fetch('/api/profile/avatar', { method: 'POST', headers: { 'x-user-id': user.id }, body: form });
        const uploadResult = await upload.json();
        if (!upload.ok || !uploadResult.success) throw new Error(uploadResult.error || 'Could not upload profile picture.');
        setAvatarUrl(uploadResult.data.user.avatarUrl);
        setFile(null);
      }

      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-user-id': user.id },
        body: JSON.stringify({ bio }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Could not save your bio.');
      await switchUser(user.id);
      setNotice('Your profile has been updated.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-muted">Loading your profile…</div>;
  if (!user) return <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-muted">Sign in to edit your profile.</div>;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-slate-50 px-4 py-10 sm:px-6">
      <form onSubmit={saveProfile} className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-border bg-white shadow-soft">
        <div className="border-b border-border px-6 py-6 sm:px-8">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">Your account</p>
          <h1 className="mt-1 text-2xl font-black text-foreground">Edit profile</h1>
          <p className="mt-2 text-sm text-muted">Add a photo and short bio so students and clients know who they’re working with.</p>
        </div>
        <div className="space-y-6 px-6 py-7 sm:px-8">
          <div className="flex items-center gap-5">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-50 text-primary">
              {(previewUrl || avatarUrl) ? <img src={previewUrl || avatarUrl} alt="Profile preview" className="h-full w-full object-cover" /> : <UserRound className="h-10 w-10" />}
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-bold text-foreground hover:bg-slate-50">
              <Camera className="h-4 w-4" /> Choose photo
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={selectPhoto} className="sr-only" />
            </label>
            <span className="text-xs text-muted">Image, up to 5 MB</span>
          </div>

          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <p className="text-sm font-bold text-foreground">{user.name}</p>
            <p className="mt-0.5 text-xs text-muted">{user.email}</p>
          </div>

          <label className="block text-sm font-bold text-foreground">Bio
            <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={1000} rows={5} placeholder="Tell people about your experience, interests, or the work you’re looking for…" className="mt-2 w-full resize-y rounded-xl border border-border p-3 text-sm font-normal text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
            <span className="mt-1 block text-right text-xs font-normal text-muted">{bio.length}/1000</span>
          </label>

          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-error">{error}</p>}
          {notice && <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4" />{notice}</p>}
          <button disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">
            {saving && <LoaderCircle className="h-4 w-4 animate-spin" />}{saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </main>
  );
}
