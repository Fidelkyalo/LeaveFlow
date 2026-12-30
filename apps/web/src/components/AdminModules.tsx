'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Palette,
  Plus,
  Shield,
  SlidersHorizontal,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  AuditLogEntry,
  EmploymentStatus,
  hasPermission,
  LeaveApplication,
  LeaveCategoryCode,
  LeavePolicy,
  UserRole,
  WorkflowMode,
} from '@leaveflow/shared';
import {
  addCustomHoliday,
  adjustEmployeeBalance,
  BootstrapPayload,
  bulkImportEmployeeRecords,
  createEmployeeRecord,
  createWorkflowRecord,
  deleteCustomHoliday,
  deleteWorkflowRecord,
  updateEmployeeRecord,
  updateOrgBranding,
  updatePolicyRule,
} from '@/lib/api';
import {
  getUiText,
  tCategoryDesc,
  tCategoryName,
  tDept,
  tHoliday,
  tRole,
  tStatus,
  tStepLabel,
  tWorkflowName,
} from '@/lib/i18n';
import SetPasswordModal from './SetPasswordModal';

export function MonthlyCalendarGrid({
  boot,
  apps,
  locale,
}: {
  boot: BootstrapPayload;
  apps: LeaveApplication[];
  locale: string;
}) {
  const t = getUiText(locale);
  const [cursor, setCursor] = useState(() => new Date(Date.UTC(2026, 11, 1)));
  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(cursor);
    } catch {
      return `${year}-${String(month + 1).padStart(2, '0')}`;
    }
  }, [cursor, locale, month, year]);

  const weekdayLabels = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.UTC(2026, 10, 1 + i));
      try {
        out.push(new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(d));
      } catch {
        out.push(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]);
      }
    }
    return out;
  }, [locale]);

  const cells = useMemo(() => {
    const firstDow = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const list: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < firstDow; i++) list.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({
        iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        day: d,
      });
    }
    return list;
  }, [year, month]);

  return (
    <div className="card-surface p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-slate-900 capitalize">{monthLabel}</h3>
        <div className="flex items-center gap-2">
          <button
            className="btn-secondary !p-2"
            onClick={() => setCursor(new Date(Date.UTC(year, month - 1, 1)))}
            aria-label={t.extras.prevMonth}
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
          </button>
          <button
            className="btn-secondary !p-2"
            onClick={() => setCursor(new Date(Date.UTC(year, month + 1, 1)))}
            aria-label={t.extras.nextMonth}
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500">
        {weekdayLabels.map((w) => (
          <div key={w} className="py-1">{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell.iso) {
            return <div key={`empty-${idx}`} className="h-20 rounded-xl bg-canvas/40" />;
          }
          const holiday = boot.holidays.find((h) => h.date === cell.iso);
          const activeApps = apps.filter(
            (a) => a.status !== 'REJECTED' && a.startDate <= cell.iso! && a.endDate >= cell.iso!,
          );
          const dow = new Date(`${cell.iso}T00:00:00Z`).getUTCDay();
          const isWeekend = dow === 0 || dow === 6;

          return (
            <div
              key={cell.iso}
              className={`min-h-[82px] rounded-xl border p-1.5 text-[10px] space-y-1 overflow-hidden ${
                holiday
                  ? 'border-amber-300 bg-amber-50/70'
                  : isWeekend
                    ? 'border-borderSoft/60 bg-canvas/70'
                    : 'border-borderSoft bg-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`font-bold ${holiday ? 'text-amber-800' : 'text-slate-700'}`}>{cell.day}</span>
                {holiday && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title={tHoliday(locale, holiday.name)} />}
              </div>
              {holiday && (
                <div className="truncate rounded bg-amber-200/70 px-1 py-0.5 font-semibold text-amber-900">
                  {tHoliday(locale, holiday.name)}
                </div>
              )}
              {activeApps.slice(0, 2).map((app) => {
                const emp = boot.employees.find((e) => e.id === app.employeeId);
                const pol = boot.policies.find((p) => p.categoryCode === app.categoryCode);
                return (
                  <div
                    key={app.id}
                    className="truncate rounded px-1 py-0.5 font-medium text-white"
                    style={{ backgroundColor: pol?.colorToken ?? '#0F6B5C' }}
                    title={`${emp?.firstName ?? ''} - ${tCategoryName(locale, app.categoryCode)}`}
                  >
                    {emp?.firstName ?? app.employeeId}
                  </div>
                );
              })}
              {activeApps.length > 2 && <div className="text-[9px] text-slate-500">+{activeApps.length - 2}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PeopleAdminView({
  boot,
  locale,
  onRefresh,
}: {
  boot: BootstrapPayload;
  locale: string;
  onRefresh: () => Promise<void>;
}) {
  const t = getUiText(locale);
  const canManage = hasPermission(boot.activeEmployee.role, 'employees:manage');
  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [deptId, setDeptId] = useState(boot.departments[0]?.id ?? 'dept-eng');
  const [positionTitle, setPositionTitle] = useState('');
  const [role, setRole] = useState<UserRole>('EMPLOYEE');
  const [status, setStatus] = useState<EmploymentStatus>('PROBATION');

  const [adjEmpId, setAdjEmpId] = useState(boot.employees[0]?.id ?? 'emp-amara');
  const [adjCat, setAdjCat] = useState<LeaveCategoryCode>('ANNUAL');
  const [adjDays, setAdjDays] = useState('1');
  const [adjReason, setAdjReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  // After employee creation, show the set-password modal with the default password
  const [pwModal, setPwModal] = useState<{ id: string; name: string; defaultPw: string } | null>(null);

  async function submitNewEmployee(e: React.FormEvent) {
    e.preventDefault();
    const created = await createEmployeeRecord(boot.activeEmployee.id, {
      firstName,
      lastName,
      email,
      departmentId: deptId,
      positionTitle,
      role,
      employmentStatus: status,
    });
    if (created) {
      setFirstName('');
      setLastName('');
      setEmail('');
      setPositionTitle('');
      setShowAdd(false);
      await onRefresh();
      // Show modal with the auto-generated password so admin can share it
      const defaultPw = (created as unknown as { initialPassword?: string }).initialPassword
        ?? `${created.firstName.toLowerCase()}123`;
      setPwModal({ id: created.id, name: `${created.firstName} ${created.lastName}`, defaultPw });
    }
  }

  async function submitBulkImport(e: React.FormEvent) {
    e.preventDefault();
    const rows = bulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [fn, ln, em, deptCode, title] = line.split(',').map((s) => s.trim());
        return { firstName: fn, lastName: ln, email: em, departmentCode: deptCode, positionTitle: title };
      });
    if (rows.length === 0) return;
    const res = await bulkImportEmployeeRecords(boot.activeEmployee.id, rows);
    setNotice(`+${res.imported} (${res.skipped} skipped)`);
    setBulkText('');
    setShowBulk(false);
    await onRefresh();
  }

  async function submitAdjustment(e: React.FormEvent) {
    e.preventDefault();
    const days = Number(adjDays);
    if (!Number.isFinite(days) || days === 0 || !adjReason.trim()) return;
    await adjustEmployeeBalance(boot.activeEmployee.id, adjEmpId, adjCat, days, adjReason);
    setNotice(`${days > 0 ? '+' : ''}${days} ${t.common.days}`);
    setAdjReason('');
    await onRefresh();
  }

  function exportEmployeesCsv() {
    const rows = [
      ['ID', t.common.employee, 'Email', t.common.department, t.common.role, t.common.status, t.common.hireDate],
      ...boot.employees.map((e) => [
        e.employeeNumber,
        `${e.firstName} ${e.lastName}`,
        e.email,
        tDept(locale, boot.departments.find((d) => d.id === e.departmentId)?.name),
        tRole(locale, e.role),
        tStatus(locale, e.employmentStatus),
        e.hireDate,
      ]),
    ];
    const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leaveflow-employees-${locale}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Set-password modal shown after creating an employee */}
      {pwModal && (
        <SetPasswordModal
          employeeId={pwModal.id}
          employeeName={pwModal.name}
          defaultPassword={pwModal.defaultPw}
          onClose={() => { setPwModal(null); setNotice(pwModal.name); }}
        />
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          ✓ {t.common.saved} {notice}
        </div>
      )}

      <div className="card-surface overflow-hidden">
        <div className="p-5 border-b border-borderSoft flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.people.title}</h2>
            <p className="text-xs text-slate-500">{boot.organization.name} &bull; {boot.employees.length} {t.people.recordsLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn-secondary !py-2 !text-xs" onClick={exportEmployeesCsv}>
              <Download className="h-3.5 w-3.5" /> {t.common.exportCsv}
            </button>
            {canManage ? (
              <>
                <button className="btn-secondary !py-2 !text-xs" onClick={() => { setShowBulk((v) => !v); setShowAdd(false); }}>
                  <Upload className="h-3.5 w-3.5" /> {t.extras.bulkImportBtn}
                </button>
                <button className="btn-primary !py-2 !text-xs" onClick={() => { setShowAdd((v) => !v); setShowBulk(false); }}>
                  <UserPlus className="h-3.5 w-3.5" /> + {t.common.employee}
                </button>
              </>
            ) : (
              <span className="badge bg-brand-50 text-brand-700 border border-brand-200"><Users className="h-3.5 w-3.5" /> {t.people.isolatedBadge}</span>
            )}
          </div>
        </div>

        {showAdd && canManage && (
          <form onSubmit={submitNewEmployee} className="p-5 bg-brand-50/40 border-b border-borderSoft grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input className="input-field" required placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            <input className="input-field" required placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
            <input className="input-field" required type="email" placeholder="email@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="input-field" placeholder={t.common.role} value={positionTitle} onChange={(e) => setPositionTitle(e.target.value)} />
            <select className="input-field" value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              {boot.departments.map((d) => <option key={d.id} value={d.id}>{tDept(locale, d.name)}</option>)}
            </select>
            <select className="input-field" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
              {(['EMPLOYEE', 'LINE_MANAGER', 'DEPARTMENT_HEAD', 'HR_MANAGER', 'HR_ADMIN', 'DIRECTOR', 'AUDITOR'] as UserRole[]).map((r) => (
                <option key={r} value={r}>{tRole(locale, r)}</option>
              ))}
            </select>
            <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value as EmploymentStatus)}>
              <option value="PROBATION">{tStatus(locale, 'PROBATION')}</option>
              <option value="ACTIVE">{tStatus(locale, 'ACTIVE')}</option>
            </select>
            <button type="submit" className="btn-primary sm:col-span-2">{t.common.submit}</button>
          </form>
        )}

        {showBulk && canManage && (
          <form onSubmit={submitBulkImport} className="p-5 bg-amber-50/40 border-b border-borderSoft space-y-3">
            <p className="text-xs font-medium text-slate-700">{t.extras.bulkImportHint}</p>
            <textarea
              className="input-field font-mono text-xs min-h-[84px]"
              placeholder="Amina,Wambui,amina@savannahdigital.co.ke,ENG,QA Engineer"
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
            />
            <button type="submit" className="btn-primary !py-2 !text-xs">{t.extras.bulkImportBtn}</button>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-canvas text-xs text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 text-start">{t.common.employee}</th>
                <th className="px-5 py-3 text-start">{t.common.department}</th>
                <th className="px-5 py-3 text-start">{t.common.role}</th>
                <th className="px-5 py-3 text-start">{t.common.status}</th>
                <th className="px-5 py-3 text-start">{t.common.hireDate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSoft">
              {boot.employees.map((e) => {
                const dept = boot.departments.find((d) => d.id === e.departmentId);
                return (
                  <tr key={e.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="h-8 w-8 rounded-full bg-brand-100 text-brand-700 text-xs font-bold flex items-center justify-center">{e.avatarInitials}</span>
                        <div>
                          <p className="font-semibold text-slate-900">{e.firstName} {e.lastName}</p>
                          <p className="text-xs text-slate-500">{e.employeeNumber} &bull; {e.positionTitle}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">{tDept(locale, dept?.name)}</td>
                    <td className="px-5 py-3.5 text-slate-700">{tRole(locale, e.role)}</td>
                    <td className="px-5 py-3.5">
                      {canManage ? (
                        <select
                          className="rounded-lg border border-borderSoft bg-white px-2 py-1 text-xs font-semibold"
                          value={e.employmentStatus}
                          onChange={async (ev) => {
                            await updateEmployeeRecord(boot.activeEmployee.id, e.id, { employmentStatus: ev.target.value as EmploymentStatus });
                            await onRefresh();
                          }}
                        >
                          <option value="ACTIVE">{tStatus(locale, 'ACTIVE')}</option>
                          <option value="PROBATION">{tStatus(locale, 'PROBATION')}</option>
                          <option value="SUSPENDED">{tStatus(locale, 'SUSPENDED')}</option>
                        </select>
                      ) : (
                        <span className={`badge ${e.employmentStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                          {tStatus(locale, e.employmentStatus)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{e.hireDate}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {canManage && (
        <form onSubmit={submitAdjustment} className="card-surface p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-brand-600" /> {t.extras.balanceAdjTitle}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select className="input-field" value={adjEmpId} onChange={(e) => setAdjEmpId(e.target.value)}>
              {boot.employees.map((e) => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
            </select>
            <select className="input-field" value={adjCat} onChange={(e) => setAdjCat(e.target.value as LeaveCategoryCode)}>
              {boot.policies.map((p) => <option key={p.categoryCode} value={p.categoryCode}>{tCategoryName(locale, p.categoryCode)}</option>)}
            </select>
            <input type="number" step="0.5" className="input-field" value={adjDays} onChange={(e) => setAdjDays(e.target.value)} placeholder="+/-" />
            <button type="submit" className="btn-primary">{t.common.submit}</button>
          </div>
          <input className="input-field" required placeholder={t.extras.auditReasonPlaceholder} value={adjReason} onChange={(e) => setAdjReason(e.target.value)} />
        </form>
      )}
    </div>
  );
}

export function SettingsAndPoliciesView({
  boot,
  locale,
  onRefresh,
}: {
  boot: BootstrapPayload;
  locale: string;
  onRefresh: () => Promise<void>;
}) {
  const t = getUiText(locale);
  const canManage = hasPermission(boot.activeEmployee.role, 'policies:manage');
  const canManageBranding =
    hasPermission(boot.activeEmployee.role, 'org:manage') ||
    hasPermission(boot.activeEmployee.role, 'documents:configure');

  const [editingCode, setEditingCode] = useState<LeaveCategoryCode | null>(null);
  const [draft, setDraft] = useState<Partial<LeavePolicy>>({});
  const [holName, setHolName] = useState('');
  const [holDate, setHolDate] = useState('2027-06-15');
  const [branding, setBranding] = useState(boot.organization.branding);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // Workflow builder state
  const [wfName, setWfName] = useState('');
  const [wfMode, setWfMode] = useState<WorkflowMode>('SEQUENTIAL');
  const [wfSteps, setWfSteps] = useState<Array<{ label: string; approverRole: UserRole; escalationHours: number }>>([
    { label: 'Line Manager Review', approverRole: 'LINE_MANAGER', escalationHours: 24 },
  ]);

  function startEdit(p: LeavePolicy) {
    setEditingCode(p.categoryCode);
    setDraft({
      annualEntitlementDays: p.annualEntitlementDays,
      maxCarryForwardDays: p.maxCarryForwardDays,
      minNoticeDays: p.minNoticeDays,
      minServiceMonths: p.minServiceMonths,
      allowedDuringProbation: p.allowedDuringProbation,
      requiresHrReview: p.requiresHrReview,
    });
  }

  async function savePolicy() {
    if (!editingCode) return;
    await updatePolicyRule(boot.activeEmployee.id, editingCode, draft);
    setEditingCode(null);
    setSavedMsg(tCategoryName(locale, editingCode));
    await onRefresh();
    setTimeout(() => setSavedMsg(null), 2500);
  }

  async function saveBranding(e: React.FormEvent) {
    e.preventDefault();
    await updateOrgBranding(boot.activeEmployee.id, branding);
    setSavedMsg(branding.referencePrefix);
    await onRefresh();
    setTimeout(() => setSavedMsg(null), 2500);
  }

  async function saveWorkflow(e: React.FormEvent) {
    e.preventDefault();
    if (!wfName.trim() || wfSteps.length === 0) return;
    await createWorkflowRecord(boot.activeEmployee.id, {
      name: wfName.trim(),
      mode: wfMode,
      steps: wfSteps.map((s, idx) => ({
        order: idx + 1,
        label: s.label.trim() || `Step ${idx + 1}`,
        approverRole: s.approverRole,
        mode: wfMode === 'PARALLEL' ? 'PARALLEL' : 'SINGLE',
        escalationHours: Number(s.escalationHours) || 24,
      })),
    });
    setSavedMsg(wfName.trim());
    setWfName('');
    await onRefresh();
    setTimeout(() => setSavedMsg(null), 2500);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.policies.title}</h2>
          <p className="text-sm text-slate-500">{t.policies.subtitle}</p>
        </div>
        {savedMsg && <span className="badge bg-emerald-50 text-emerald-700 border border-emerald-200">✓ {t.common.saved} ({savedMsg})</span>}
        {!canManage && <span className="badge bg-canvas text-slate-600 border border-borderSoft">{t.policies.editHint}</span>}
      </div>

      {/* Policies Grid with inline Full Rule Editor */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {boot.policies.map((p) => {
          const isEditing = editingCode === p.categoryCode;
          return (
            <div key={p.id} className="card-surface p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.colorToken }} />
                    <h3 className="font-bold text-slate-900">{tCategoryName(locale, p.categoryCode)}</h3>
                  </div>
                  <span className="badge bg-canvas text-slate-700 border border-borderSoft">
                    {p.isPaid ? t.common.paid : t.common.unpaid} &bull; {p.annualEntitlementDays} {t.common.days}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">{tCategoryDesc(locale, p.categoryCode, p.description)}</p>
              </div>

              {isEditing ? (
                <div className="space-y-2.5 pt-2 border-t border-borderSoft text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-slate-500">{t.common.days}</span>
                      <input type="number" className="input-field !py-1.5" value={draft.annualEntitlementDays ?? 0} onChange={(e) => setDraft({ ...draft, annualEntitlementDays: Number(e.target.value) })} />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{t.policies.carryForward}</span>
                      <input type="number" className="input-field !py-1.5" value={draft.maxCarryForwardDays ?? 0} onChange={(e) => setDraft({ ...draft, maxCarryForwardDays: Number(e.target.value) })} />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{t.policies.notice}</span>
                      <input type="number" className="input-field !py-1.5" value={draft.minNoticeDays ?? 0} onChange={(e) => setDraft({ ...draft, minNoticeDays: Number(e.target.value) })} />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500">{t.policies.minService} ({t.extras.monthsUnit})</span>
                      <input type="number" className="input-field !py-1.5" value={draft.minServiceMonths ?? 0} onChange={(e) => setDraft({ ...draft, minServiceMonths: Number(e.target.value) })} />
                    </label>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={Boolean(draft.allowedDuringProbation)} onChange={(e) => setDraft({ ...draft, allowedDuringProbation: e.target.checked })} />
                      {t.policies.probation} ({t.common.allowed})
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <input type="checkbox" checked={Boolean(draft.requiresHrReview)} onChange={(e) => setDraft({ ...draft, requiresHrReview: e.target.checked })} />
                      {t.eligibility.hrReview}
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button className="btn-primary !py-1.5 !px-3 !text-xs" onClick={savePolicy}>{t.extras.save}</button>
                    <button className="btn-secondary !py-1.5 !px-3 !text-xs" onClick={() => setEditingCode(null)}>{t.common.close}</button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-borderSoft text-xs">
                  <div className="flex flex-wrap gap-2 text-slate-600">
                    <span>{t.policies.notice}: <strong>{p.minNoticeDays} {t.common.days}</strong></span>
                    <span>{t.policies.carryForward}: <strong>{p.maxCarryForwardDays} {t.common.days}</strong></span>
                    <span>{t.policies.minService}: <strong>{p.minServiceMonths} {t.extras.monthsUnit}</strong></span>
                  </div>
                  {canManage ? (
                    <button className="btn-secondary !py-1 !px-2.5 !text-xs" onClick={() => startEdit(p)}>
                      {t.extras.edit}
                    </button>
                  ) : (
                    <span className="text-slate-500">{t.policies.probation}: {p.allowedDuringProbation ? t.common.allowed : t.common.blocked}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Custom Public Holidays & Letterhead Branding */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface p-5 space-y-3">
          <h3 className="font-bold text-slate-900">{t.calendar.holidaysTitle}</h3>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <input className="input-field flex-1 min-w-[140px]" placeholder={t.extras.addHolidayPlaceholder} value={holName} onChange={(e) => setHolName(e.target.value)} />
              <input type="date" className="input-field w-40" value={holDate} onChange={(e) => setHolDate(e.target.value)} />
              <button
                className="btn-primary !py-2"
                onClick={async () => {
                  if (!holName.trim()) return;
                  await addCustomHoliday(boot.activeEmployee.id, holName, holDate);
                  setHolName('');
                  await onRefresh();
                }}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="max-h-56 overflow-y-auto divide-y divide-borderSoft text-xs">
            {boot.holidays.map((h) => (
              <div key={h.id} className="py-2 flex items-center justify-between gap-2">
                <span className="font-medium text-slate-800">{tHoliday(locale, h.name)}</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-brand-700">{h.date}</span>
                  {canManage && h.organizationId && (
                    <button
                      className="text-red-500 hover:text-red-700"
                      onClick={async () => {
                        await deleteCustomHoliday(boot.activeEmployee.id, h.id);
                        await onRefresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={saveBranding} className="card-surface p-5 space-y-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Palette className="h-4 w-4 text-brand-600" /> {t.extras.brandingTitle}
          </h3>
          <input className="input-field" disabled={!canManageBranding} value={branding.letterheadTitle} onChange={(e) => setBranding({ ...branding, letterheadTitle: e.target.value })} placeholder={t.extras.letterheadPlaceholder} />
          <div className="grid grid-cols-2 gap-2">
            <input className="input-field" disabled={!canManageBranding} value={branding.referencePrefix} onChange={(e) => setBranding({ ...branding, referencePrefix: e.target.value })} placeholder={t.extras.refPrefixPlaceholder} />
            <input className="input-field" disabled={!canManageBranding} type="color" value={branding.primaryColor} onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input className="input-field" disabled={!canManageBranding} value={branding.signatoryName} onChange={(e) => setBranding({ ...branding, signatoryName: e.target.value })} placeholder={t.extras.signatoryNamePlaceholder} />
            <input className="input-field" disabled={!canManageBranding} value={branding.signatoryTitle} onChange={(e) => setBranding({ ...branding, signatoryTitle: e.target.value })} placeholder={t.extras.signatoryTitlePlaceholder} />
          </div>
          {canManageBranding ? (
            <button type="submit" className="btn-primary !py-2 !text-xs">{t.extras.save}</button>
          ) : (
            <p className="text-[11px] text-slate-500">{t.extras.brandingOwnerHint}</p>
          )}
        </form>
      </div>

      {/* Configured Approval Workflows + Interactive Workflow Builder */}
      <div className="card-surface p-5 space-y-4">
        <h3 className="font-bold text-slate-900">{t.policies.workflowsTitle}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {boot.workflows.map((wf) => (
            <div key={wf.id} className="rounded-xl border border-borderSoft bg-canvas p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-slate-900">{tWorkflowName(locale, wf.name)}</span>
                <div className="flex items-center gap-2">
                  <span className="badge bg-brand-50 text-brand-700 border border-brand-200">{tStatus(locale, wf.mode)}</span>
                  {canManage && !wf.isDefault && (
                    <button
                      className="text-red-500 hover:text-red-700"
                      onClick={async () => {
                        await deleteWorkflowRecord(boot.activeEmployee.id, wf.id);
                        await onRefresh();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {wf.steps.map((st, idx) => (
                  <React.Fragment key={st.order}>
                    <span className="rounded-lg bg-white border border-borderSoft px-2.5 py-1">
                      {st.order}. {tStepLabel(locale, st.label)} ({st.escalationHours} {t.extras.hoursUnit} {t.policies.slaLabel})
                    </span>
                    {idx < wf.steps.length - 1 && <span className="text-slate-400 rtl:rotate-180">→</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>

        {canManage && (
          <form onSubmit={saveWorkflow} className="rounded-xl border border-brand-200 bg-brand-50/40 p-4 space-y-3">
            <h4 className="text-xs font-bold text-brand-800 uppercase tracking-wider">{t.extras.workflowBuilderTitle}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input className="input-field sm:col-span-2" required placeholder={t.extras.workflowNamePlaceholder} value={wfName} onChange={(e) => setWfName(e.target.value)} />
              <select className="input-field" value={wfMode} onChange={(e) => setWfMode(e.target.value as WorkflowMode)}>
                <option value="SEQUENTIAL">{tStatus(locale, 'SEQUENTIAL')}</option>
                <option value="PARALLEL">{tStatus(locale, 'PARALLEL')}</option>
                <option value="CONDITIONAL">{tStatus(locale, 'CONDITIONAL')}</option>
                <option value="SINGLE">{tStatus(locale, 'SINGLE')}</option>
              </select>
            </div>
            <div className="space-y-2">
              {wfSteps.map((step, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    className="input-field sm:col-span-5 !py-1.5 text-xs"
                    value={step.label}
                    onChange={(e) => setWfSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)))}
                  />
                  <select
                    className="input-field sm:col-span-4 !py-1.5 text-xs"
                    value={step.approverRole}
                    onChange={(e) => setWfSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, approverRole: e.target.value as UserRole } : s)))}
                  >
                    {(['LINE_MANAGER', 'DEPARTMENT_HEAD', 'HR_MANAGER', 'HR_ADMIN', 'DIRECTOR', 'ORGANIZATION_OWNER'] as UserRole[]).map((r) => (
                      <option key={r} value={r}>{tRole(locale, r)}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    className="input-field sm:col-span-2 !py-1.5 text-xs"
                    value={step.escalationHours}
                    onChange={(e) => setWfSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, escalationHours: Number(e.target.value) } : s)))}
                  />
                  {wfSteps.length > 1 && (
                    <button type="button" className="text-red-500 text-xs sm:col-span-1" onClick={() => setWfSteps((prev) => prev.filter((_, i) => i !== idx))}>
                      <Trash2 className="h-3.5 w-3.5 mx-auto" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary !py-1.5 !px-3 !text-xs"
                onClick={() => setWfSteps((prev) => [...prev, { label: 'HR Verification', approverRole: 'HR_MANAGER', escalationHours: 24 }])}
              >
                {t.extras.addStepBtn}
              </button>
              <button type="submit" className="btn-primary !py-1.5 !px-3 !text-xs">{t.extras.createWorkflowBtn}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function AuditLogsView({
  logs,
  locale,
  allowed,
}: {
  logs: AuditLogEntry[];
  locale: string;
  allowed: boolean;
}) {
  const t = getUiText(locale);
  if (!allowed) {
    return (
      <div className="card-surface p-10 text-center space-y-2">
        <Shield className="mx-auto h-10 w-10 text-slate-400" />
        <p className="font-semibold text-slate-800">{t.common.readOnly}</p>
        <p className="text-sm text-slate-500">{t.extras.auditRestricted}</p>
      </div>
    );
  }
  return (
    <div className="card-surface overflow-hidden">
      <div className="p-5 border-b border-borderSoft flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Shield className="h-5 w-5 text-brand-600" /> {t.extras.auditTitle}
          </h2>
          <p className="text-xs text-slate-500">{t.extras.auditSubtitle}</p>
        </div>
        <span className="badge bg-brand-50 text-brand-700 border border-brand-200">{logs.length} {t.extras.eventsLabel}</span>
      </div>
      <div className="divide-y divide-borderSoft text-sm">
        {logs.map((l) => (
          <div key={l.id} className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-2 hover:bg-canvas/60">
            <div>
              <span className="badge bg-canvas border border-borderSoft text-slate-700 text-[10px] me-2">{l.action}</span>
              <span className="font-medium text-slate-800">{l.details}</span>
              <p className="text-xs text-slate-500 mt-0.5">{l.actorName} ({tRole(locale, l.actorRole)}) &bull; {l.entityType}: {l.entityId}</p>
            </div>
            <span className="text-xs font-mono text-slate-400">{l.createdAt.slice(0, 16).replace('T', ' ')} UTC</span>
          </div>
        ))}
      </div>
    </div>
  );
}
