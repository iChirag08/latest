'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const { isLoaded: clerkLoaded, isSignedIn: clerkSignedIn, user: clerkUser } = useUser();
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeRole, setActiveRole] = useState('STUDENT');
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (!clerkLoaded) return;

    if (clerkSignedIn && clerkUser) {
      let cancelled = false;
      setAuthLoading(true);

      const syncWithRetry = async () => {
        for (let attempt = 0; attempt < 2; attempt++) {
          const response = await fetch('/api/auth/clerk-sync', { method: 'POST', cache: 'no-store' });
          const result = await response.json();
          if (response.ok && result.user) return result.user;
          if (response.status < 500 || attempt === 1) {
            throw new Error(result.error || 'Could not load your CampusCraft account.');
          }
          await new Promise((r) => setTimeout(r, 600));
        }
        return null;
      };

      syncWithRetry()
        .then((syncedUser) => {
          if (cancelled || !syncedUser) return;
          const normalizedActiveRole =
            syncedUser.role === 'CLIENT'
              ? 'CLIENT'
              : syncedUser.role === 'STUDENT'
              ? 'STUDENT'
              : syncedUser.activeRole || 'CLIENT';
          setUser(syncedUser);
          setActiveRole(normalizedActiveRole);
          localStorage.setItem('campuscraft_current_user_id', syncedUser.id);
          localStorage.setItem('campuscraft_clerk_user_id', syncedUser.id);
        })
        .catch((error) => {
          if (!cancelled) {
            console.error('Could not sync Clerk account:', error);
            setUser(null);
          }
        })
        .finally(() => {
          if (!cancelled) setAuthLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    // A Clerk sign-out must not leave the linked database account active locally.
    if (localStorage.getItem('campuscraft_clerk_user_id')) {
      localStorage.removeItem('campuscraft_clerk_user_id');
      localStorage.removeItem('campuscraft_current_user_id');
      setUser(null);
      setActiveRole('STUDENT');
      setAuthLoading(false);
      return;
    }

    const savedUserId = localStorage.getItem('campuscraft_current_user_id');
    if (savedUserId && !user) {
      setAuthLoading(true);
      void switchUser(savedUserId).finally(() => setAuthLoading(false));
    } else {
      setAuthLoading(false);
    }
  }, [clerkLoaded, clerkSignedIn, clerkUser?.id]);

  const switchUser = async (userId) => {
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetch(`/api/auth/me?userId=${encodeURIComponent(userId)}`, { cache: 'no-store' });
        const data = await res.json();
        if (data.success && data.data?.user) {
          const u = data.data.user;
          const normalizedActiveRole =
            u.role === 'CLIENT'
              ? 'CLIENT'
              : u.role === 'STUDENT'
              ? 'STUDENT'
              : u.activeRole || 'CLIENT';
          setUser(u);
          setActiveRole(normalizedActiveRole);
          localStorage.setItem('campuscraft_current_user_id', u.id);
          return;
        }
        if (res.status < 500 || attempt === 1) break;
        await new Promise((r) => setTimeout(r, 600));
      }
    } catch (e) {
      console.error(e);
    }

    localStorage.removeItem('campuscraft_current_user_id');
    setUser(null);
    setActiveRole('STUDENT');
  };

  const switchActiveRole = async (role) => {
    setActiveRole(role);
    if (user) {
      setUser({ ...user, activeRole: role });
      try {
        await fetch('/api/auth/me', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': user.id,
          },
          body: JSON.stringify({ activeRole: role }),
        });
      } catch (e) {
        console.error('Failed to persist active role switch:', e);
      }
    }
  };

  const logout = () => {
    localStorage.removeItem('campuscraft_current_user_id');
    localStorage.removeItem('campuscraft_clerk_user_id');
    setUser(null);
    setAuthLoading(false);
  };

  const userId = user?.id;

  const refreshNotifications = async () => {
    if (!userId || (typeof document !== 'undefined' && document.hidden)) return;
    try {
      const res = await fetch(`/api/notifications?userId=${userId}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.notifications)) {
        const unread = data.data.notifications.filter((n) => !n.isRead).length;
        setUnreadNotifications(unread);
      }
    } catch {
      // Ignore background network error
    }
  };

  useEffect(() => {
    if (!userId) {
      setUnreadNotifications(0);
      return;
    }
    refreshNotifications();
    const interval = setInterval(refreshNotifications, 60000);
    return () => clearInterval(interval);
  }, [userId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        activeRole,
        switchActiveRole,
        switchUser,
        logout,
        unreadNotifications,
        refreshNotifications,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
