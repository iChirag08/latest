'use client';

import { useState } from 'react';
import { SignUp } from '@clerk/nextjs';
import { Briefcase, GraduationCap } from 'lucide-react';

export default function SignUpPage() {
  const [role, setRole] = useState('STUDENT');

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col items-center justify-center gap-6 px-4 py-12">
      <div className="w-full max-w-md space-y-2.5">
        <span className="block text-xs font-bold uppercase tracking-wider text-muted">
          Step 1: Choose Your Account Role
        </span>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('STUDENT')}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              role === 'STUDENT'
                ? 'border-primary bg-primary-50 text-primary shadow-sm'
                : 'border-border bg-white text-muted hover:text-foreground'
            }`}
          >
            <GraduationCap className="w-4 h-4 mb-1.5" />
            <span className="block text-xs font-bold text-foreground">Student Freelancer</span>
            <span className="block text-[11px] text-muted mt-0.5">Apply to gigs & build portfolio</span>
          </button>

          <button
            type="button"
            onClick={() => setRole('CLIENT')}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              role === 'CLIENT'
                ? 'border-primary bg-primary-50 text-primary shadow-sm'
                : 'border-border bg-white text-muted hover:text-foreground'
            }`}
          >
            <Briefcase className="w-4 h-4 mb-1.5" />
            <span className="block text-xs font-bold text-foreground">Client / Hirer</span>
            <span className="block text-[11px] text-muted mt-0.5">Post gigs, hire & pay talent</span>
          </button>
        </div>
      </div>

      <SignUp
        routing="path"
        path="/sign-up"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/dashboard"
        unsafeMetadata={{ campuscraftRole: role }}
      />
    </div>
  );
}
