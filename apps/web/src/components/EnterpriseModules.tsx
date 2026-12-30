'use client';

import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Globe2,
  Plus,
  Printer,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  hasPermission,
  LeaveCategoryCode,
  Organization,
  PolicyTranslationRecord,
  ReportsSummary,
  SUPPORTED_LANGUAGES,
  TenantOverview,
  TranslationReviewStatus,
  WorkforceForecast,
} from '@leaveflow/shared';
import {
  askAiAssistant,
  BootstrapPayload,
  fetchPolicyTranslations,
  fetchReports,
  fetchTenants,
  fetchWorkforceForecast,
  onboardTenant,
  updatePolicyTranslationStatus,
} from '@/lib/api';
import { getUiText, tCategoryName, tDept } from '@/lib/i18n';

export function EnhancedReportsView({
  boot,
  locale,
}: {
  boot: BootstrapPayload;
  locale: string;
}) {
  const t = getUiText(locale);
  const [deptId, setDeptId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reports, setReports] = useState<ReportsSummary | null>(null);

  useEffect(() => {
    fetchReports(boot.activeEmployee.id, {
      departmentId: deptId || undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
    }).then(setReports);
  }, [boot.activeEmployee.id, deptId, startDate, endDate]);

  if (!reports) {
    return <div className="card-surface p-8 text-center text-slate-500">{t.reports.loading}</div>;
  }

  const maxMonthly = Math.max(1, ...reports.monthlyTrend.map((m) => Math.max(m.submitted, m.approved)));

  function exportCsv() {
    if (!reports) return;
    const rows = [
      t.reports.csvHeaders,
      ...reports.departmentUtilization.map((d) => [
        tDept(locale, d.departmentName),
        d.employeeCount,
        d.approvedDays,
        d.currentlyAbsent,
        d.absenceRatePct,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leaveflow-analytics-${locale}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.reports.title}</h2>
          <p className="text-sm text-slate-500">{t.reports.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary !py-2 !text-xs" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> {t.common.printPdf}
          </button>
          <button className="btn-secondary !py-2 !text-xs" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> {t.common.exportCsv}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.department}</label>
          <select className="input-field !py-2 text-xs" value={deptId} onChange={(e) => setDeptId(e.target.value)}>
            <option value="">All Departments</option>
            {boot.departments.map((d) => (
              <option key={d.id} value={d.id}>{tDept(locale, d.name)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.startDate}</label>
          <input type="date" className="input-field !py-2 text-xs" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">{t.common.endDate}</label>
          <input type="date" className="input-field !py-2 text-xs" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <button
          className="btn-secondary !py-2 text-xs"
          onClick={() => { setDeptId(''); setStartDate(''); setEndDate(''); }}
        >
          Reset Filters
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.reports.activeEmployees, value: reports.totalEmployees },
          { label: t.reports.onLeaveToday, value: reports.activeOnLeaveToday },
          { label: t.reports.avgTurnaround, value: `${reports.avgApprovalTurnaroundHours}${t.extras.hoursUnit}` },
          { label: t.reports.approvedDaysYtd, value: reports.totalApprovedDaysYtd },
        ].map((k) => (
          <div key={k.label} className="card-surface p-4">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface p-5 space-y-4">
          <h3 className="font-bold text-sm text-slate-800">Monthly Leave Trend</h3>
          <div className="flex items-end justify-around h-44 gap-4 pt-4 border-b border-borderSoft">
            {reports.monthlyTrend.map((m) => (
              <div key={m.month} className="flex flex-col items-center gap-2 flex-1">
                <div className="flex items-end gap-1.5 h-32">
                  <div
                    className="w-5 rounded-t-md bg-brand-500 transition-all"
                    style={{ height: `${Math.max(6, (m.submitted / maxMonthly) * 100)}%` }}
                    title={`Submitted: ${m.submitted}`}
                  />
                  <div
                    className="w-5 rounded-t-md bg-emerald-400 transition-all"
                    style={{ height: `${Math.max(6, (m.approved / maxMonthly) * 100)}%` }}
                    title={`Approved: ${m.approved}`}
                  />
                  {m.rejected > 0 && (
                    <div
                      className="w-4 rounded-t-md bg-red-400 transition-all"
                      style={{ height: `${Math.max(6, (m.rejected / maxMonthly) * 100)}%` }}
                      title={`Rejected: ${m.rejected}`}
                    />
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-600">{t.months[m.month] ?? m.month}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-brand-500" /> Submitted</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-emerald-400" /> Approved</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-red-400" /> Rejected</span>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-800">{t.reports.categoryDist}</h3>
          {reports.categoryDistribution.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No matching records for the selected filter.</p>
          ) : (
            reports.categoryDistribution.map((c) => {
              const pct = reports.totalApprovedDaysYtd ? Math.round((c.totalDays / reports.totalApprovedDaysYtd) * 100) : 0;
              return (
                <div key={c.categoryCode} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.colorToken }} />
                      {tCategoryName(locale, c.categoryCode)}
                    </span>
                    <span className="text-slate-600">{c.count} {t.reports.appsWord} &bull; {c.totalDays} {t.common.days} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-canvas overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(4, pct)}%`, backgroundColor: c.colorToken }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Department Utilization */}
      <div className="card-surface p-5 space-y-3">
        <h3 className="font-bold text-sm text-slate-800">{t.reports.deptUtilization}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.departmentUtilization.map((d) => (
            <div key={d.departmentId} className="space-y-1 rounded-xl border border-borderSoft bg-canvas/50 p-3">
              <div className="flex justify-between text-xs gap-2">
                <span className="font-semibold text-slate-800">{tDept(locale, d.departmentName)} ({d.employeeCount} {t.reports.staffWord})</span>
                <span className="text-slate-500">{d.approvedDays} {t.reports.approvedDaysWord} &bull; {d.absenceRatePct}% {t.reports.absentTodayWord}</span>
              </div>
              <div className="h-2 rounded-full bg-white overflow-hidden border border-borderSoft">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, d.approvedDays * 8)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EnhancedAiAssistantView({ boot, locale }: { boot: BootstrapPayload; locale: string }) {
  const t = getUiText(locale);
  const [mode, setMode] = useState<'POLICY' | 'SIMULATOR' | 'HR_INTELLIGENCE' | 'FORECASTING' | 'DOCUMENT_ASSISTANT'>('POLICY');
  const [prompt, setPrompt] = useState(t.ai.defaultPrompt);
  const [cat, setCat] = useState<LeaveCategoryCode>('ANNUAL');
  const [start, setStart] = useState('2027-02-01');
  const [end, setEnd] = useState('2027-02-05');
  const [docType, setDocType] = useState<'POLICY_SUMMARY' | 'MEMO' | 'EXEC_REPORT'>('POLICY_SUMMARY');
  const [loading, setLoading] = useState(false);
  const [forecast, setForecast] = useState<WorkforceForecast | null>(null);
  const [reply, setReply] = useState<{ answer: string; disclaimer: string; citations: string[]; provider: string } | null>(null);

  useEffect(() => {
    setPrompt(t.ai.defaultPrompt);
  }, [locale, t.ai.defaultPrompt]);

  useEffect(() => {
    if (mode === 'FORECASTING' && hasPermission(boot.activeEmployee.role, 'ai:hr_intelligence')) {
      fetchWorkforceForecast(boot.activeEmployee.id).then(setForecast);
    }
  }, [mode, boot.activeEmployee.id, boot.activeEmployee.role]);

  async function ask() {
    setLoading(true);
    const res = await askAiAssistant(boot.activeEmployee.id, {
      mode,
      prompt,
      categoryCode: cat,
      startDate: start,
      endDate: end,
      documentType: docType,
    });
    if (res.forecast) setForecast(res.forecast);
    setReply(res);
    setLoading(false);
  }

  return (
    <div className="max-w-4xl space-y-5">
      <div className="card-surface p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t.ai.title}</h2>
              <p className="text-xs text-slate-500">{t.ai.subtitle}</p>
            </div>
          </div>
          <span className="badge bg-canvas border border-borderSoft text-slate-600">Mode: {boot.aiMode}</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            ['POLICY', t.ai.modePolicy],
            ['SIMULATOR', t.ai.modeSimulator],
            ['HR_INTELLIGENCE', t.ai.modeHr],
            ['FORECASTING', 'Workforce Forecasting'],
            ['DOCUMENT_ASSISTANT', 'Document Assistant'],
          ] as const).map(([m, label]) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
                mode === m ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-slate-700 border-borderSoft hover:bg-brand-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode === 'SIMULATOR' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select className="input-field" value={cat} onChange={(e) => setCat(e.target.value as LeaveCategoryCode)}>
              {boot.policies.map((p) => <option key={p.categoryCode} value={p.categoryCode}>{tCategoryName(locale, p.categoryCode)}</option>)}
            </select>
            <input type="date" className="input-field" value={start} onChange={(e) => setStart(e.target.value)} />
            <input type="date" className="input-field" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        )}

        {mode === 'DOCUMENT_ASSISTANT' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select className="input-field" value={docType} onChange={(e) => setDocType(e.target.value as typeof docType)}>
              <option value="POLICY_SUMMARY">Policy Handbook Draft</option>
              <option value="MEMO">Team Planning Memo</option>
              <option value="EXEC_REPORT">Executive Leave Summary</option>
            </select>
            <select className="input-field" value={cat} onChange={(e) => setCat(e.target.value as LeaveCategoryCode)}>
              {boot.policies.map((p) => <option key={p.categoryCode} value={p.categoryCode}>{tCategoryName(locale, p.categoryCode)}</option>)}
            </select>
          </div>
        )}

        <textarea
          className="input-field min-h-[84px]"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t.ai.promptPlaceholder}
        />

        <button className="btn-primary" disabled={loading} onClick={ask}>
          <Send className="h-4 w-4" /> {loading ? t.common.thinking : t.ai.askButton}
        </button>
      </div>

      {mode === 'FORECASTING' && forecast && (
        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand-600" /> Staffing Outlook &amp; SLA Bottlenecks
            </h3>
            <span className={`badge ${forecast.riskLevel === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-200' : forecast.riskLevel === 'MODERATE' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
              Risk: {forecast.riskLevel}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {forecast.seasonalOutlook.map((s) => (
              <div key={s.month} className="rounded-xl border border-borderSoft bg-canvas p-3">
                <div className="flex justify-between font-semibold text-slate-800">
                  <span>{s.month}</span>
                  <span className={s.projectedDemandLevel === 'HIGH' ? 'text-red-600' : 'text-amber-600'}>{s.projectedDemandLevel}</span>
                </div>
                <p className="text-slate-500 mt-1">{s.drivers}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {reply && (
        <div className="card-surface p-5 space-y-3 border-brand-200 bg-brand-50/40">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-brand-700 flex items-center gap-1.5"><FileText className="h-3.5 w-3.5" /> {t.ai.responseHeader}</span>
            <span className="text-slate-500">{reply.provider}</span>
          </div>
          <p className="text-sm text-slate-800 whitespace-pre-line leading-relaxed">{reply.answer}</p>
          {reply.citations.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {reply.citations.map((c) => <span key={c} className="badge bg-white border border-brand-200 text-brand-700">{c}</span>)}
            </div>
          )}
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-2 border-t border-brand-100">
            <Clock className="h-3 w-3" /> {reply.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}

export function PolicyTranslationReviewCard({ boot }: { boot: BootstrapPayload }) {
  const canManage = hasPermission(boot.activeEmployee.role, 'policies:manage');
  const [records, setRecords] = useState<PolicyTranslationRecord[]>([]);

  useEffect(() => {
    fetchPolicyTranslations(boot.activeEmployee.id, 'ANNUAL').then(setRecords);
  }, [boot.activeEmployee.id]);

  async function setStatus(targetLocale: string, status: TranslationReviewStatus) {
    const updated = await updatePolicyTranslationStatus(boot.activeEmployee.id, 'ANNUAL', targetLocale, status);
    if (updated) {
      setRecords(updated);
    } else {
      setRecords((prev) =>
        prev.map((r) => (r.locale === targetLocale ? { ...r, status, reviewedBy: `${boot.activeEmployee.firstName} ${boot.activeEmployee.lastName}` } : r)),
      );
    }
  }

  return (
    <div className="card-surface p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-brand-600" /> Policy Translation Review (Governance)
        </h3>
        <span className="text-[11px] text-slate-500">Section 7 compliance: human review required before authoritative status</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        {records.map((r) => (
          <div key={r.locale} className="rounded-xl border border-borderSoft bg-canvas p-3 flex items-center justify-between gap-2">
            <div>
              <p className="font-bold text-slate-800">{r.locale.toUpperCase()} - {r.title}</p>
              <p className="text-slate-500">{r.summary}</p>
              {r.reviewedBy && <p className="text-[10px] text-slate-400 mt-0.5">Reviewed by {r.reviewedBy}</p>}
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <span className={`badge ${r.status === 'AUTHORITATIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : r.status === 'REVIEWED' ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                {r.status}
              </span>
              {canManage && r.status !== 'AUTHORITATIVE' && (
                <button
                  className="text-[10px] font-semibold text-brand-700 hover:underline"
                  onClick={() => setStatus(r.locale, r.status === 'DRAFT' ? 'REVIEWED' : 'AUTHORITATIVE')}
                >
                  Promote → {r.status === 'DRAFT' ? 'REVIEWED' : 'AUTHORITATIVE'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SuperAdminPlatformView() {
  const [tenants, setTenants] = useState<TenantOverview[]>([]);
  const [name, setName] = useState('');
  const [countryCode, setCountryCode] = useState('KE');
  const [defaultLanguage, setDefaultLanguage] = useState('en');
  const [deploymentMode, setDeploymentMode] = useState<'SAAS' | 'DEDICATED'>('SAAS');
  const [plan, setPlan] = useState<Organization['subscriptionPlan']>('GROWTH');
  const [ownerFirst, setOwnerFirst] = useState('');
  const [ownerLast, setOwnerLast] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchTenants().then(setTenants);
  }, []);

  async function submitOnboarding(e: React.FormEvent) {
    e.preventDefault();
    const res = await onboardTenant({
      name,
      countryCode,
      defaultLanguage,
      deploymentMode,
      subscriptionPlan: plan,
      ownerFirstName: ownerFirst,
      ownerLastName: ownerLast,
      ownerEmail,
    });
    if (res) {
      setMsg(`Onboarded "${res.organization.name}" (${res.organization.deploymentMode} • ${res.organization.subscriptionPlan})`);
      setName('');
      setOwnerFirst('');
      setOwnerLast('');
      setOwnerEmail('');
      setTenants(await fetchTenants());
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-brand-600" /> Platform Super Admin &amp; Organization Onboarding
        </h2>
        <p className="text-sm text-slate-500">
          Provision isolated Multi-Tenant SaaS or Dedicated Company Edition organizations with 12 baseline leave policies.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tenants.map((tn) => (
          <div key={tn.id} className="card-surface p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-slate-900 truncate">{tn.name}</h3>
              <span className="badge bg-brand-50 text-brand-700 border border-brand-200">{tn.deploymentMode}</span>
            </div>
            <p className="text-xs text-slate-500">Plan: <strong>{tn.subscriptionPlan}</strong> &bull; Region: <strong>{tn.countryCode}</strong> &bull; Lang: <strong>{tn.defaultLanguage.toUpperCase()}</strong></p>
            <div className="flex justify-between text-xs pt-2 border-t border-borderSoft text-slate-600">
              <span>{tn.employeeCount} employees</span>
              <span>{tn.applicationCount} applications</span>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={submitOnboarding} className="card-surface p-5 space-y-4">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <Plus className="h-4 w-4 text-brand-600" /> Onboard New Organization
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className="input-field sm:col-span-2" required placeholder="Organization name (e.g. Rift Valley Logistics Ltd)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="input-field" required placeholder="Country code (KE, NG, GB...)" value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} />
          <select className="input-field" value={defaultLanguage} onChange={(e) => setDefaultLanguage(e.target.value)}>
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.nativeName})</option>
            ))}
          </select>
          <select className="input-field" value={deploymentMode} onChange={(e) => setDeploymentMode(e.target.value as 'SAAS' | 'DEDICATED')}>
            <option value="SAAS">Multi-Tenant SaaS Edition</option>
            <option value="DEDICATED">Dedicated Company Edition</option>
          </select>
          <select className="input-field" value={plan} onChange={(e) => setPlan(e.target.value as Organization['subscriptionPlan'])}>
            <option value="STARTER">STARTER</option>
            <option value="GROWTH">GROWTH</option>
            <option value="ENTERPRISE">ENTERPRISE</option>
            <option value="DEDICATED">DEDICATED</option>
          </select>
          <input className="input-field" required placeholder="Owner first name" value={ownerFirst} onChange={(e) => setOwnerFirst(e.target.value)} />
          <input className="input-field" required placeholder="Owner last name" value={ownerLast} onChange={(e) => setOwnerLast(e.target.value)} />
          <input className="input-field" required type="email" placeholder="owner@company.com" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary">Provision Organization</button>
      </form>
    </div>
  );
}
