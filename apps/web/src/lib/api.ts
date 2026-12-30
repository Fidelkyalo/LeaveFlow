'use client';

import {
  ApprovalWorkflow,
  AuditLogEntry,
  computeAvailableBalance,
  Department,
  EligibilityCheckResult,
  Employee,
  evaluateLeaveEligibility,
  hasPermission,
  KENYA_PUBLIC_HOLIDAYS_2026,
  LEAVE_CATEGORY_LABELS,
  LeaveApplication,
  LeaveBalance,
  LeaveCategoryCode,
  LeavePolicy,
  NotificationItem,
  OfficialLetter,
  Organization,
  PublicHoliday,
  ReportsSummary,
  ReturnExceptionType,
  SEED_APPLICATIONS,
  SEED_AUDIT_LOGS,
  SEED_BALANCES,
  SEED_DEPARTMENTS,
  SEED_EMPLOYEES,
  SEED_NOTIFICATIONS,
  SEED_ORGANIZATIONS,
  SEED_POLICIES,
  SEED_WORKFLOWS,
} from '@leaveflow/shared';

export interface BalanceSummaryRow {
  categoryCode: LeaveCategoryCode;
  categoryName: string;
  colorToken: string;
  isPaid: boolean;
  accrualMethod: string;
  entitledDays: number;
  carriedForwardDays: number;
  usedDays: number;
  pendingDays: number;
  availableDays: number;
}

export interface BootstrapPayload {
  organization: Organization;
  activeEmployee: Employee;
  employees: Employee[];
  departments: Department[];
  policies: LeavePolicy[];
  workflows: ApprovalWorkflow[];
  holidays: PublicHoliday[];
  balances: BalanceSummaryRow[];
  deploymentMode: string;
  persistenceMode: string;
  aiMode: string;
  connectedToApi: boolean;
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

// In-browser fallback state powered by the exact same @leaveflow/shared engine
// so the app remains fully interactive even if only `apps/web` is started.
const fallbackState = {
  organizations: structuredClone(SEED_ORGANIZATIONS),
  departments: structuredClone(SEED_DEPARTMENTS),
  employees: structuredClone(SEED_EMPLOYEES),
  policies: structuredClone(SEED_POLICIES),
  balances: structuredClone(SEED_BALANCES) as LeaveBalance[],
  workflows: structuredClone(SEED_WORKFLOWS),
  holidays: structuredClone(KENYA_PUBLIC_HOLIDAYS_2026),
  applications: structuredClone(SEED_APPLICATIONS) as LeaveApplication[],
  notifications: structuredClone(SEED_NOTIFICATIONS) as NotificationItem[],
  auditLogs: structuredClone(SEED_AUDIT_LOGS) as AuditLogEntry[],
  seq: 59,
};

function buildLetterHtml(org: Organization, emp: Employee, deptName: string, app: LeaveApplication, type: 'APPROVAL' | 'REJECTION', notes: string): OfficialLetter {
  const catName = LEAVE_CATEGORY_LABELS[app.categoryCode];
  const isApproval = type === 'APPROVAL';
  const accent = isApproval ? org.branding.primaryColor : '#B91C1C';
  return {
    id: `ltr-${Date.now()}`,
    applicationId: app.id,
    referenceNumber: app.referenceNumber,
    type,
    issuedAt: new Date().toISOString(),
    signatoryName: org.branding.signatoryName,
    signatoryTitle: org.branding.signatoryTitle,
    recipientName: `${emp.firstName} ${emp.lastName}`,
    employeeNumber: emp.employeeNumber,
    departmentName: deptName,
    leaveCategoryName: catName,
    startDate: app.startDate,
    endDate: app.endDate,
    workingDays: app.workingDays,
    expectedReturnDate: app.expectedReturnDate,
    reasonOrNotes: notes,
    htmlContent: `<!DOCTYPE html><html><head><meta charset="utf-8"/><style>body{font-family:Georgia,serif;padding:32px;color:#1f2937;line-height:1.6}h2{color:${accent};font-family:Arial,sans-serif;margin:0}table{width:100%;border-collapse:collapse;margin:18px 0;font-family:Arial,sans-serif;font-size:13px}th,td{border:1px solid #e5e7eb;padding:8px 10px;text-align:left}th{background:#f3f4f6;width:36%}</style></head><body><h2>${org.branding.letterheadTitle}</h2><p style="font-family:Arial,sans-serif;font-size:12px;color:#4b5563">${org.branding.address} • ${org.branding.contactEmail}</p><hr style="border:none;border-top:3px solid ${accent};margin:14px 0"/><p><strong>Ref:</strong> ${app.referenceNumber} &nbsp;|&nbsp; <strong>Status:</strong> ${isApproval ? 'APPROVED' : 'NOT APPROVED'}</p><p>Dear ${emp.firstName} ${emp.lastName},</p><p>${isApproval ? `Your application for <strong>${catName}</strong> has been formally approved. You've got to rest, ${emp.firstName}.` : `Following policy review, your application for <strong>${catName}</strong> could not be approved at this time.`}</p><table><tr><th>Employee</th><td>${emp.firstName} ${emp.lastName} (${emp.employeeNumber})</td></tr><tr><th>Department</th><td>${deptName}</td></tr><tr><th>Leave Dates</th><td>${app.startDate} to ${app.endDate} (${app.workingDays} working days)</td></tr>${isApproval ? `<tr><th>Expected Return</th><td><strong>${app.expectedReturnDate}</strong></td></tr>` : ''}<tr><th>Notes</th><td>${notes || 'None'}</td></tr></table><p style="margin-top:28px;font-family:Arial,sans-serif;font-size:13px"><strong>${org.branding.signatoryName}</strong><br/>${org.branding.signatoryTitle}</p></body></html>`,
  };
}

// Hydrate initial letter HTML for fallback preview
for (const app of fallbackState.applications) {
  if (app.officialLetter && !app.officialLetter.htmlContent) {
    const emp = fallbackState.employees.find((e) => e.id === app.employeeId);
    const dept = fallbackState.departments.find((d) => d.id === emp?.departmentId);
    if (emp) {
      app.officialLetter.htmlContent = buildLetterHtml(
        fallbackState.organizations[0],
        emp,
        dept?.name ?? 'General',
        app,
        app.officialLetter.type,
        app.officialLetter.reasonOrNotes,
      ).htmlContent;
    }
  }
}

async function tryFetch<T>(path: string, employeeId: string, options?: RequestInit): Promise<{ ok: true; data: T } | { ok: false }> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'x-org-id': 'org-savannah-tech',
        'x-employee-id': employeeId,
        ...(options?.headers ?? {}),
      },
      cache: 'no-store',
    });
    if (!res.ok) return { ok: false };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false };
  }
}

export async function fetchBootstrap(employeeId: string): Promise<BootstrapPayload> {
  const remote = await tryFetch<Omit<BootstrapPayload, 'connectedToApi'>>('/bootstrap', employeeId);
  if (remote.ok) {
    return { ...remote.data, connectedToApi: true };
  }
  const activeEmployee = fallbackState.employees.find((e) => e.id === employeeId) ?? fallbackState.employees[0];
  const balances: BalanceSummaryRow[] = fallbackState.policies.map((p) => {
    const bal = fallbackState.balances.find((b) => b.employeeId === activeEmployee.id && b.categoryCode === p.categoryCode);
    return {
      categoryCode: p.categoryCode,
      categoryName: p.name,
      colorToken: p.colorToken,
      isPaid: p.isPaid,
      accrualMethod: p.accrualMethod,
      ...computeAvailableBalance(bal),
    };
  });
  return {
    organization: fallbackState.organizations[0],
    activeEmployee,
    employees: fallbackState.employees,
    departments: fallbackState.departments,
    policies: fallbackState.policies,
    workflows: fallbackState.workflows,
    holidays: fallbackState.holidays,
    balances,
    deploymentMode: 'saas',
    persistenceMode: 'local-shared-engine',
    aiMode: 'deterministic-grounded',
    connectedToApi: false,
  };
}

export async function fetchApplications(employeeId: string): Promise<LeaveApplication[]> {
  const remote = await tryFetch<LeaveApplication[]>('/applications', employeeId);
  if (remote.ok) return remote.data;
  const emp = fallbackState.employees.find((e) => e.id === employeeId) ?? fallbackState.employees[0];
  if (hasPermission(emp.role, 'leave:read_all')) {
    return [...fallbackState.applications].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }
  if (hasPermission(emp.role, 'leave:read_team')) {
    const team = new Set(fallbackState.employees.filter((e) => e.id === emp.id || e.managerId === emp.id).map((e) => e.id));
    return fallbackState.applications.filter((a) => team.has(a.employeeId)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }
  return fallbackState.applications.filter((a) => a.employeeId === emp.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export async function fetchNotifications(employeeId: string): Promise<NotificationItem[]> {
  const remote = await tryFetch<NotificationItem[]>('/notifications', employeeId);
  if (remote.ok) return remote.data;
  return fallbackState.notifications
    .filter((n) => n.recipientEmployeeId === employeeId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchReports(employeeId: string): Promise<ReportsSummary> {
  const remote = await tryFetch<ReportsSummary>('/reports/summary', employeeId);
  if (remote.ok) return remote.data;
  const apps = fallbackState.applications;
  const today = '2026-12-30';
  const catMap = new Map<LeaveCategoryCode, { count: number; totalDays: number }>();
  let totalApprovedDaysYtd = 0;
  for (const a of apps) {
    if (['APPROVED', 'RTW_PENDING', 'COMPLETED'].includes(a.status)) {
      totalApprovedDaysYtd += a.workingDays;
      const cur = catMap.get(a.categoryCode) ?? { count: 0, totalDays: 0 };
      catMap.set(a.categoryCode, { count: cur.count + 1, totalDays: cur.totalDays + a.workingDays });
    }
  }
  return {
    totalEmployees: fallbackState.employees.length,
    activeOnLeaveToday: apps.filter((a) => a.status === 'APPROVED' && a.startDate <= today && a.endDate >= today).length,
    pendingApplications: apps.filter((a) => ['SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED'].includes(a.status)).length,
    avgApprovalTurnaroundHours: 14.2,
    totalApprovedDaysYtd,
    overdueRtwCount: apps.filter((a) => a.status === 'RTW_PENDING' && a.returnToWork?.verificationStatus === 'PENDING_SUBMISSION').length,
    categoryDistribution: Array.from(catMap.entries()).map(([code, v]) => ({
      categoryCode: code,
      name: LEAVE_CATEGORY_LABELS[code],
      count: v.count,
      totalDays: v.totalDays,
      colorToken: fallbackState.policies.find((p) => p.categoryCode === code)?.colorToken ?? '#0F6B5C',
    })),
    departmentUtilization: fallbackState.departments.map((d) => {
      const emps = fallbackState.employees.filter((e) => e.departmentId === d.id);
      const ids = new Set(emps.map((e) => e.id));
      const approvedDays = apps.filter((a) => ids.has(a.employeeId) && ['APPROVED', 'RTW_PENDING', 'COMPLETED'].includes(a.status)).reduce((s, a) => s + a.workingDays, 0);
      const currentlyAbsent = apps.filter((a) => ids.has(a.employeeId) && a.status === 'APPROVED' && a.startDate <= today && a.endDate >= today).length;
      return {
        departmentId: d.id,
        departmentName: d.name,
        employeeCount: emps.length,
        approvedDays,
        currentlyAbsent,
        absenceRatePct: emps.length ? Math.round((currentlyAbsent / emps.length) * 100) : 0,
      };
    }),
    monthlyTrend: [
      { month: 'Sep', submitted: 3, approved: 3, rejected: 0 },
      { month: 'Oct', submitted: 5, approved: 4, rejected: 1 },
      { month: 'Nov', submitted: 4, approved: 4, rejected: 0 },
      { month: 'Dec', submitted: apps.filter((a) => a.submittedAt.startsWith('2026-12')).length, approved: 2, rejected: 0 },
    ],
  };
}

export async function runEligibilityCheck(
  employeeId: string,
  categoryCode: LeaveCategoryCode,
  startDate: string,
  endDate: string,
): Promise<EligibilityCheckResult> {
  const remote = await tryFetch<EligibilityCheckResult>('/eligibility/check', employeeId, {
    method: 'POST',
    body: JSON.stringify({ categoryCode, startDate, endDate }),
  });
  if (remote.ok) return remote.data;
  const employee = fallbackState.employees.find((e) => e.id === employeeId) ?? fallbackState.employees[0];
  const dept = fallbackState.departments.find((d) => d.id === employee.departmentId);
  const policy = fallbackState.policies.find((p) => p.categoryCode === categoryCode)!;
  const balance = fallbackState.balances.find((b) => b.employeeId === employee.id && b.categoryCode === categoryCode);
  const workflow = policy.requiresHrReview ? fallbackState.workflows[1] : fallbackState.workflows[0];
  return evaluateLeaveEligibility({
    organization: fallbackState.organizations[0],
    department: dept,
    employee,
    policy,
    balance,
    holidays: fallbackState.holidays,
    workflow,
    existingApplications: fallbackState.applications,
    allEmployees: fallbackState.employees,
    startDate,
    endDate,
  });
}

export async function submitLeaveApplication(
  employeeId: string,
  payload: {
    categoryCode: LeaveCategoryCode;
    startDate: string;
    endDate: string;
    reason: string;
    handoverEmployeeId?: string;
    handoverNotes?: string;
    contactDuringLeave?: string;
    documentFileName?: string;
  },
): Promise<{ app?: LeaveApplication; error?: string }> {
  const remote = await tryFetch<LeaveApplication>('/applications', employeeId, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (remote.ok) return { app: remote.data };
  const check = await runEligibilityCheck(employeeId, payload.categoryCode, payload.startDate, payload.endDate);
  if (!check.canSubmit) {
    return { error: check.eligibility.reasons[0] || 'Insufficient balance or policy restriction.' };
  }
  const emp = fallbackState.employees.find((e) => e.id === employeeId)!;
  const mgr = fallbackState.employees.find((e) => e.id === emp.managerId) ?? fallbackState.employees.find((e) => e.role === 'HR_MANAGER')!;
  const now = new Date().toISOString();
  const ref = `SDL-LV-2026-${String(fallbackState.seq++).padStart(4, '0')}`;
  const app: LeaveApplication = {
    id: `app-${Date.now()}`,
    referenceNumber: ref,
    organizationId: 'org-savannah-tech',
    employeeId,
    categoryCode: payload.categoryCode,
    startDate: payload.startDate,
    endDate: payload.endDate,
    workingDays: check.workingDayBreakdown.workingDays,
    calendarDays: check.workingDayBreakdown.calendarDays,
    expectedReturnDate: check.workingDayBreakdown.expectedReturnDate,
    reason: payload.reason,
    handoverEmployeeId: payload.handoverEmployeeId,
    handoverNotes: payload.handoverNotes,
    contactDuringLeave: payload.contactDuringLeave,
    status: 'IN_REVIEW',
    workflowId: fallbackState.workflows[0].id,
    workflowName: check.approvalRequirement.workflowName,
    approvalSteps: check.approvalRequirement.approvalSteps.map((s, idx) => {
      const target = s.approverRole === 'LINE_MANAGER' ? mgr : fallbackState.employees.find((e) => e.role === s.approverRole) ?? mgr;
      return {
        id: `step-${Date.now()}-${idx}`,
        order: s.order,
        label: s.label,
        approverRole: s.approverRole,
        assignedApproverId: target.id,
        assignedApproverName: `${target.firstName} ${target.lastName}`,
        status: idx === 0 ? 'PENDING' : 'WAITING',
        escalationDueAt: new Date(Date.now() + s.escalationHours * 3_600_000).toISOString(),
      };
    }),
    documents: payload.documentFileName
      ? [
          {
            id: `doc-${Date.now()}`,
            fileName: payload.documentFileName,
            mimeType: 'application/pdf',
            sizeBytes: 118_000,
            uploadedAt: now,
            uploadedBy: `${emp.firstName} ${emp.lastName}`,
            storageKey: `org-savannah-tech/${ref}/${payload.documentFileName}`,
            documentKind: 'SUPPORTING_DOC',
          },
        ]
      : [],
    timeline: [
      {
        id: `ev-${Date.now()}`,
        timestamp: now,
        actorId: emp.id,
        actorName: `${emp.firstName} ${emp.lastName}`,
        actorRole: emp.role,
        eventType: 'APPLICATION_SUBMITTED',
        summary: `Submitted ${LEAVE_CATEGORY_LABELS[payload.categoryCode]} (${check.workingDayBreakdown.workingDays} working days).`,
      },
    ],
    submittedAt: now,
    createdAt: now,
    updatedAt: now,
  };
  const bal = fallbackState.balances.find((b) => b.employeeId === employeeId && b.categoryCode === payload.categoryCode);
  if (bal && !check.balance.isUnlimitedOrPerEvent) bal.pendingDays += app.workingDays;
  fallbackState.applications.unshift(app);
  return { app };
}

export async function decideLeave(
  employeeId: string,
  appId: string,
  action: 'APPROVE' | 'REJECT' | 'REQUEST_INFO',
  comment: string,
): Promise<LeaveApplication | undefined> {
  const remote = await tryFetch<LeaveApplication>(`/applications/${appId}/decision`, employeeId, {
    method: 'POST',
    body: JSON.stringify({ action, comment }),
  });
  if (remote.ok) return remote.data;
  const actor = fallbackState.employees.find((e) => e.id === employeeId)!;
  const app = fallbackState.applications.find((a) => a.id === appId);
  if (!app) return undefined;
  const step = app.approvalSteps.find((s) => s.status === 'PENDING' || s.status === 'INFO_REQUESTED');
  if (!step) return app;
  const now = new Date().toISOString();
  const emp = fallbackState.employees.find((e) => e.id === app.employeeId)!;
  const dept = fallbackState.departments.find((d) => d.id === emp.departmentId);
  const bal = fallbackState.balances.find((b) => b.employeeId === emp.id && b.categoryCode === app.categoryCode);

  if (action === 'REQUEST_INFO') {
    step.status = 'INFO_REQUESTED';
    step.comment = comment;
    app.status = 'INFO_REQUESTED';
    app.timeline.push({ id: `ev-${Date.now()}`, timestamp: now, actorId: actor.id, actorName: `${actor.firstName} ${actor.lastName}`, actorRole: actor.role, eventType: 'INFO_REQUESTED', summary: `Info requested: ${comment}` });
  } else if (action === 'REJECT') {
    step.status = 'REJECTED';
    step.comment = comment;
    step.decidedAt = now;
    app.status = 'REJECTED';
    app.rejectionReason = comment;
    app.finalDecisionAt = now;
    if (bal) bal.pendingDays = Math.max(0, bal.pendingDays - app.workingDays);
    app.officialLetter = buildLetterHtml(fallbackState.organizations[0], emp, dept?.name ?? 'General', app, 'REJECTION', comment);
    app.timeline.push({ id: `ev-${Date.now()}`, timestamp: now, actorId: actor.id, actorName: `${actor.firstName} ${actor.lastName}`, actorRole: actor.role, eventType: 'STEP_REJECTED', summary: `Rejected by ${actor.firstName}: ${comment}` });
  } else {
    step.status = 'APPROVED';
    step.comment = comment || 'Approved.';
    step.decidedAt = now;
    app.timeline.push({ id: `ev-${Date.now()}`, timestamp: now, actorId: actor.id, actorName: `${actor.firstName} ${actor.lastName}`, actorRole: actor.role, eventType: 'STEP_APPROVED', summary: `Step approved by ${actor.firstName} ${actor.lastName}.` });
    const next = app.approvalSteps.find((s) => s.status === 'WAITING');
    if (next) {
      next.status = 'PENDING';
    } else {
      app.status = 'APPROVED';
      app.finalDecisionAt = now;
      if (bal) {
        bal.pendingDays = Math.max(0, bal.pendingDays - app.workingDays);
        bal.usedDays += app.workingDays;
      }
      app.officialLetter = buildLetterHtml(fallbackState.organizations[0], emp, dept?.name ?? 'General', app, 'APPROVAL', step.comment);
      app.returnToWork = {
        id: `rtw-${Date.now()}`,
        applicationId: app.id,
        employeeId: emp.id,
        expectedReturnDate: app.expectedReturnDate,
        exceptionType: 'ON_TIME',
        fitToWorkConfirmed: false,
        handoverReclaimed: false,
        verificationStatus: 'PENDING_SUBMISSION',
      };
      app.timeline.push({ id: `ev-${Date.now()}-ltr`, timestamp: now, actorId: actor.id, actorName: `${actor.firstName} ${actor.lastName}`, actorRole: actor.role, eventType: 'OFFICIAL_LETTER_GENERATED', summary: `Official Approval Letter ${app.referenceNumber} issued.` });
    }
  }
  app.updatedAt = now;
  return app;
}

export async function submitRtw(
  employeeId: string,
  appId: string,
  actualReturnDate: string,
  fitToWorkConfirmed: boolean,
  handoverReclaimed: boolean,
  employeeNotes: string,
): Promise<LeaveApplication | undefined> {
  const remote = await tryFetch<LeaveApplication>(`/applications/${appId}/rtw/submit`, employeeId, {
    method: 'POST',
    body: JSON.stringify({ actualReturnDate, fitToWorkConfirmed, handoverReclaimed, employeeNotes }),
  });
  if (remote.ok) return remote.data;
  const app = fallbackState.applications.find((a) => a.id === appId);
  const emp = fallbackState.employees.find((e) => e.id === employeeId)!;
  if (!app) return undefined;
  const exceptionType: ReturnExceptionType =
    actualReturnDate < app.expectedReturnDate ? 'EARLY_RETURN' : actualReturnDate > app.expectedReturnDate ? 'LATE_RETURN' : 'ON_TIME';
  const now = new Date().toISOString();
  app.returnToWork = {
    id: app.returnToWork?.id ?? `rtw-${Date.now()}`,
    applicationId: app.id,
    employeeId: app.employeeId,
    expectedReturnDate: app.expectedReturnDate,
    actualReturnDate,
    exceptionType,
    fitToWorkConfirmed,
    handoverReclaimed,
    employeeNotes,
    submittedAt: now,
    verificationStatus: 'SUBMITTED',
  };
  app.status = 'RTW_PENDING';
  app.timeline.push({ id: `ev-${Date.now()}`, timestamp: now, actorId: emp.id, actorName: `${emp.firstName} ${emp.lastName}`, actorRole: emp.role, eventType: 'RTW_SUBMITTED', summary: `RTW submitted (${exceptionType}).` });
  return app;
}

export async function verifyRtw(employeeId: string, appId: string, hrNotes: string): Promise<LeaveApplication | undefined> {
  const remote = await tryFetch<LeaveApplication>(`/applications/${appId}/rtw/verify`, employeeId, {
    method: 'POST',
    body: JSON.stringify({ hrNotes }),
  });
  if (remote.ok) return remote.data;
  const actor = fallbackState.employees.find((e) => e.id === employeeId)!;
  const app = fallbackState.applications.find((a) => a.id === appId);
  if (!app || !app.returnToWork) return undefined;
  const now = new Date().toISOString();
  app.returnToWork.verificationStatus = 'VERIFIED';
  app.returnToWork.verifiedById = actor.id;
  app.returnToWork.verifiedByName = `${actor.firstName} ${actor.lastName}`;
  app.returnToWork.verifiedAt = now;
  app.returnToWork.hrNotes = hrNotes;
  app.status = 'COMPLETED';
  app.timeline.push({ id: `ev-${Date.now()}`, timestamp: now, actorId: actor.id, actorName: `${actor.firstName} ${actor.lastName}`, actorRole: actor.role, eventType: 'RTW_VERIFIED', summary: `Verified by ${actor.firstName} ${actor.lastName}. Case closed.` });
  return app;
}

export async function askAiAssistant(
  employeeId: string,
  payload: { mode: 'POLICY' | 'SIMULATOR' | 'HR_INTELLIGENCE'; prompt: string; categoryCode?: LeaveCategoryCode; startDate?: string; endDate?: string },
): Promise<{ answer: string; disclaimer: string; citations: string[]; provider: string }> {
  const remote = await tryFetch<{ answer: string; disclaimer: string; citations: string[]; provider: string }>('/ai/assistant', employeeId, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (remote.ok) return remote.data;

  const emp = fallbackState.employees.find((e) => e.id === employeeId)!;
  if (payload.mode === 'HR_INTELLIGENCE') {
    if (!hasPermission(emp.role, 'ai:hr_intelligence')) {
      return {
        provider: 'deterministic-grounded',
        disclaimer: 'Access restricted to HR, Director, and Owner roles.',
        answer: 'You do not have permission to query organization-wide workforce analytics. Switch to Grace Wanjiku (HR Manager) or use the Policy Assistant.',
        citations: [],
      };
    }
    const r = await fetchReports(employeeId);
    return {
      provider: 'deterministic-grounded',
      disclaimer: 'Evidence-based insight derived from authorized LeaveFlow data. Human HR decisions remain authoritative.',
      answer: `Across ${r.totalEmployees} employees, ${r.activeOnLeaveToday} are currently on leave today and ${r.pendingApplications} request(s) are pending approval. Average turnaround is ${r.avgApprovalTurnaroundHours}h, YTD approved days: ${r.totalApprovedDaysYtd}, and pending RTW submissions: ${r.overdueRtwCount}.`,
      citations: ['ReportsSummary', 'ReturnToWork Ledger'],
    };
  }
  if (payload.mode === 'SIMULATOR' && payload.categoryCode && payload.startDate && payload.endDate) {
    const check = await runEligibilityCheck(employeeId, payload.categoryCode, payload.startDate, payload.endDate);
    return {
      provider: 'deterministic-grounded',
      disclaimer: 'Explains authoritative LeaveFlow policy engine output; final approval requires human action.',
      answer: `Outcome: ${check.overallStatus.replace(/_/g, ' ')}. ${check.workingDayBreakdown.workingDays} working day(s) charged (expected return: ${check.workingDayBreakdown.expectedReturnDate}). ${check.workingDayBreakdown.holidayDaysExcluded.length ? `Excluded holiday(s): ${check.workingDayBreakdown.holidayDaysExcluded.map((h) => h.name).join(', ')}. ` : ''}${check.eligibility.passed ? 'Eligibility passed.' : `Blocked: ${check.eligibility.reasons.join(' ')}`} ${check.balance.isUnlimitedOrPerEvent ? '' : `Projected balance remaining: ${check.balance.projectedRemainingDays} days.`}`,
      citations: [`${check.categoryName} Policy`, check.approvalRequirement.workflowName],
    };
  }
  const p = fallbackState.policies.find((x) => payload.prompt.toLowerCase().includes(x.name.toLowerCase()) || payload.prompt.toLowerCase().includes(x.categoryCode.toLowerCase())) ?? fallbackState.policies[0];
  return {
    provider: 'deterministic-grounded',
    disclaimer: 'Grounded in approved organizational policies. AI never alters balances or approves requests.',
    answer: `${p.name}: ${p.description} Entitlement: ${p.annualEntitlementDays} day(s) (${p.accrualMethod.toLowerCase()}). Carry-forward max: ${p.maxCarryForwardDays} day(s). Minimum notice: ${p.minNoticeDays} day(s). Allowed during probation: ${p.allowedDuringProbation ? 'Yes' : 'No'}.`,
    citations: [`Policy: ${p.name}`],
  };
}

export async function updatePolicyRule(employeeId: string, categoryCode: LeaveCategoryCode, patch: Partial<LeavePolicy>): Promise<LeavePolicy | undefined> {
  const remote = await tryFetch<LeavePolicy>(`/policies/${categoryCode}`, employeeId, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  if (remote.ok) return remote.data;
  const pol = fallbackState.policies.find((p) => p.categoryCode === categoryCode);
  if (!pol) return undefined;
  Object.assign(pol, patch);
  return pol;
}

export async function createEmployeeRecord(employeeId: string, payload: Partial<Employee>): Promise<Employee | undefined> {
  const remote = await tryFetch<Employee>('/employees', employeeId, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (remote.ok) return remote.data;
  if (!payload.firstName || !payload.lastName || !payload.email || !payload.departmentId) return undefined;
  const created: Employee = {
    id: `emp-${Date.now()}`,
    organizationId: 'org-savannah-tech',
    employeeNumber: `SDL-${String(fallbackState.employees.length + 201).padStart(4, '0')}`,
    firstName: payload.firstName,
    lastName: payload.lastName,
    email: payload.email,
    departmentId: payload.departmentId,
    positionTitle: payload.positionTitle || 'Team Member',
    role: payload.role || 'EMPLOYEE',
    gender: payload.gender || 'PREFER_NOT_TO_SAY',
    employmentType: payload.employmentType || 'PERMANENT',
    employmentStatus: payload.employmentStatus || 'PROBATION',
    hireDate: payload.hireDate || new Date().toISOString().slice(0, 10),
    workScheduleDays: [1, 2, 3, 4, 5],
    preferredLanguage: 'en',
    countryCode: 'KE',
    avatarInitials: `${payload.firstName[0]}${payload.lastName[0]}`.toUpperCase(),
  };
  fallbackState.employees.push(created);
  return created;
}

export async function updateEmployeeRecord(employeeId: string, targetId: string, patch: Partial<Employee>): Promise<Employee | undefined> {
  const remote = await tryFetch<Employee>(`/employees/${targetId}`, employeeId, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  if (remote.ok) return remote.data;
  const emp = fallbackState.employees.find((e) => e.id === targetId);
  if (!emp) return undefined;
  Object.assign(emp, patch);
  return emp;
}

export async function addCustomHoliday(employeeId: string, name: string, date: string): Promise<PublicHoliday | undefined> {
  const remote = await tryFetch<PublicHoliday>('/holidays', employeeId, {
    method: 'POST',
    body: JSON.stringify({ name, date }),
  });
  if (remote.ok) return remote.data;
  const h: PublicHoliday = { id: `hol-${Date.now()}`, organizationId: 'org-savannah-tech', countryCode: 'KE', date, name, isRecurringAnnual: false };
  fallbackState.holidays.push(h);
  return h;
}

export async function deleteCustomHoliday(employeeId: string, holidayId: string): Promise<boolean> {
  const remote = await tryFetch<{ deleted: boolean }>(`/holidays/${holidayId}`, employeeId, { method: 'DELETE' });
  if (remote.ok) return true;
  const idx = fallbackState.holidays.findIndex((h) => h.id === holidayId);
  if (idx >= 0) fallbackState.holidays.splice(idx, 1);
  return true;
}

export async function adjustEmployeeBalance(
  employeeId: string,
  targetEmployeeId: string,
  categoryCode: LeaveCategoryCode,
  adjustmentDays: number,
  reason: string,
): Promise<boolean> {
  const remote = await tryFetch('/balances/adjust', employeeId, {
    method: 'POST',
    body: JSON.stringify({ employeeId: targetEmployeeId, categoryCode, adjustmentDays, reason }),
  });
  if (remote.ok) return true;
  const bal = fallbackState.balances.find((b) => b.employeeId === targetEmployeeId && b.categoryCode === categoryCode);
  if (bal) bal.adjustedDays += adjustmentDays;
  return true;
}

export async function updateOrgBranding(employeeId: string, patch: Partial<Organization['branding']>): Promise<Organization | undefined> {
  const remote = await tryFetch<Organization>('/organization/branding', employeeId, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  if (remote.ok) return remote.data;
  Object.assign(fallbackState.organizations[0].branding, patch);
  return fallbackState.organizations[0];
}

export async function delegateLeaveStep(employeeId: string, appId: string, delegateToEmployeeId: string): Promise<LeaveApplication | undefined> {
  const remote = await tryFetch<LeaveApplication>(`/applications/${appId}/decision`, employeeId, {
    method: 'POST',
    body: JSON.stringify({ action: 'DELEGATE', delegateToEmployeeId }),
  });
  if (remote.ok) return remote.data;
  const app = fallbackState.applications.find((a) => a.id === appId);
  const delegate = fallbackState.employees.find((e) => e.id === delegateToEmployeeId);
  const step = app?.approvalSteps.find((s) => s.status === 'PENDING' || s.status === 'INFO_REQUESTED');
  if (app && delegate && step) {
    step.assignedApproverId = delegate.id;
    step.assignedApproverName = `${delegate.firstName} ${delegate.lastName}`;
    step.status = 'PENDING';
  }
  return app;
}

export async function replyInfoRequest(
  employeeId: string,
  appId: string,
  message: string,
  documentFileName?: string,
): Promise<LeaveApplication | undefined> {
  const remote = await tryFetch<LeaveApplication>(`/applications/${appId}/reply-info`, employeeId, {
    method: 'POST',
    body: JSON.stringify({ message, documentFileName }),
  });
  if (remote.ok) return remote.data;
  const app = fallbackState.applications.find((a) => a.id === appId);
  if (app) {
    app.status = 'IN_REVIEW';
    const step = app.approvalSteps.find((s) => s.status === 'INFO_REQUESTED');
    if (step) step.status = 'PENDING';
  }
  return app;
}

export async function markAllNotificationsRead(employeeId: string): Promise<void> {
  const remote = await tryFetch('/notifications/read-all', employeeId, { method: 'POST' });
  if (remote.ok) return;
  for (const n of fallbackState.notifications) {
    if (n.recipientEmployeeId === employeeId) n.read = true;
  }
}

export async function fetchAuditLogs(employeeId: string): Promise<AuditLogEntry[]> {
  const remote = await tryFetch<AuditLogEntry[]>('/audit-logs', employeeId);
  if (remote.ok) return remote.data;
  return [...fallbackState.auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createWorkflowRecord(
  employeeId: string,
  payload: { name: string; mode: 'SEQUENTIAL' | 'PARALLEL' | 'CONDITIONAL' | 'SINGLE'; steps: Array<{ order: number; label: string; approverRole: Employee['role']; mode: 'SINGLE' | 'PARALLEL'; escalationHours: number }> },
): Promise<ApprovalWorkflow | undefined> {
  const remote = await tryFetch<ApprovalWorkflow>('/workflows', employeeId, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (remote.ok) return remote.data;
  const created: ApprovalWorkflow = {
    id: `wf-${Date.now()}`,
    organizationId: 'org-savannah-tech',
    name: payload.name,
    mode: payload.mode,
    isDefault: false,
    steps: payload.steps,
    updatedAt: new Date().toISOString(),
  };
  fallbackState.workflows.push(created);
  return created;
}

export async function deleteWorkflowRecord(employeeId: string, workflowId: string): Promise<boolean> {
  const remote = await tryFetch<{ deleted: boolean }>(`/workflows/${workflowId}`, employeeId, { method: 'DELETE' });
  if (remote.ok) return true;
  const idx = fallbackState.workflows.findIndex((w) => w.id === workflowId && !w.isDefault);
  if (idx >= 0) fallbackState.workflows.splice(idx, 1);
  return true;
}

export async function bulkImportEmployeeRecords(
  employeeId: string,
  rows: Array<{ firstName: string; lastName: string; email: string; departmentCode?: string; positionTitle?: string; role?: Employee['role'] }>,
): Promise<{ imported: number; skipped: number }> {
  const remote = await tryFetch<{ imported: Employee[]; skipped: number }>('/employees/bulk', employeeId, {
    method: 'POST',
    body: JSON.stringify({ rows }),
  });
  if (remote.ok) return { imported: remote.data.imported.length, skipped: remote.data.skipped };
  let imported = 0;
  let skipped = 0;
  for (const r of rows) {
    if (!r.firstName || !r.lastName || !r.email || fallbackState.employees.some((e) => e.email.toLowerCase() === r.email.toLowerCase())) {
      skipped += 1;
      continue;
    }
    await createEmployeeRecord(employeeId, {
      firstName: r.firstName,
      lastName: r.lastName,
      email: r.email,
      departmentId: fallbackState.departments.find((d) => d.code === r.departmentCode)?.id ?? fallbackState.departments[0].id,
      positionTitle: r.positionTitle || 'Team Member',
      role: r.role || 'EMPLOYEE',
      employmentStatus: 'ACTIVE',
    });
    imported += 1;
  }
  return { imported, skipped };
}
