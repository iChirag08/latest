'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useUser, useClerk } from '@clerk/nextjs';
import { useAuth } from '@/context/AuthContext';
import {
  Bell,
  MessageSquare,
  PlusCircle,
  LayoutDashboard,
  ShieldCheck,
  CheckCircle2,
  ChevronDown,
  UserCheck,
  LogOut,
  Star,
  CreditCard,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { getInitials, formatRelativeTime } from '@/lib/utils';
import BrandMark from '@/components/BrandMark';

export default function Navbar() {
  const { user, activeRole, switchActiveRole, logout, unreadNotifications, refreshNotifications } = useAuth();
  const clerk = useClerk();
  const { isSignedIn, user: clerkUser } = useUser();
  const accountName = clerkUser?.fullName || user?.name || '';
  const accountEmail = clerkUser?.primaryEmailAddress?.emailAddress || user?.email || '';
  const accountImage = user?.avatarUrl || clerkUser?.imageUrl;
  const pathname = usePathname();
  const path = pathname || '';
  const router = useRouter();

  const [notifOpen, setNotifOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const enabled = window.localStorage.getItem('campuscraft-theme') === 'dark';
    setDarkMode(enabled);
    document.documentElement.classList.toggle('dark', enabled);
  }, []);

  const toggleTheme = () => {
    const enabled = !darkMode;
    setDarkMode(enabled);
    document.documentElement.classList.toggle('dark', enabled);
    window.localStorage.setItem('campuscraft-theme', enabled ? 'dark' : 'light');
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (userRef.current && !userRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/notifications?userId=${user.id}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.notifications)) {
        setNotifications(data.data.notifications);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleNotificationClick = async (notification) => {
    setNotifOpen(false);
    if (!user || notification.isRead) return;
    try {
      await fetch(`/api/notifications/${notification.id}`, {
        method: 'PATCH',
        headers: { 'x-user-id': user.id },
      });
      setNotifications((prev) => prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n)));
      refreshNotifications();
    } catch {
      // Ignore background read failure
    }
  };

  const handleSignOut = async () => {
    logout();
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    if (isSignedIn) {
      await clerk.signOut({ redirectUrl: '/' });
    } else {
      router.push('/');
    }
  };

  const toggleNotifications = () => {
    if (!notifOpen) {
      loadNotifications();
    }
    setNotifOpen(!notifOpen);
  };

  const markAllRead = async () => {
    if (!user) return;
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'x-user-id': user.id },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      refreshNotifications();
    } catch (e) {
      console.error(e);
    }
  };

  const isAdmin = user?.role === 'ADMIN';
  const isClientAccount = user?.role === 'CLIENT';
  const isStudentAccount = user?.role === 'STUDENT';
  const effectiveRole = isClientAccount ? 'CLIENT' : isStudentAccount ? 'STUDENT' : activeRole;
  const workspaceHref = effectiveRole === 'CLIENT' ? '/client' : '/student';
  const workspaceLabel = effectiveRole === 'CLIENT' ? 'Client Hub' : 'Student Hub';
  const canPostGig = !user || isClientAccount || isAdmin;

  const navItems = [
    { label: 'Analytics', href: '/dashboard', active: path === '/dashboard' },
    { label: 'Gigs', href: '/gigs', active: path.startsWith('/gigs') && path !== '/gigs/create' },
    { label: 'Talent', href: '/freelancers', active: path.startsWith('/freelancers') },
    { label: 'Reviews', href: '/reviews', active: path.startsWith('/reviews') },
    { label: 'Eligibility', href: '/eligibility', active: path.startsWith('/eligibility') },
    { label: 'Payments', href: '/payments', active: path.startsWith('/payments') },
    ...(!isAdmin
      ? [{ label: workspaceLabel, href: workspaceHref, active: path.startsWith('/student') || path.startsWith('/client') }]
      : []),
    ...(isAdmin
      ? [{ label: 'Admin', href: '/admin', active: path.startsWith('/admin'), isAdmin: true }]
      : []),
  ];

  const handleRoleSwitch = (nextRole) => {
    switchActiveRole(nextRole);
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    router.push(nextRole === 'CLIENT' ? '/client' : '/student');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-white/90 backdrop-blur-xl shadow-soft transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left: Brand + Primary Navigation */}
          <div className="flex items-center gap-4 xl:gap-6 shrink-0">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-soft group-hover:scale-105 transition-transform">
                <BrandMark className="w-5 h-5" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-extrabold text-lg xl:text-xl tracking-tight text-foreground">
                  Campus<span className="text-primary">Craft</span>
                </span>
                <span className="hidden xl:block text-[10px] uppercase tracking-widest text-muted font-semibold mt-0.5">
                  Campus Talent
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Main navigation">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-2 xl:px-2.5 py-2 rounded-xl text-[13px] xl:text-sm font-medium transition-all whitespace-nowrap ${
                    item.active
                      ? item.isAdmin
                        ? 'text-purple-700 bg-purple-50 font-semibold'
                        : 'text-primary bg-primary-50 font-semibold'
                      : 'text-muted hover:text-foreground hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                  {item.active && (
                    <span
                      className={`absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full ${
                        item.isAdmin ? 'bg-purple-600' : 'bg-primary'
                      }`}
                    />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: CTA + Utility Controls + Account */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {canPostGig && (
              <>
                <Link
                  href="/gigs/create"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-primary text-white hover:bg-primary-hover shadow-sm transition-all whitespace-nowrap"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Post a Gig</span>
                </Link>
                <span className="h-5 w-px bg-border mx-0.5" aria-hidden="true" />
              </>
            )}

            {/* Utility Icon Cluster */}
            <div className="flex items-center gap-1">
              <Link
                href="/messages"
                className={`w-9 h-9 rounded-xl inline-flex items-center justify-center transition-colors ${
                  path === '/messages'
                    ? 'text-primary bg-primary-50'
                    : 'text-muted hover:text-foreground hover:bg-slate-100'
                }`}
                title="Messages"
                aria-label="Campus Messaging"
              >
                <MessageSquare className="w-[18px] h-[18px]" />
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-muted hover:bg-slate-100 hover:text-foreground transition-colors"
              >
                {darkMode ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
              </button>

              {(isSignedIn || user) && (
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={toggleNotifications}
                    className={`relative w-9 h-9 rounded-xl inline-flex items-center justify-center transition-colors ${
                      notifOpen
                        ? 'text-primary bg-primary-50'
                        : 'text-muted hover:text-foreground hover:bg-slate-100'
                    }`}
                    title="Notifications"
                    aria-label="Notifications"
                  >
                    <Bell className="w-[18px] h-[18px]" />
                    {unreadNotifications > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error ring-2 ring-white animate-pulse" />
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-soft-lg border border-border p-4 z-50">
                      <div className="flex items-center justify-between pb-3 border-b border-border">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">Notifications</span>
                          {unreadNotifications > 0 && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-primary-50 text-primary font-semibold">
                              {unreadNotifications} new
                            </span>
                          )}
                        </div>
                        {unreadNotifications > 0 && (
                          <button
                            type="button"
                            onClick={markAllRead}
                            className="text-xs text-primary hover:underline font-medium"
                          >
                            Mark all as read
                          </button>
                        )}
                      </div>

                      <div className="divide-y divide-border max-h-80 overflow-y-auto mt-2">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-xs text-muted">
                            No notifications yet.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <Link
                              key={n.id}
                              href={n.link || '#'}
                              onClick={() => handleNotificationClick(n)}
                              className={`block p-3 rounded-xl hover:bg-slate-50 transition-colors text-left ${
                                !n.isRead ? 'bg-primary-50/40' : ''
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-xs text-foreground">{n.title}</span>
                                <span className="text-[10px] text-muted shrink-0">
                                  {formatRelativeTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-muted mt-1 leading-relaxed">{n.description}</p>
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Auth Controls / Account Menu */}
            {!isSignedIn && !user ? (
              <div className="flex items-center gap-2 pl-1">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center h-9 px-3.5 rounded-xl text-xs font-semibold text-foreground border border-border hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  className="inline-flex items-center h-9 px-3.5 rounded-xl text-xs font-semibold bg-navy text-white hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Create account
                </Link>
              </div>
            ) : (
              <div className="flex items-center gap-2 pl-1">
                {/* User Dropdown (Role Switcher lives cleanly inside menu so navbar stays spacious) */}
                <div className="relative" ref={userRef}>
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="h-9 flex items-center gap-2 pl-1.5 pr-2.5 rounded-full border border-border hover:border-slate-300 transition-all bg-white"
                  >
                    <div className="w-6 h-6 rounded-full bg-primary-100 text-primary flex items-center justify-center font-bold text-[11px] overflow-hidden">
                      {accountImage ? (
                        <img src={accountImage} alt={accountName} className="w-full h-full object-cover" />
                      ) : (
                        getInitials(accountName || 'CC')
                      )}
                    </div>
                    <span className="text-xs font-semibold text-foreground max-w-[88px] truncate">
                      {accountName.split(' ')[0] || 'Account'}
                    </span>
                    <span className="hidden xl:inline-flex text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-muted">
                      {isAdmin ? 'Admin' : effectiveRole === 'CLIENT' ? 'Client' : 'Student'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-muted" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-soft-lg border border-border p-3 z-50">
                      <div className="p-2.5 border-b border-border space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground truncate">{accountName}</span>
                          {user?.isCampusVerified && (
                            <span className="inline-flex items-center text-[10px] text-success font-semibold bg-green-50 px-1.5 py-0.5 rounded-full border border-green-200 shrink-0">
                              <CheckCircle2 className="w-3 h-3 mr-0.5" /> Verified
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted block truncate">{accountEmail}</span>
                        <span className="inline-flex text-[10px] font-bold uppercase tracking-wider text-primary mt-0.5">
                          {isAdmin ? 'Administrator Account' : effectiveRole === 'CLIENT' ? 'Client / Hirer Account' : 'Student Freelancer Account'}
                        </span>
                        {user?.university && (
                          <span className="text-[11px] text-muted-foreground block">{user.university}</span>
                        )}
                      </div>

                      {/* Admin Preview View Switcher */}
                      {isAdmin && (
                        <div className="py-2.5 border-b border-border">
                          <span className="block px-1 text-[10px] font-bold uppercase tracking-wider text-muted mb-1.5">
                            Admin Preview Mode
                          </span>
                          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                            <button
                              type="button"
                              onClick={() => handleRoleSwitch('STUDENT')}
                              className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                activeRole === 'STUDENT'
                                  ? 'bg-white text-primary shadow-sm'
                                  : 'text-muted hover:text-foreground'
                              }`}
                            >
                              Student View
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRoleSwitch('CLIENT')}
                              className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                activeRole === 'CLIENT'
                                  ? 'bg-white text-primary shadow-sm'
                                  : 'text-muted hover:text-foreground'
                              }`}
                            >
                              Client View
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="pt-2 space-y-1">
                        {user && (
                          <Link
                            href="/profile"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-foreground hover:bg-slate-50 rounded-xl"
                          >
                            <UserCheck className="w-4 h-4 text-muted" />
                            <span>Edit Profile</span>
                          </Link>
                        )}

                        <Link
                          href={workspaceHref}
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-foreground hover:bg-slate-50 rounded-xl"
                        >
                          <LayoutDashboard className="w-4 h-4 text-muted" />
                          <span>{workspaceLabel}</span>
                        </Link>

                        <Link
                          href="/reviews"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-foreground hover:bg-slate-50 rounded-xl"
                        >
                          <Star className="w-4 h-4 text-muted" />
                          <span>Client Reviews</span>
                        </Link>

                        <Link
                          href="/payments"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-foreground hover:bg-slate-50 rounded-xl"
                        >
                          <CreditCard className="w-4 h-4 text-muted" />
                          <span>Payments & Escrow</span>
                        </Link>

                        <Link
                          href="/verification"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-foreground hover:bg-slate-50 rounded-xl"
                        >
                          <ShieldCheck className="w-4 h-4 text-muted" />
                          <span>Campus Verification</span>
                        </Link>

                        {user?.role === 'STUDENT' && (
                          <Link
                            href={`/freelancers/${user.id}`}
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium text-foreground hover:bg-slate-50 rounded-xl"
                          >
                            <UserCheck className="w-4 h-4 text-muted" />
                            <span>Public Freelancer Profile</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl mt-1 border-t border-border pt-2.5"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mobile / Tablet Quick Actions + Drawer Trigger */}
          <div className="flex lg:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl text-muted hover:text-foreground hover:bg-slate-100 transition-colors"
            >
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-muted hover:text-foreground hover:bg-slate-100 transition-colors"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-white px-4 pt-3 pb-6 space-y-3 shadow-soft-lg">
          {!isSignedIn && !user ? (
            <div className="flex gap-2 pb-3 border-b border-border">
              <Link
                href="/sign-in"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 rounded-xl border border-border py-2 text-center text-sm font-semibold text-foreground"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 rounded-xl bg-primary py-2 text-center text-sm font-semibold text-white"
              >
                Create account
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="min-w-0">
                <p className="text-sm font-bold text-foreground truncate">{accountName || 'CampusCraft'}</p>
                <p className="text-xs text-muted truncate">{accountEmail}</p>
              </div>
              {isAdmin ? (
                <div className="flex bg-slate-100 p-0.5 rounded-xl border border-border shrink-0">
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('STUDENT')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${
                      activeRole === 'STUDENT' ? 'bg-white text-primary shadow-sm' : 'text-muted'
                    }`}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRoleSwitch('CLIENT')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-lg ${
                      activeRole === 'CLIENT' ? 'bg-white text-primary shadow-sm' : 'text-muted'
                    }`}
                  >
                    Client
                  </button>
                </div>
              ) : (
                <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-primary-50 text-primary shrink-0">
                  {effectiveRole === 'CLIENT' ? 'Client' : 'Student'}
                </span>
              )}
            </div>
          )}

          <div className="space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-xl text-sm font-medium ${
                  item.active ? 'bg-primary-50 text-primary font-semibold' : 'text-foreground hover:bg-slate-50'
                }`}
              >
                {item.label}
              </Link>
            ))}

            <Link
              href="/messages"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2 rounded-xl text-sm font-medium ${
                path === '/messages' ? 'bg-primary-50 text-primary font-semibold' : 'text-foreground hover:bg-slate-50'
              }`}
            >
              Messages
            </Link>

            {isStudentAccount && (
              <Link
                href="/verification"
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-xl text-sm font-medium ${
                  path === '/verification' ? 'bg-primary-50 text-primary font-semibold' : 'text-foreground hover:bg-slate-50'
                }`}
              >
                Campus Verification
              </Link>
            )}

            {user && (
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-xl text-sm font-medium text-foreground hover:bg-slate-50"
              >
                Edit Profile
              </Link>
            )}
          </div>

          {canPostGig && (
            <Link
              href="/gigs/create"
              onClick={() => setMobileMenuOpen(false)}
              className="block w-full text-center py-2.5 text-sm font-semibold bg-primary text-white rounded-xl hover:bg-primary-hover"
            >
              Post a Gig
            </Link>
          )}

          {(isSignedIn || user) && (
            <button
              type="button"
              onClick={handleSignOut}
              className="flex w-full items-center gap-2 border-t border-border pt-3 text-left text-sm font-semibold text-rose-600"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
