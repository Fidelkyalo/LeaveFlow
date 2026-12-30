'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, Loader2, SunMedium } from 'lucide-react';
import { loginWithCredentials, type Session } from '@/lib/api';

interface Props {
  onLogin: (session: Session) => void;
}

export default function LoginPage({ onLogin }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const session = await loginWithCredentials(email.trim(), password);
      onLogin(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-canvas px-4">
      {/* Card */}
      <div className="w-full max-w-sm space-y-6">
        {/* Logo / branding */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="h-14 w-14 rounded-2xl bg-brand-500 flex items-center justify-center shadow-md">
            <SunMedium className="h-7 w-7 text-amber-300" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">LeaveFlow</h1>
            <p className="text-sm text-slate-500 mt-0.5">You've got to rest.</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="card-surface p-6 space-y-4">
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600" htmlFor="email">
              Work email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="input-field"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-600" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="input-field pr-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        {/* Demo hint */}
        <div className="rounded-xl border border-borderSoft bg-white px-4 py-3 text-xs text-slate-500 space-y-1.5">
          <p className="font-semibold text-slate-700">Demo credentials</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {[
              { name: 'Amara (Employee)',   email: 'amara.ochieng@savannahdigital.co.ke',  pw: 'amara123'  },
              { name: 'Grace (HR Manager)', email: 'grace.wanjiku@savannahdigital.co.ke',  pw: 'grace123'  },
              { name: 'David (Manager)',    email: 'david.kamau@savannahdigital.co.ke',    pw: 'david123'  },
              { name: 'Samuel (Owner)',     email: 'samuel.mwangi@savannahdigital.co.ke',  pw: 'samuel123' },
            ].map((d) => (
              <button
                key={d.email}
                type="button"
                className="text-left rounded-lg border border-borderSoft bg-canvas px-2 py-1.5 hover:bg-brand-50 hover:border-brand-300 transition"
                onClick={() => { setEmail(d.email); setPassword(d.pw); setError(null); }}
              >
                <span className="font-medium text-slate-700 block leading-tight">{d.name}</span>
                <span className="text-slate-400 text-[11px]">{d.pw}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 pt-1">
            Click a card to fill credentials, then sign in. Only works when the API is running.
          </p>
        </div>
      </div>
    </div>
  );
}
