'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {  CheckCircle2, ChevronLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/login"
          className="inline-flex items-center space-x-1 text-xs font-semibold text-muted hover:text-primary transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Login</span>
        </Link>

        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-border shadow-soft space-y-5">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-bold text-foreground">Reset Password</h2>
            <p className="text-xs text-muted">
              Enter your verified university email to receive recovery instructions.
            </p>
          </div>

          {submitted ? (
            <div className="p-6 bg-green-50 border border-green-200 rounded-2xl text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
              <h3 className="font-bold text-sm text-green-900">Recovery Email Dispatched</h3>
              <p className="text-xs text-green-800 leading-relaxed">
                If an active account exists for <strong>{email}</strong>, a password reset link has been sent.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  University Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@university.edu"
                  required
                  className="w-full p-2.5 text-xs rounded-xl border border-border focus:ring-2 focus:ring-primary/20 focus:border-primary text-foreground"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all"
              >
                Send Recovery Link
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
