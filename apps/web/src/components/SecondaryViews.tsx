'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  FileText,
  Printer,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  hasPermission,
  LeaveApplication,
  LeaveCategoryCode,
  LeavePolicy,
  ReportsSummary,
} from '@leaveflow/shared';
import {
  askAiAssistant,
  BootstrapPayload,
  decideLeave,
  delegateLeaveStep,
  replyInfoRequest,
  submitRtw,
  updatePolicyRule,
  verifyRtw,
} from '@/lib/api';
import { MonthlyCalendarGrid } from './AdminModules';
import {
  buildLocalizedLetterHtml,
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

function statusBadge(status: string) {
  switch (status) {
    case 'APPROVED':
    case 'COMPLETED':
    case 'VERIFIED':
      return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
    case 'REJECTED':
    case 'BLOCKED':
      return 'bg-red-50 text-red-700 border border-red-200';
    case 'RTW_PENDING':
    case 'INFO_REQUESTED':
    case 'SUBMITTED':
      return 'bg-amber-50 text-amber-700 border border-amber-200';
    default:
      return 'bg-sky-50 text-sky-700 border border-sky-200';
  }
}

export function ApprovalsView({
  boot,
  apps,
  locale,
  onRefresh,
}: {
  boot: BootstrapPayload;
  apps: LeaveApplication[];
  locale: string;
  onRefresh: () => Promise<void>;
}) {
  const t = getUiText(locale);
  const [commentByApp, setCommentByApp] = useState<Record<string, string>>({});
  const [delegateByApp, setDelegateByApp] = useState<Record<string, string>>({});
  const [replyByApp, setReplyByApp] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const canApprove = hasPermission(boot.activeEmployee.role, 'leave:approve');
  const pendingApps = apps.filter((a) => ['SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED'].includes(a.status));

  async function act(appId: string, action: 'APPROVE' | 'REJECT' | 'REQUEST_INFO') {
    setBusyId(appId);
    const comment =
      commentByApp[appId] ||
      (action === 'APPROVE'
        ? t.approvals.defaultApproveComment
        : action === 'REJECT'
          ? t.approvals.defaultRejectComment
          : t.approvals.defaultInfoComment);
    await decideLeave(boot.activeEmployee.id, appId, action, comment);
    await onRefresh();
    setBusyId(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.approvals.title}</h2>
          <p className="text-sm text-slate-500">{t.approvals.subtitle}</p>
        </div>
        {!canApprove && (
          <span className="badge bg-amber-50 text-amber-800 border border-amber-200">
            <AlertCircle className="h-3.5 w-3.5" /> {t.common.readOnly} ({tRole(locale, boot.activeEmployee.role)}) — {t.approvals.readOnlyHint}
          </span>
        )}
      </div>

      {pendingApps.length === 0 ? (
        <div className="card-surface p-10 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500 mb-3" />
          <p className="font-semibold text-slate-800">{t.approvals.allCaughtUp}</p>
          <p className="text-sm text-slate-500 mt-1">{t.approvals.noPending}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pendingApps.map((app) => {
            const emp = boot.employees.find((e) => e.id === app.employeeId);
            const dept = boot.departments.find((d) => d.id === emp?.departmentId);
            return (
              <div key={app.id} className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{emp ? `${emp.firstName} ${emp.lastName}` : app.employeeId}</span>
                      <span className="text-xs text-slate-500">({tDept(locale, dept?.name)} &bull; {app.referenceNumber})</span>
                      <span className={`badge ${statusBadge(app.status)}`}>{tStatus(locale, app.status)}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      <strong>{tCategoryName(locale, app.categoryCode)}</strong> &bull; {app.startDate} → {app.endDate} ({app.workingDays} {t.common.workingDays.toLowerCase()}) &bull; {t.approvals.returnWord}: <strong>{app.expectedReturnDate}</strong>
                    </p>
                    <p className="text-sm text-slate-500 mt-1 italic">&ldquo;{app.reason}&rdquo;</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {app.approvalSteps.map((s) => (
                      <div key={s.id} className="rounded-xl border border-borderSoft bg-canvas px-3 py-1.5 text-xs">
                        <span className="font-semibold text-slate-700">{s.order}. {tStepLabel(locale, s.label)}</span>
                        <span className={`ms-2 font-bold ${s.status === 'APPROVED' ? 'text-emerald-600' : s.status === 'PENDING' ? 'text-amber-600' : 'text-slate-400'}`}>
                          {tStatus(locale, s.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {app.status === 'INFO_REQUESTED' && app.employeeId === boot.activeEmployee.id && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-2 border-t border-amber-200 bg-amber-50/40 -mx-5 px-5 py-3">
                    <input
                      className="input-field flex-1"
                      placeholder={t.extras.replyPlaceholder}
                      value={replyByApp[app.id] ?? ''}
                      onChange={(e) => setReplyByApp((prev) => ({ ...prev, [app.id]: e.target.value }))}
                    />
                    <button
                      className="btn-primary"
                      disabled={busyId === app.id}
                      onClick={async () => {
                        setBusyId(app.id);
                        await replyInfoRequest(boot.activeEmployee.id, app.id, replyByApp[app.id] || t.approvals.defaultInfoComment);
                        await onRefresh();
                        setBusyId(null);
                      }}
                    >
                      <Send className="h-4 w-4" /> {t.extras.reply}
                    </button>
                  </div>
                )}

                {canApprove && (
                  <div className="space-y-2.5 pt-2 border-t border-borderSoft">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        className="input-field flex-1"
                        placeholder={t.approvals.commentPlaceholder}
                        value={commentByApp[app.id] ?? ''}
                        onChange={(e) => setCommentByApp((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      />
                      <div className="flex gap-2">
                        <button className="btn-primary" disabled={busyId === app.id} onClick={() => act(app.id, 'APPROVE')}>
                          <CheckCircle2 className="h-4 w-4" /> {t.common.approve}
                        </button>
                        <button className="btn-secondary" disabled={busyId === app.id} onClick={() => act(app.id, 'REQUEST_INFO')}>
                          {t.common.info}
                        </button>
                        <button className="btn-danger" disabled={busyId === app.id} onClick={() => act(app.id, 'REJECT')}>
                          <XCircle className="h-4 w-4" /> {t.common.reject}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        className="rounded-lg border border-borderSoft bg-canvas px-2.5 py-1.5"
                        value={delegateByApp[app.id] ?? boot.employees.find((e) => e.id !== boot.activeEmployee.id && e.role !== 'EMPLOYEE')?.id ?? 'emp-grace'}
                        onChange={(e) => setDelegateByApp((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      >
                        {boot.employees
                          .filter((e) => e.id !== boot.activeEmployee.id)
                          .map((e) => (
                            <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({tRole(locale, e.role)})</option>
                          ))}
                      </select>
                      <button
                        className="btn-secondary !py-1.5 !px-3 !text-xs"
                        disabled={busyId === app.id}
                        onClick={async () => {
                          const target = delegateByApp[app.id] ?? 'emp-grace';
                          setBusyId(app.id);
                          await delegateLeaveStep(boot.activeEmployee.id, app.id, target);
                          await onRefresh();
                          setBusyId(null);
                        }}
                      >
                        {t.extras.delegateStep}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CaseFilesView({
  boot,
  apps,
  locale,
}: {
  boot: BootstrapPayload;
  apps: LeaveApplication[];
  locale: string;
}) {
  const t = getUiText(locale);
  const [selectedId, setSelectedId] = useState<string>(apps[0]?.id ?? '');
  const selected = apps.find((a) => a.id === selectedId) ?? apps[0];

  const localizedLetterHtml = selected?.officialLetter
    ? buildLocalizedLetterHtml({
        locale,
        orgTitle: boot.organization.branding.letterheadTitle,
        address: boot.organization.branding.address,
        contactEmail: boot.organization.branding.contactEmail,
        ref: selected.officialLetter.referenceNumber,
        issuedAt: selected.officialLetter.issuedAt,
        type: selected.officialLetter.type,
        recipientName: selected.officialLetter.recipientName,
        employeeNumber: selected.officialLetter.employeeNumber,
        departmentName: selected.officialLetter.departmentName,
        categoryCode: selected.categoryCode,
        startDate: selected.officialLetter.startDate,
        endDate: selected.officialLetter.endDate,
        workingDays: selected.officialLetter.workingDays,
        expectedReturnDate: selected.officialLetter.expectedReturnDate,
        reasonOrNotes: selected.officialLetter.reasonOrNotes,
        signatoryName: selected.officialLetter.signatoryName,
        signatoryTitle: selected.officialLetter.signatoryTitle,
        accentColor: boot.organization.branding.primaryColor,
      })
    : '';

  function printLetter() {
    if (!localizedLetterHtml) return;
    const win = window.open('', '_blank', 'width=840,height=900');
    if (!win) return;
    win.document.write(localizedLetterHtml);
    win.document.close();
    win.focus();
    win.print();
  }

  function exportCaseJson() {
    if (!selected) return;
    const blob = new Blob([JSON.stringify(selected, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected.referenceNumber}-case-file.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-4 card-surface p-4 space-y-2 max-h-[680px] overflow-y-auto">
        <h3 className="text-sm font-bold text-slate-800 px-2 pb-1">{t.cases.listTitle} ({apps.length})</h3>
        {apps.length === 0 ? (
          <p className="text-xs text-slate-500 px-2 py-4">{t.cases.noRecords}</p>
        ) : (
          apps.map((app) => {
            const emp = boot.employees.find((e) => e.id === app.employeeId);
            return (
              <button
                key={app.id}
                onClick={() => setSelectedId(app.id)}
                className={`w-full text-start p-3 rounded-xl border transition ${
                  selected?.id === app.id ? 'border-brand-500 bg-brand-50' : 'border-borderSoft hover:bg-canvas'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-brand-700">{app.referenceNumber}</span>
                  <span className={`badge ${statusBadge(app.status)}`}>{tStatus(locale, app.status)}</span>
                </div>
                <p className="text-sm font-semibold text-slate-800 mt-1">{emp ? `${emp.firstName} ${emp.lastName}` : app.employeeId}</p>
                <p className="text-xs text-slate-500">{tCategoryName(locale, app.categoryCode)} &bull; {app.startDate} ({app.workingDays} {t.common.days})</p>
              </button>
            );
          })
        )}
      </div>

      <div className="lg:col-span-8 space-y-5">
        {!selected ? (
          <div className="card-surface p-10 text-center text-slate-500">{t.cases.selectPrompt}</div>
        ) : (
          <>
            <div className="card-surface p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-600">{t.cases.permanentLabel}</span>
                  <h3 className="text-lg font-bold text-slate-900">{selected.referenceNumber} — {tCategoryName(locale, selected.categoryCode)}</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className="btn-secondary" onClick={exportCaseJson}>
                    <Download className="h-4 w-4" /> {t.extras.exportArchive}
                  </button>
                  {selected.officialLetter && (
                    <button className="btn-primary" onClick={printLetter}>
                      <Printer className="h-4 w-4" /> {t.common.printPdf}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl bg-canvas p-3">
                  <span className="text-slate-500">{t.common.startDate}</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selected.startDate}</p>
                </div>
                <div className="rounded-xl bg-canvas p-3">
                  <span className="text-slate-500">{t.common.endDate}</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selected.endDate}</p>
                </div>
                <div className="rounded-xl bg-canvas p-3">
                  <span className="text-slate-500">{t.common.workingDays}</span>
                  <p className="font-bold text-slate-800 mt-0.5">{selected.workingDays} {t.common.days}</p>
                </div>
                <div className="rounded-xl bg-canvas p-3">
                  <span className="text-slate-500">{t.common.expectedReturn}</span>
                  <p className="font-bold text-brand-700 mt-0.5">{selected.expectedReturnDate}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">{t.cases.timelineTitle}</h4>
                <div className="space-y-3 border-s-2 border-brand-200 ps-4 ms-1.5">
                  {selected.timeline.map((ev) => (
                    <div key={ev.id} className="relative">
                      <span className="absolute -start-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-500 ring-4 ring-white" />
                      <p className="text-sm font-medium text-slate-800">{ev.summary}</p>
                      <p className="text-xs text-slate-400">
                        {ev.actorName} ({tRole(locale, ev.actorRole)}) &bull; {ev.timestamp.slice(0, 16).replace('T', ' ')} UTC
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {selected.officialLetter && (
              <div className="card-surface overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 bg-canvas border-b border-borderSoft">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <FileCheck2 className="h-4 w-4 text-brand-600" />
                    {selected.officialLetter.type === 'APPROVAL' ? t.cases.officialApprovalLetter : t.cases.officialRejectionLetter} ({selected.officialLetter.referenceNumber})
                  </div>
                  <span className="text-xs text-slate-500">{t.cases.pdfReadyNote}</span>
                </div>
                <iframe
                  title={t.cases.officialApprovalLetter}
                  srcDoc={localizedLetterHtml}
                  className="w-full h-[420px] bg-white border-0"
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function ReturnToWorkView({
  boot,
  apps,
  locale,
  onRefresh,
}: {
  boot: BootstrapPayload;
  apps: LeaveApplication[];
  locale: string;
  onRefresh: () => Promise<void>;
}) {
  const t = getUiText(locale);
  const canVerify = hasPermission(boot.activeEmployee.role, 'rtw:verify');
  const rtwApps = apps.filter((a) => a.returnToWork || a.status === 'RTW_PENDING');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [actualDates, setActualDates] = useState<Record<string, string>>({});

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">{t.rtw.title}</h2>
        <p className="text-sm text-slate-500">{t.rtw.subtitle}</p>
      </div>
      {rtwApps.length === 0 ? (
        <div className="card-surface p-10 text-center text-slate-500">{t.rtw.empty}</div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {rtwApps.map((app) => {
            const emp = boot.employees.find((e) => e.id === app.employeeId);
            const rtw = app.returnToWork!;
            return (
              <div key={app.id} className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{emp ? `${emp.firstName} ${emp.lastName}` : app.employeeId}</span>
                      <span className="text-xs text-slate-500">{app.referenceNumber} &bull; {tCategoryName(locale, app.categoryCode)}</span>
                      <span className={`badge ${statusBadge(rtw.verificationStatus)}`}>{tStatus(locale, rtw.verificationStatus)}</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">
                      {t.common.expectedReturn}: <strong>{rtw.expectedReturnDate}</strong>
                      {rtw.actualReturnDate && <> &bull; {t.rtw.actualReturn}: <strong>{rtw.actualReturnDate}</strong> ({tStatus(locale, rtw.exceptionType)})</>}
                    </p>
                  </div>
                </div>

                {rtw.verificationStatus === 'PENDING_SUBMISSION' && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-borderSoft">
                    <input
                      type="date"
                      className="input-field sm:w-44"
                      value={actualDates[app.id] ?? rtw.expectedReturnDate}
                      onChange={(e) => setActualDates((p) => ({ ...p, [app.id]: e.target.value }))}
                    />
                    <input
                      className="input-field flex-1"
                      placeholder={t.rtw.notesPlaceholder}
                      value={notes[app.id] ?? ''}
                      onChange={(e) => setNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                    />
                    <button
                      className="btn-primary"
                      onClick={async () => {
                        await submitRtw(boot.activeEmployee.id, app.id, actualDates[app.id] ?? rtw.expectedReturnDate, true, true, notes[app.id] ?? t.rtw.defaultNotes);
                        await onRefresh();
                      }}
                    >
                      <RotateCcw className="h-4 w-4" /> {t.rtw.submitRtw}
                    </button>
                  </div>
                )}

                {rtw.verificationStatus === 'SUBMITTED' && canVerify && (
                  <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-borderSoft">
                    <input
                      className="input-field flex-1"
                      placeholder={t.rtw.hrRemarksPlaceholder}
                      value={notes[app.id] ?? ''}
                      onChange={(e) => setNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                    />
                    <button
                      className="btn-primary"
                      onClick={async () => {
                        await verifyRtw(boot.activeEmployee.id, app.id, notes[app.id] ?? t.rtw.defaultHrNotes);
                        await onRefresh();
                      }}
                    >
                      <ShieldCheck className="h-4 w-4" /> {t.rtw.verifyClose}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function CalendarView({
  boot,
  apps,
  locale,
}: {
  boot: BootstrapPayload;
  apps: LeaveApplication[];
  locale: string;
}) {
  const t = getUiText(locale);
  return (
    <div className="space-y-5">
      <MonthlyCalendarGrid boot={boot} apps={apps} locale={locale} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 card-surface p-5 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">{t.calendar.title}</h2>
          <div className="space-y-3">
            {apps.filter((a) => a.status !== 'REJECTED').map((app) => {
              const emp = boot.employees.find((e) => e.id === app.employeeId);
              const pol = boot.policies.find((p) => p.categoryCode === app.categoryCode);
              return (
                <div key={app.id} className="flex items-center justify-between gap-4 rounded-xl border border-borderSoft p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: pol?.colorToken ?? '#0F6B5C' }}>
                      {emp?.avatarInitials ?? 'LF'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{emp ? `${emp.firstName} ${emp.lastName}` : app.employeeId}</p>
                      <p className="text-xs text-slate-500">{tCategoryName(locale, app.categoryCode)} &bull; {app.startDate} → {app.endDate}</p>
                    </div>
                  </div>
                  <span className={`badge ${statusBadge(app.status)}`}>{app.workingDays} {t.common.days} &bull; {tStatus(locale, app.status)}</span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="lg:col-span-4 card-surface p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2"><Calendar className="h-4 w-4 text-brand-600" /> {t.calendar.holidaysTitle}</h3>
          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {boot.holidays.map((h) => (
              <div key={h.id} className="flex items-center justify-between text-xs py-2 border-b border-borderSoft last:border-0">
                <span className="font-medium text-slate-700">{tHoliday(locale, h.name)}</span>
                <span className="font-mono text-brand-700">{h.date}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PoliciesView({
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
  const [savedCode, setSavedCode] = useState<string | null>(null);

  async function toggleProbation(p: LeavePolicy) {
    await updatePolicyRule(boot.activeEmployee.id, p.categoryCode, { allowedDuringProbation: !p.allowedDuringProbation });
    setSavedCode(p.categoryCode);
    await onRefresh();
    setTimeout(() => setSavedCode(null), 2000);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{t.policies.title}</h2>
          <p className="text-sm text-slate-500">{t.policies.subtitle}</p>
        </div>
        {!canManage && <span className="badge bg-canvas text-slate-600 border border-borderSoft">{t.policies.editHint}</span>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {boot.policies.map((p) => (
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
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-borderSoft text-xs">
              <div className="flex flex-wrap gap-2 text-slate-600">
                <span>{t.policies.notice}: <strong>{p.minNoticeDays} {t.common.days}</strong></span>
                <span>{t.policies.carryForward}: <strong>{p.maxCarryForwardDays} {t.common.days}</strong></span>
                <span>{t.policies.minService}: <strong>{p.minServiceMonths}m</strong></span>
              </div>
              {canManage ? (
                <button className="btn-secondary !py-1 !px-2.5 !text-xs" onClick={() => toggleProbation(p)}>
                  {savedCode === p.categoryCode ? t.common.saved : `${t.policies.probation}: ${p.allowedDuringProbation ? t.common.allowed : t.common.blocked}`}
                </button>
              ) : (
                <span className="text-slate-500">{t.policies.probation}: {p.allowedDuringProbation ? t.common.allowed : t.common.blocked}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="card-surface p-5 space-y-3">
        <h3 className="font-bold text-slate-900">{t.policies.workflowsTitle}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {boot.workflows.map((wf) => (
            <div key={wf.id} className="rounded-xl border border-borderSoft bg-canvas p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-slate-900">{tWorkflowName(locale, wf.name)}</span>
                <span className="badge bg-brand-50 text-brand-700 border border-brand-200">{tStatus(locale, wf.mode)}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                {wf.steps.map((st, idx) => (
                  <React.Fragment key={st.order}>
                    <span className="rounded-lg bg-white border border-borderSoft px-2.5 py-1">
                      {st.order}. {tStepLabel(locale, st.label)} ({st.escalationHours}h {t.policies.slaLabel})
                    </span>
                    {idx < wf.steps.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-slate-400 rtl:rotate-180" />}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PeopleView({ boot, locale }: { boot: BootstrapPayload; locale: string }) {
  const t = getUiText(locale);
  return (
    <div className="card-surface overflow-hidden">
      <div className="p-5 border-b border-borderSoft flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t.people.title}</h2>
          <p className="text-xs text-slate-500">{boot.organization.name} &bull; {boot.employees.length} {t.people.recordsLabel}</p>
        </div>
        <span className="badge bg-brand-50 text-brand-700 border border-brand-200"><Users className="h-3.5 w-3.5" /> {t.people.isolatedBadge}</span>
      </div>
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
                    <span className={`badge ${e.employmentStatus === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                      {tStatus(locale, e.employmentStatus)}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{e.hireDate}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReportsView({ reports, locale }: { reports: ReportsSummary | null; locale: string }) {
  const t = getUiText(locale);
  if (!reports) return <div className="card-surface p-8 text-center text-slate-500">{t.reports.loading}</div>;

  function exportCsv() {
    if (!reports) return;
    const rows = [
      t.reports.csvHeaders,
      ...reports.departmentUtilization.map((d) => [tDept(locale, d.departmentName), d.employeeCount, d.approvedDays, d.currentlyAbsent, d.absenceRatePct]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leaveflow-report-${locale}.csv`;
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
        <button className="btn-secondary" onClick={exportCsv}><Download className="h-4 w-4" /> {t.common.exportCsv}</button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.reports.activeEmployees, value: reports.totalEmployees },
          { label: t.reports.onLeaveToday, value: reports.activeOnLeaveToday },
          { label: t.reports.avgTurnaround, value: `${reports.avgApprovalTurnaroundHours}h` },
          { label: t.reports.approvedDaysYtd, value: reports.totalApprovedDaysYtd },
        ].map((k) => (
          <div key={k.label} className="card-surface p-4">
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-surface p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-800">{t.reports.deptUtilization}</h3>
          {reports.departmentUtilization.map((d) => (
            <div key={d.departmentId} className="space-y-1">
              <div className="flex justify-between text-xs gap-2">
                <span className="font-medium text-slate-700">{tDept(locale, d.departmentName)} ({d.employeeCount} {t.reports.staffWord})</span>
                <span className="text-slate-500">{d.approvedDays} {t.reports.approvedDaysWord} &bull; {d.absenceRatePct}% {t.reports.absentTodayWord}</span>
              </div>
              <div className="h-2 rounded-full bg-canvas overflow-hidden">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, d.approvedDays * 6)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card-surface p-5 space-y-3">
          <h3 className="font-bold text-sm text-slate-800">{t.reports.categoryDist}</h3>
          {reports.categoryDistribution.map((c) => (
            <div key={c.categoryCode} className="flex items-center justify-between text-sm py-2 border-b border-borderSoft last:border-0">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: c.colorToken }} />
                <span className="font-medium text-slate-800">{tCategoryName(locale, c.categoryCode)}</span>
              </div>
              <span className="text-xs font-semibold text-slate-600">{c.count} {t.reports.appsWord} &bull; {c.totalDays} {t.common.days}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AiAssistantView({ boot, locale }: { boot: BootstrapPayload; locale: string }) {
  const t = getUiText(locale);
  const [mode, setMode] = useState<'POLICY' | 'SIMULATOR' | 'HR_INTELLIGENCE'>('POLICY');
  const [prompt, setPrompt] = useState(t.ai.defaultPrompt);
  const [cat, setCat] = useState<LeaveCategoryCode>('ANNUAL');
  const [start, setStart] = useState('2027-02-01');
  const [end, setEnd] = useState('2027-02-05');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<{ answer: string; disclaimer: string; citations: string[]; provider: string } | null>(null);

  useEffect(() => {
    setPrompt(t.ai.defaultPrompt);
  }, [locale, t.ai.defaultPrompt]);

  async function ask() {
    setLoading(true);
    const res = await askAiAssistant(boot.activeEmployee.id, { mode, prompt, categoryCode: cat, startDate: start, endDate: end });
    // Translate disclaimers & restricted message cleanly when in non-EN locale
    const localizedDisclaimer =
      mode === 'HR_INTELLIGENCE' ? t.ai.disclaimerHr : mode === 'SIMULATOR' ? t.ai.disclaimerSimulator : t.ai.disclaimerPolicy;
    const isRestricted = /do not have permission/i.test(res.answer);
    setReply({
      ...res,
      answer: isRestricted ? t.ai.restrictedMsg : res.answer,
      disclaimer: localizedDisclaimer,
    });
    setLoading(false);
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="card-surface p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t.ai.title}</h2>
            <p className="text-xs text-slate-500">{t.ai.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['POLICY', 'SIMULATOR', 'HR_INTELLIGENCE'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition ${
                mode === m ? 'bg-brand-500 text-white border-brand-500' : 'bg-white text-slate-700 border-borderSoft hover:bg-brand-50'
              }`}
            >
              {m === 'POLICY' ? t.ai.modePolicy : m === 'SIMULATOR' ? t.ai.modeSimulator : t.ai.modeHr}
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
