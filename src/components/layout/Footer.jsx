import React from 'react';
import Link from 'next/link';
import { Shield, Heart, GraduationCap, Mail } from 'lucide-react';
import BrandMark from '@/components/BrandMark';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-border mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
          {/* Brand Info */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center space-x-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white">
                <BrandMark className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-foreground">
                Campus<span className="text-primary">Craft</span>
              </span>
            </Link>
            <p className="text-xs text-muted leading-relaxed mb-4">
              "Skills Meet Opportunity. Talent Builds Together." The verified campus freelancing marketplace connecting ambitious students with real opportunities.
            </p>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-[11px] text-muted font-medium">
              <Shield className="w-3.5 h-3.5 text-primary" />
              <span>Campus Verified Community</span>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3">
              Popular Categories
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li><Link href="/gigs?category=Web+Development" className="hover:text-primary transition-colors">Web Development</Link></li>
              <li><Link href="/gigs?category=App+Development" className="hover:text-primary transition-colors">App Development</Link></li>
              <li><Link href="/gigs?category=UI%2FUX+Design" className="hover:text-primary transition-colors">UI/UX Design</Link></li>
              <li><Link href="/gigs?category=Graphic+Design" className="hover:text-primary transition-colors">Graphic Design</Link></li>
              <li><Link href="/gigs?category=Data+Science" className="hover:text-primary transition-colors">Data Science & AI</Link></li>
            </ul>
          </div>

          {/* For Students & Clients */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3">
              Platform Modules
            </h4>
            <ul className="space-y-2 text-xs text-muted">
              <li><Link href="/student" className="hover:text-primary transition-colors">Skill & Portfolio Service</Link></li>
              <li><Link href="/gigs" className="hover:text-primary transition-colors">Gig & Matching Engine</Link></li>
              <li><Link href="/student" className="hover:text-primary transition-colors">Work Agreement & Milestones</Link></li>
              <li><Link href="/freelancers" className="hover:text-primary transition-colors">Verified Student Showcase</Link></li>
              <li><Link href="/reviews" className="hover:text-primary transition-colors">Client Reviews & Ratings</Link></li>
              <li><Link href="/eligibility" className="hover:text-primary transition-colors">LPU Eligibility Criteria Test</Link></li>
              <li><Link href="/payments" className="hover:text-primary transition-colors">Payment Gateway & Escrow</Link></li>
              <li><Link href="/gigs/create" className="hover:text-primary transition-colors">Post Campus Requirements</Link></li>
            </ul>
          </div>

          {/* Academic & University Trust */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3">
              Campus Trust
            </h4>
            <p className="text-xs text-muted leading-relaxed mb-3">
              Designed with strict campus verification, institutional email authentication, transparent milestone agreements, and verified feedback loops.
            </p>
            <div className="flex items-center space-x-2 text-[11px] text-muted">
              <GraduationCap className="w-4 h-4 text-primary" />
              <span>Institutional Email Domain Verification</span>
            </div>
          </div>

          {/* Client Support */}
          <div>
            <h4 className="font-bold text-xs uppercase tracking-wider text-foreground mb-3">
              Client Support
            </h4>
            <p className="text-xs text-muted leading-relaxed mb-3">
              Need help with CampusCraft? Email our assistant professor for support.
            </p>
            <a
              href="https://outlook.live.com/mail/0/deeplink/compose?to=pundirakash%40outlook.com"
              className="inline-flex items-center gap-2 text-xs text-primary hover:underline"
            >
              <Mail className="w-4 h-4" />
              pundirakash@outlook.com
            </a>
          </div>
        </div>

        <div className="pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between text-xs text-muted">
          <p>© {new Date().getFullYear()} CampusCraft (P25). All rights reserved.</p>
          <div className="flex items-center space-x-6 mt-4 sm:mt-0">
            <span className="flex items-center space-x-1">
              <span>Crafted for university talent with</span>
              <Heart className="w-3.5 h-3.5 text-error fill-error inline" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
