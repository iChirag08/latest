'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Code2, ShieldCheck, Sparkles } from 'lucide-react';

export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] select-none py-4">
      {/* Ambient Radial Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-primary/20 via-secondary/15 to-amber-300/20 blur-3xl animate-pulse-slow"
      />

      {/* Main Showcase Card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative rounded-3xl border border-border bg-white/95 p-6 shadow-soft-lg backdrop-blur-md"
      >
        {/* Top Window Chrome + Live Match Pill */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="ml-2 text-[11px] font-bold tracking-wide text-muted">
              CampusCraft Match Engine
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-bold text-success border border-green-200">
            <span className="h-1.5 w-1.5 rounded-full bg-green-500 animate-ping" />
            Live Campus Sync
          </span>
        </div>

        {/* Custom Vector Campus Collaboration Graphic */}
        <div className="my-5 overflow-hidden rounded-2xl border border-border bg-slate-50/70 p-4">
          <svg
            viewBox="0 0 420 175"
            className="h-auto w-full"
            role="img"
            aria-label="Student freelancers connecting with campus clients through verified milestones"
          >
            <defs>
              <linearGradient id="ccGradOrange" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F68121" />
                <stop offset="100%" stopColor="#FFA95B" />
              </linearGradient>
              <linearGradient id="ccGradBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1779BA" />
                <stop offset="100%" stopColor="#0F3D64" />
              </linearGradient>
              <linearGradient id="ccLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#F68121" />
                <stop offset="50%" stopColor="#1779BA" />
                <stop offset="100%" stopColor="#15803D" />
              </linearGradient>
            </defs>

            {/* Connecting Orbital Curves */}
            <path
              d="M 88 88 C 145 28, 275 28, 332 88"
              fill="none"
              stroke="url(#ccLineGrad)"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
            <path
              d="M 88 94 C 145 148, 275 148, 332 94"
              fill="none"
              stroke="url(#ccLineGrad)"
              strokeWidth="2"
              strokeOpacity="0.45"
            />

            {/* Left Node: Verified Student */}
            <g transform="translate(22, 46)">
              <rect width="108" height="84" rx="16" fill="url(#ccGradOrange)" opacity="0.14" />
              <circle cx="54" cy="30" r="18" fill="url(#ccGradOrange)" />
              <path
                d="M46 30 l5 5 l11 -11"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect x="20" y="56" width="68" height="8" rx="4" fill="#F68121" opacity="0.75" />
              <rect x="30" y="69" width="48" height="6" rx="3" fill="#64748B" opacity="0.45" />
            </g>

            {/* Center Node: Smart Matching Hub */}
            <g transform="translate(166, 36)">
              <circle cx="44" cy="52" r="36" fill="url(#ccGradBlue)" opacity="0.14" />
              <circle cx="44" cy="52" r="24" fill="url(#ccGradBlue)" />
              <text
                x="44"
                y="56"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="800"
                fontFamily="Inter, sans-serif"
              >
                70/20/10
              </text>
              <rect x="12" y="96" width="64" height="16" rx="8" fill="#1779BA" opacity="0.16" />
              <text
                x="44"
                y="107"
                textAnchor="middle"
                fill="#1779BA"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
              >
                MATCH ENGINE
              </text>
            </g>

            {/* Right Node: Campus Client & Escrow */}
            <g transform="translate(290, 46)">
              <rect width="108" height="84" rx="16" fill="url(#ccGradBlue)" opacity="0.12" />
              <circle cx="54" cy="30" r="18" fill="#15803D" />
              <text
                x="54"
                y="35"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="14"
                fontWeight="800"
                fontFamily="Inter, sans-serif"
              >
                ₹
              </text>
              <rect x="20" y="56" width="68" height="8" rx="4" fill="#15803D" opacity="0.75" />
              <rect x="28" y="69" width="52" height="6" rx="3" fill="#64748B" opacity="0.45" />
            </g>
          </svg>
        </div>

        {/* Bottom Progress & Milestone Bar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <Code2 className="h-4 w-4 text-primary" />
              <span>College Fest Web Portal</span>
            </span>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-[10px] font-extrabold text-primary">
              3/3 Milestones Approved
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <motion.div
              initial={{ width: '0%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.2, delay: 0.25, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-primary via-secondary to-emerald-500"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>LPU Verified Student · Escrow Protected</span>
            <span className="font-extrabold text-success">₹2,500 Released</span>
          </div>
        </div>
      </motion.div>

      {/* Floating Badge 1: Top-Right Match Score */}
      <motion.div
        initial={{ opacity: 0, x: 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="animate-float-slow absolute -right-2 -top-2 sm:-right-5 sm:-top-3 flex items-center gap-2 rounded-2xl border border-border bg-white px-3.5 py-2.5 shadow-soft-md"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-50 text-primary">
          <Sparkles className="h-4 w-4" />
        </span>
        <div>
          <span className="block text-[9px] font-extrabold uppercase tracking-wider text-muted">Skill Match</span>
          <span className="block text-xs font-extrabold text-foreground">98% Top Fit</span>
        </div>
      </motion.div>

      {/* Floating Badge 2: Bottom-Left Trust */}
      <motion.div
        initial={{ opacity: 0, x: -14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="animate-float-delayed absolute -left-2 -bottom-2 sm:-left-5 sm:-bottom-3 flex items-center gap-2 rounded-2xl border border-border bg-white px-3.5 py-2.5 shadow-soft-md"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-green-50 text-success">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div>
          <span className="block text-[9px] font-extrabold uppercase tracking-wider text-muted">Campus Trust</span>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-foreground">
            Verified ID <CheckCircle2 className="h-3.5 w-3.5 text-success" />
          </span>
        </div>
      </motion.div>
    </div>
  );
}
