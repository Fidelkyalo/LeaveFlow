'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FolderArchive,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  Users,
  X,
} from 'lucide-react';
import {
  AuditLogEntry,
  EligibilityCheckResult,
  formatRestTagline,
  hasPermission,
  LeaveApplication,
  LeaveCategoryCode,
  NotificationItem,
  ReportsSummary,
  SUPPORTED_LANGUAGES,
} from '@leaveflow/shared';
import {
  BootstrapPayload,
  clearSession,
  fetchApplications,
  fetchAuditLogs,
  fetchBootstrap,
  fetchNotifications,
  fetchReports,
  markAllNotificationsRead,
  runEligibilityCheck,
  submitLeaveApplication,
  type Session,
} from '@/lib/api';
import { getUiText, tCategoryName, tRole, tStatus, tWorkflowName } from '@/lib/i18n';
import {
  ApprovalsView,
  CalendarView,
  CaseFilesView,
  ReturnToWorkView,
} from './SecondaryViews';
import { AuditLogsView, PeopleAdminView, SettingsAndPoliciesView } from './AdminModules';
import {
  EnhancedAiAssistantView,
  EnhancedReportsView,
  PolicyTranslationReviewCard,
  SuperAdminPlatformView,
} from './EnterpriseModules';

type TabKey =
  | 'dashboard'
  | 'eligibility'
  | 'apply'
  | 'approvals'
  | 'cases'
  | 'rtw'
  | 'calendar'
  | 'policies'
  | 'people'
  | 'reports'
  | 'audit'
  | 'ai'
  | 'platform';

interface Props {
  session: Session;
  onLogout: () => void;
}

export default function LeaveFlowApp({ session, onLogout }: Props) {
  // Identity comes from the JWT session - no demo switcher
  const activeEmployeeId = session.employeeId;

  const [locale, setLocale] = useState('en');
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [boot, setBoot] = useState<BootstrapPayload | null>(null);
  const [apps, setApps] = useState<LeaveApplication[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [reports, setReports] = useState<ReportsSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Eligibility checker state
  const [checkCat, setCheckCat] = useState<LeaveCategoryCode>('ANNUAL');
  const [checkStart, setCheckStart] = useState('2027-02-01');
  const [checkEnd, setCheckEnd] = useState('2027-02-05');
  const [checkResult, setCheckResult] = useState<EligibilityCheckResult | null>(null);

  // Leave application state
  const [applyCat, setApplyCat] = useState<LeaveCategoryCode>('ANNUAL');
  const [applyStart, setApplyStart] = useState('2027-02-01');
  const [applyEnd, setApplyEnd] = useState('2027-02-05');
  const [applyReason, setApplyReason] = useState('');
  const [applyHandover, setApplyHandover] = useState('');
  const [applyNotes, setApplyNotes] = useState('');
  const [applyDoc, setApplyDoc] = useState('');
  const [applyStatusMsg, setApplyStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const langMeta = SUPPORTED_LANGUAGES.find((l) => l.code === locale) ?? SUPPORTED_LANGUAGES[0];
  const t = getUiText(locale);

  const refresh = useCallback(async () => {
    const [b, a, n, r] = await Promise.all([
      fetchBootstrap(activeEmployeeId),
      fetchApplications(activeEmployeeId),
      fetchNotifications(activeEmployeeId),
      fetchReports(activeEmployeeId),
    ]);
    setBoot(b);
    setApps(a);
    setNotifications(n);
    setReports(r);
    // Set a sensible default handover employee (first colleague)
    setApplyHandover((prev) => prev || b.employees.find((e) => e.id !== activeEmployeeId)?.id || '');
    if (hasPermission(b.activeEmployee.role, 'audit:read')) {
      setAuditLogs(await fetchAuditLogs(activeEmployeeId));
    } else {
      setAuditLogs([]);
    }
  }, [activeEmployeeId]);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    document.documentElement.dir = langMeta.dir;
    document.documentElement.lang = langMeta.code;
  }, [langMeta]);

  function handleLogout() {
    clearSession();
    onLogout();
  }

  async function handleEligibilityRun(e?: React.FormEvent) {
    e?.preventDefault();
    const res = await runEligibilityCheck(activeEmployeeId, checkCat, checkStart, checkEnd);
    setCheckResult(res);
  }

  async function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    setApplyStatusMsg(null);
    const res = await submitLeaveApplication(activeEmployeeId, {
      categoryCode: applyCat,
      startDate: applyStart,
      endDate: applyEnd,
      reason: applyReason,
      handoverEmployeeId: applyHandover,
      handoverNotes: applyNotes,
      documentFileName: applyDoc || undefined,
    });
    if (res.error) {
      setApplyStatusMsg({ type: 'err', text: res.error });
    } else if (res.app) {
      setApplyStatusMsg({
        type: 'ok',
        text: `${t.apply.submittedPrefix} ${res.app.referenceNumber} (${res.app.workingDays} ${t.apply.submittedMiddle} ${res.app.approvalSteps[0]?.assignedApproverName}).`,
      });
      setApplyReason('');
      setApplyNotes('');
      setApplyDoc('');
      await refresh();
    }
  }

  if (!boot) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-canvas">
        <div className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-brand-500 animate-pulse" />
          <p className="text-sm font-semibold text-slate-700">{t.loading}</p>
        </div>
      </div>
    );
  }

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'dashboard',   label: t.nav.dashboard,   icon: <LayoutDashboard className="h-4 w-4" /> },
    { key: 'eligibility', label: t.nav.eligibility, icon: <ShieldCheck className="h-4 w-4" /> },
    { key: 'apply',       label: t.nav.apply,       icon: <FilePlus2 className="h-4 w-4" /> },
    { key: 'approvals',   label: t.nav.approvals,   icon: <ClipboardCheck className="h-4 w-4" /> },
    { key: 'cases',       label: t.nav.cases,       icon: <FolderArchive className="h-4 w-4" /> },
    { key: 'rtw',         label: t.nav.rtw,         icon: <RotateCcw className="h-4 w-4" /> },
    { key: 'calendar',    label: t.nav.calendar,    icon: <Calendar className="h-4 w-4" /> },
    { key: 'policies',    label: t.nav.policies,    icon: <SlidersHorizontal className="h-4 w-4" /> },
    { key: 'people',      label: t.nav.people,      icon: <Users className="h-4 w-4" /> },
    { key: 'reports',     label: t.nav.reports,     icon: <BarChart3 className="h-4 w-4" /> },
    { key: 'audit',       label: t.nav.audit,       icon: <Shield className="h-4 w-4" /> },
    { key: 'ai',          label: t.nav.ai,          icon: <Sparkles className="h-4 w-4" /> },
    { key: 'platform',    label: 'SaaS Platform',   icon: <Building2 className="h-4 w-4" /> },
  ];

  const annualBal = boot.balances.find((b) => b.categoryCode === 'ANNUAL');
  const sickBal   = boot.balances.find((b) => b.categoryCode === 'SICK');
  const unreadNotifs        = notifications.filter((n) => !n.read).length;
  const pendingApprovalCount = apps.filter((a) => ['SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED'].includes(a.status)).length;
  const rtwPendingCount     = apps.filter((a) => a.returnToWork?.verificationStatus === 'PENDING_SUBMISSION').length;

  const localizedEligibilitySummary = checkResult
    ? checkResult.overallStatus === 'BLOCKED'
      ? t.eligibility.summaryBlocked
      : checkResult.overallStatus === 'READY_TO_SUBMIT'
        ? t.eligibility.summaryReady
        : t.eligibility.summaryConditions
    : '';

  return (
    <div className="min-h-screen flex bg-canvas text-slate-900">

      {/* ── Desktop Sidebar ── */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-brand-900 text-brand-50 shrink-0 sticky top-0 h-screen">
        {/* Logo */}
        <div className="p-5 flex items-center gap-3 border-b border-brand-800">
          <div className="h-10 w-10 rounded-xl bg-brand-500 flex items-center justify-center shadow-sm">
            <SunMedium className="h-5 w-5 text-amber-300" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white">{t.appName}</h1>
            <p className="text-[11px] text-brand-200 truncate max-w-[160px]">{boot.organization.name}</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                tab === item.key
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-brand-100/80 hover:bg-brand-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">{item.icon}{item.label}</span>
              {item.key === 'approvals' && pendingApprovalCount > 0 && (
                <span className="rounded-full bg-amber-400 text-brand-900 text-[10px] font-bold px-2 py-0.5">{pendingApprovalCount}</span>
              )}
              {item.key === 'rtw' && rtwPendingCount > 0 && (
                <span className="rounded-full bg-white/20 text-white text-[10px] font-bold px-2 py-0.5">{rtwPendingCount}</span>
              )}
            </button>
          ))}
        </nav>

        {/* Logged-in user + logout */}
        <div className="p-4 border-t border-brand-800 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-full bg-brand-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
              {boot.activeEmployee.avatarInitials}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{boot.activeEmployee.firstName} {boot.activeEmployee.lastName}</p>
              <p className="text-[11px] text-brand-300 truncate">{tRole(locale, boot.activeEmployee.role)}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-brand-200 hover:bg-brand-800 hover:text-white transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
          <div className="flex items-center gap-1.5 text-[11px] text-brand-300">
            <span className={`h-2 w-2 rounded-full ${boot.connectedToApi ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span>{boot.connectedToApi ? t.common.apiLive : t.common.localPreview}</span>
          </div>
        </div>
      </aside>

      {/* ── Mobile Drawer ── */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 bg-brand-900 text-white p-4 space-y-2 z-10 overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-brand-800">
              <span className="font-bold">{t.appName}</span>
              <button onClick={() => setMobileMenuOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={() => { setTab(item.key); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium ${tab === item.key ? 'bg-brand-500' : 'hover:bg-brand-800'}`}
                >
                  {item.icon} {item.label}
                </button>
              ))}
            </nav>
            <div className="pt-3 border-t border-brand-800 space-y-2">
              <p className="text-xs text-brand-200 font-semibold">{boot.activeEmployee.firstName} {boot.activeEmployee.lastName}</p>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-brand-200 hover:bg-brand-800 hover:text-white transition"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-borderSoft px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button className="lg:hidden p-2 rounded-xl border border-borderSoft" onClick={() => setMobileMenuOpen(true)}>
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <p className="text-sm sm:text-base font-bold text-brand-700 leading-tight">
                {formatRestTagline(boot.activeEmployee.firstName, locale)}
              </p>
              <p className="text-[11px] text-slate-500">
                {boot.activeEmployee.positionTitle} &bull; {tRole(locale, boot.activeEmployee.role)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Language Switcher */}
            <div className="flex items-center gap-1.5 rounded-xl border border-borderSoft bg-canvas px-2.5 py-1.5 text-xs">
              <Globe2 className="h-3.5 w-3.5 text-brand-600" />
              <select
                aria-label={t.common.language}
                className="bg-transparent font-medium text-slate-700 outline-none max-w-[140px]"
                value={locale}
                onChange={(e) => setLocale(e.target.value)}
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.code.toUpperCase()}){l.dir === 'rtl' ? ' • RTL' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-xl border border-borderSoft bg-white hover:bg-canvas"
                aria-label={t.common.notifications}
              >
                <Bell className="h-4 w-4 text-slate-700" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -end-1 h-4 min-w-[16px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 card-surface p-3 shadow-lg z-40 space-y-2">
                  <div className="flex items-center justify-between px-1 gap-2">
                    <span className="text-xs font-bold text-slate-800">{t.common.notifications}</span>
                    <div className="flex items-center gap-2">
                      {unreadNotifs > 0 && (
                        <button
                          className="text-[11px] font-semibold text-brand-600"
                          onClick={async () => { await markAllNotificationsRead(activeEmployeeId); await refresh(); }}
                        >
                          {t.extras.markAllRead}
                        </button>
                      )}
                      <button className="text-[11px] text-slate-500" onClick={() => setNotifOpen(false)}>{t.common.close}</button>
                    </div>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 px-1 py-2">{t.common.noNotifications}</p>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <div key={n.id} className={`rounded-xl p-2.5 text-xs ${n.read ? 'bg-canvas text-slate-600' : 'bg-brand-50 border border-brand-100 text-slate-800'}`}>
                        <p className="font-semibold">{n.title}</p>
                        <p className="mt-0.5">{n.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Logout button (top bar, visible on mobile) */}
            <button
              onClick={handleLogout}
              className="lg:hidden p-2 rounded-xl border border-borderSoft bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* ── Page Body ── */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">

          {/* DASHBOARD */}
          {tab === 'dashboard' && (
            <div className="space-y-6">
              {/* Hero */}
              <div className="rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
                <div className="space-y-2 max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-brand-50">
                    <SunMedium className="h-3.5 w-3.5 text-amber-300" /> {t.common.globalReady}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    {formatRestTagline(boot.activeEmployee.firstName, locale)}
                  </h2>
                  <p className="text-sm text-brand-100 leading-relaxed">{t.dashboard.heroBody}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button onClick={() => setTab('eligibility')} className="rounded-xl bg-white text-brand-800 px-4 py-2.5 text-sm font-semibold hover:bg-brand-50 transition">
                    {t.dashboard.checkEligibility}
                  </button>
                  <button onClick={() => setTab('apply')} className="rounded-xl bg-amber-400 text-brand-900 px-4 py-2.5 text-sm font-semibold hover:bg-amber-300 transition">
                    + {t.dashboard.applyForLeave}
                  </button>
                </div>
              </div>

              {/* Balance Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.annualAvailable}</p>
                  <p className="text-3xl font-bold text-brand-700 mt-1">{annualBal?.availableDays ?? 0} <span className="text-sm font-medium text-slate-500">{t.common.days}</span></p>
                  <p className="text-xs text-slate-500 mt-2">{t.common.used}: {annualBal?.usedDays ?? 0} &bull; {t.common.pending}: {annualBal?.pendingDays ?? 0}</p>
                </div>
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.sickAvailable}</p>
                  <p className="text-3xl font-bold text-amber-600 mt-1">{sickBal?.availableDays ?? 0} <span className="text-sm font-medium text-slate-500">{t.common.days}</span></p>
                  <p className="text-xs text-slate-500 mt-2">{t.dashboard.sickNote}</p>
                </div>
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.pendingApprovals}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{pendingApprovalCount}</p>
                  <button onClick={() => setTab('approvals')} className="text-xs font-semibold text-brand-600 mt-2 hover:underline">{t.dashboard.reviewInbox}</button>
                </div>
                <div className="card-surface p-5">
                  <p className="text-xs font-medium text-slate-500">{t.dashboard.rtwPending}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-1">{rtwPendingCount}</p>
                  <button onClick={() => setTab('rtw')} className="text-xs font-semibold text-brand-600 mt-2 hover:underline">{t.dashboard.openRtw}</button>
                </div>
              </div>

              {/* Profile card + recent cases */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Profile */}
                <div className="lg:col-span-4 card-surface p-5 space-y-4">
                  <h3 className="font-bold text-slate-900">My Profile</h3>
                  <div className="flex items-center gap-3">
                    <span className="h-14 w-14 rounded-2xl bg-brand-100 text-brand-700 text-lg font-bold flex items-center justify-center shrink-0">
                      {boot.activeEmployee.avatarInitials}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900">{boot.activeEmployee.firstName} {boot.activeEmployee.lastName}</p>
                      <p className="text-xs text-slate-500">{boot.activeEmployee.employeeNumber}</p>
                      <p className="text-xs text-brand-700 font-semibold mt-0.5">{tRole(locale, boot.activeEmployee.role)}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { label: 'Position',    value: boot.activeEmployee.positionTitle },
                      { label: 'Department',  value: boot.departments.find((d) => d.id === boot.activeEmployee.departmentId)?.name ?? '-' },
                      { label: 'Status',      value: boot.activeEmployee.employmentStatus },
                      { label: 'Hire Date',   value: boot.activeEmployee.hireDate },
                      { label: 'Email',       value: boot.activeEmployee.email },
                      { label: 'Country',     value: boot.activeEmployee.countryCode },
                    ].map(({ label, value }) => (
                      <div key={label} className="rounded-xl bg-canvas p-2.5">
                        <p className="text-slate-400 text-[11px]">{label}</p>
                        <p className="font-semibold text-slate-800 truncate">{value}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Cases */}
                <div className="lg:col-span-8 card-surface p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900">{t.dashboard.recentCases}</h3>
                    <button onClick={() => setTab('cases')} className="text-xs font-semibold text-brand-600 hover:underline">{t.common.viewAll}</button>
                  </div>
                  {apps.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4 text-center">No leave applications yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {apps.slice(0, 4).map((app) => {
                        const emp = boot.employees.find((e) => e.id === app.employeeId);
                        return (
                          <div key={app.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-borderSoft p-3.5 hover:bg-canvas/60">
                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {emp ? `${emp.firstName} ${emp.lastName}` : app.employeeId} - {tCategoryName(locale, app.categoryCode)}
                              </p>
                              <p className="text-xs text-slate-500">{app.referenceNumber} &bull; {app.startDate} → {app.endDate} ({app.workingDays} {t.common.workingDays.toLowerCase()})</p>
                            </div>
                            <span className="badge bg-brand-50 text-brand-700 border border-brand-200">{tStatus(locale, app.status)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Language roadmap */}
              <div className="card-surface p-5 space-y-3">
                <h3 className="font-bold text-slate-900">{t.dashboard.roadmapTitle}</h3>
                <p className="text-xs text-slate-500">{t.dashboard.roadmapDesc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <span
                      key={l.code}
                      className={`text-[11px] px-2 py-0.5 rounded-full border ${
                        l.tier === 'READY'
                          ? 'bg-brand-50 border-brand-200 text-brand-700 font-semibold'
                          : 'bg-canvas border-borderSoft text-slate-500'
                      }`}
                    >
                      {l.nativeName}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ELIGIBILITY */}
          {tab === 'eligibility' && (
            <div className="space-y-5 max-w-4xl">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t.eligibility.title}</h2>
                <p className="text-sm text-slate-500">{t.eligibility.subtitle}</p>
              </div>
              <form onSubmit={handleEligibilityRun} className="card-surface p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.common.leaveCategory}</label>
                  <select className="input-field" value={checkCat} onChange={(e) => setCheckCat(e.target.value as LeaveCategoryCode)}>
                    {boot.policies.map((p) => (
                      <option key={p.categoryCode} value={p.categoryCode}>{tCategoryName(locale, p.categoryCode)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.common.startDate}</label>
                  <input type="date" className="input-field" value={checkStart} onChange={(e) => setCheckStart(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.common.endDate}</label>
                  <input type="date" className="input-field" value={checkEnd} onChange={(e) => setCheckEnd(e.target.value)} required />
                </div>
                <button type="submit" className="btn-primary">{t.eligibility.runCheck}</button>
              </form>

              {checkResult && (
                <div className="space-y-4">
                  <div className={`card-surface p-5 flex flex-wrap items-center justify-between gap-3 ${
                    checkResult.overallStatus === 'BLOCKED' ? 'border-red-300 bg-red-50/40' : checkResult.overallStatus === 'READY_TO_SUBMIT' ? 'border-emerald-300 bg-emerald-50/40' : 'border-amber-300 bg-amber-50/40'
                  }`}>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider">{tStatus(locale, checkResult.overallStatus)}</span>
                      <p className="text-sm font-medium text-slate-800 mt-1">{localizedEligibilitySummary}</p>
                    </div>
                    <div className="text-end text-xs">
                      <p className="font-bold text-slate-900">{checkResult.workingDayBreakdown.workingDays} {t.common.workingDays}</p>
                      <p className="text-slate-600">{t.common.expectedReturn}: <strong>{checkResult.workingDayBreakdown.expectedReturnDate}</strong></p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="card-surface p-4 space-y-2">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        {checkResult.eligibility.passed ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
                        {t.eligibility.card1Title}
                      </h3>
                      {checkResult.eligibility.passed ? (
                        <p className="text-xs text-emerald-700">{t.eligibility.card1Passed}</p>
                      ) : (
                        <ul className="text-xs text-red-700 list-disc ps-4 space-y-1">
                          {checkResult.eligibility.reasons.map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      )}
                    </div>
                    <div className="card-surface p-4 space-y-2">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        {checkResult.balance.sufficient ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-red-600" />}
                        {t.eligibility.card2Title}
                      </h3>
                      <p className="text-xs text-slate-700">
                        {t.common.available}: <strong>{checkResult.balance.availableDays} {t.common.days}</strong> &bull; {t.eligibility.requested}: <strong>{checkResult.balance.requestedDays} {t.common.days}</strong>
                        {!checkResult.balance.isUnlimitedOrPerEvent && <> &bull; {t.eligibility.projectedRemaining}: <strong>{checkResult.balance.projectedRemainingDays} {t.common.days}</strong></>}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t.eligibility.weekendsExcluded}: {checkResult.workingDayBreakdown.weekendDaysExcluded} &bull; {t.eligibility.holidaysExcluded}: {checkResult.workingDayBreakdown.holidayDaysExcluded.length}
                      </p>
                    </div>
                    <div className="card-surface p-4 space-y-2">
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        {checkResult.scheduling.available ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-amber-600" />}
                        {t.eligibility.card3Title}
                      </h3>
                      <p className="text-xs text-slate-700">
                        {t.eligibility.leadTime}: <strong>{checkResult.scheduling.actualNoticeDays} {t.common.days}</strong> ({t.eligibility.requiredShort}: {checkResult.scheduling.requiredNoticeDays}) &bull; {t.eligibility.deptAbsence}: <strong>{checkResult.scheduling.departmentAbsentPct}%</strong>
                      </p>
                      {checkResult.scheduling.warnings.length === 0 ? (
                        <p className="text-xs text-emerald-700">{t.eligibility.noConflicts}</p>
                      ) : (
                        checkResult.scheduling.warnings.map((w) => <p key={w} className="text-xs text-amber-700">&bull; {w}</p>)
                      )}
                    </div>
                    <div className="card-surface p-4 space-y-2">
                      <h3 className="text-sm font-bold text-slate-800">{t.eligibility.card4Title}</h3>
                      <p className="text-xs text-slate-700">
                        {t.eligibility.workflow}: <strong>{tWorkflowName(locale, checkResult.approvalRequirement.workflowName)}</strong> ({checkResult.approvalRequirement.approvalSteps.length} {t.eligibility.steps})
                      </p>
                      <p className="text-xs text-slate-600">
                        {t.eligibility.hrReview}: <strong>{checkResult.approvalRequirement.requiresHrReview ? t.common.required : t.common.standard}</strong> &bull; {t.eligibility.supportingDoc}: <strong>{checkResult.approvalRequirement.requiresSupportingDocument ? t.common.required : t.common.optional}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* APPLY */}
          {tab === 'apply' && (
            <div className="max-w-3xl space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t.apply.title}</h2>
                <p className="text-sm text-slate-500">{t.apply.subtitle}</p>
              </div>
              <form onSubmit={handleApplySubmit} className="card-surface p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.common.leaveCategory}</label>
                    <select className="input-field" value={applyCat} onChange={(e) => setApplyCat(e.target.value as LeaveCategoryCode)}>
                      {boot.policies.map((p) => (
                        <option key={p.categoryCode} value={p.categoryCode}>{tCategoryName(locale, p.categoryCode)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.common.startDate}</label>
                    <input type="date" className="input-field" value={applyStart} onChange={(e) => setApplyStart(e.target.value)} required />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.common.endDate}</label>
                    <input type="date" className="input-field" value={applyEnd} onChange={(e) => setApplyEnd(e.target.value)} required />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.apply.reasonLabel}</label>
                  <textarea className="input-field min-h-[80px]" required value={applyReason} onChange={(e) => setApplyReason(e.target.value)} placeholder={t.apply.reasonPlaceholder} />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.apply.handoverLabel}</label>
                    <select className="input-field" value={applyHandover} onChange={(e) => setApplyHandover(e.target.value)}>
                      {boot.employees.filter((e) => e.id !== activeEmployeeId).map((e) => (
                        <option key={e.id} value={e.id}>{e.firstName} {e.lastName} - {e.positionTitle}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{t.apply.docLabel}</label>
                    <input
                      type="file"
                      className="input-field !py-1.5 text-xs"
                      onChange={(e) => setApplyDoc(e.target.files?.[0]?.name ?? '')}
                    />
                    {applyDoc && <p className="text-[11px] text-brand-700 mt-1">📎 {applyDoc}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">{t.apply.handoverNotesLabel}</label>
                  <input className="input-field" value={applyNotes} onChange={(e) => setApplyNotes(e.target.value)} placeholder={t.apply.handoverNotesPlaceholder} />
                </div>
                {applyStatusMsg && (
                  <div className={`rounded-xl p-3 text-sm ${applyStatusMsg.type === 'ok' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {applyStatusMsg.text}
                  </div>
                )}
                <button type="submit" className="btn-primary">{t.common.submit}</button>
              </form>
            </div>
          )}

          {tab === 'approvals' && <ApprovalsView boot={boot} apps={apps} locale={locale} onRefresh={refresh} />}
          {tab === 'cases'     && <CaseFilesView boot={boot} apps={apps} locale={locale} />}
          {tab === 'rtw'       && <ReturnToWorkView boot={boot} apps={apps} locale={locale} onRefresh={refresh} />}
          {tab === 'calendar'  && <CalendarView boot={boot} apps={apps} locale={locale} />}
          {tab === 'policies'  && (
            <div className="space-y-6">
              <SettingsAndPoliciesView boot={boot} locale={locale} onRefresh={refresh} />
              <PolicyTranslationReviewCard boot={boot} />
            </div>
          )}
          {tab === 'people'  && <PeopleAdminView boot={boot} locale={locale} onRefresh={refresh} />}
          {tab === 'reports' && <EnhancedReportsView boot={boot} locale={locale} />}
          {tab === 'audit'   && <AuditLogsView logs={auditLogs} locale={locale} allowed={hasPermission(boot.activeEmployee.role, 'audit:read')} />}
          {tab === 'ai'      && <EnhancedAiAssistantView boot={boot} locale={locale} />}
          {tab === 'platform' && <SuperAdminPlatformView />}

        </main>
      </div>
    </div>
  );
}
