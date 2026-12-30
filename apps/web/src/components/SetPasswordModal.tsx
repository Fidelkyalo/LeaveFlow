'use client';

import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-react';
import { adminSetPassword } from '@/lib/api';

interface Props {
  employeeId: string;
  employeeName: string;
  defaultPassword?: string; // shown after create so admin can copy it
  onClose: () => void;
}

export default function SetPasswordModal({ employeeId, employeeName, defaultPassword, onClose }: Props) {
  const [newPassword, setNewPassword] = useState(defaultPassword ?? '');
  const [showPw, setShowPw] = useState(!!defaultPassword); // show by default if pre-filled
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await adminSetPassword(employeeId, newPassword);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to set password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm card-surface p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-600" />
            {defaultPassword ? 'Employee Created' : 'Set Password'}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        {success ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Password set successfully for <strong>{employeeName}</strong>.
            </div>
            <button className="btn-primary w-full" onClick={onClose}>Done</button>
          </div>
        ) : (
          <>
            {defaultPassword && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 space-y-1">
                <p className="font-semibold">Employee added successfully!</p>
                <p>
                  Share these credentials with <strong>{employeeName}</strong>. They can change their
                  password after first login.
                </p>
              </div>
            )}

            <div className="text-sm text-slate-600">
              Setting password for <strong>{employeeName}</strong>.
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  className="input-field pr-10 font-mono"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  disabled={loading}
                  autoFocus={!defaultPassword}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
                  onClick={() => setShowPw((v) => !v)}
                  tabIndex={-1}
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex gap-2">
                <button type="submit" className="btn-primary flex-1" disabled={loading}>
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : 'Set Password'}
                </button>
                <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
                  Cancel
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
