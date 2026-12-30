'use client';

export interface Session {
  token: string;
  employeeId: string;
  organizationId: string;
  role: string;
  firstName: string;
  lastName: string;
  email: string;
}

const SESSION_KEY = 'lf_session';

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    // Basic sanity check
    if (!s.token || !s.employeeId) return null;
    return s;
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export function authHeaders(session: Session): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${session.token}`,
  };
}
