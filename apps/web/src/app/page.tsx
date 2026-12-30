'use client';

import { useEffect, useState } from 'react';
import { getSession, type Session } from '@/lib/api';
import LoginPage from '@/components/LoginPage';
import LeaveFlowApp from '@/components/LeaveFlowApp';

export default function HomePage() {
  const [session, setSession] = useState<Session | null | 'loading'>('loading');

  useEffect(() => {
    setSession(getSession());
  }, []);

  if (session === 'loading') {
    // Avoid flash of login screen on hydration
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="h-12 w-12 rounded-2xl bg-brand-500 animate-pulse" />
      </div>
    );
  }

  if (!session) {
    return <LoginPage onLogin={(s) => setSession(s)} />;
  }

  return <LeaveFlowApp session={session} onLogout={() => setSession(null)} />;
}
