import {
  ApprovalWorkflow,
  Department,
  EligibilityCheckResult,
  Employee,
  LeaveApplication,
  LeaveBalance,
  LeavePolicy,
  Organization,
  PublicHoliday,
  WorkingDayBreakdown,
} from './types.js';

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addUtcDays(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatIsoDate(dt);
}

export function diffUtcDays(startIso: string, endIso: string): number {
  const start = parseIsoDate(startIso).getTime();
  const end = parseIsoDate(endIso).getTime();
  return Math.round((end - start) / 86_400_000);
}

export function completedServiceMonths(hireDateIso: string, referenceIso: string): number {
  const hire = parseIsoDate(hireDateIso);
  const ref = parseIsoDate(referenceIso);
  let months = (ref.getUTCFullYear() - hire.getUTCFullYear()) * 12 + (ref.getUTCMonth() - hire.getUTCMonth());
  if (ref.getUTCDate() < hire.getUTCDate()) {
    months -= 1;
  }
  return Math.max(0, months);
}

function buildHolidayMap(holidays: PublicHoliday[], countryCode: string): Map<string, PublicHoliday> {
  const map = new Map<string, PublicHoliday>();
  for (const h of holidays) {
    if (h.countryCode !== countryCode) continue;
    map.set(h.date, h);
  }
  return map;
}

function isWorkingDate(
  iso: string,
  workScheduleDays: number[],
  holidayMap: Map<string, PublicHoliday>,
  countsWeekendsAndHolidays: boolean,
): boolean {
  if (countsWeekendsAndHolidays) return true;
  const dayOfWeek = parseIsoDate(iso).getUTCDay();
  if (!workScheduleDays.includes(dayOfWeek)) return false;
  if (holidayMap.has(iso)) return false;
  return true;
}

/**
 * Calculates calendar days, working days, excluded weekends/holidays,
 * and expected return-to-work date based on employee schedule and configured holidays.
 */
export function calculateWorkingDays(params: {
  startDate: string;
  endDate: string;
  workScheduleDays: number[];
  holidays: PublicHoliday[];
  countryCode: string;
  countsWeekendsAndHolidays?: boolean;
}): WorkingDayBreakdown {
  const { startDate, endDate, workScheduleDays, holidays, countryCode, countsWeekendsAndHolidays = false } = params;
  if (endDate < startDate) {
    return {
      startDate,
      endDate,
      calendarDays: 0,
      workingDays: 0,
      weekendDaysExcluded: 0,
      holidayDaysExcluded: [],
      expectedReturnDate: startDate,
    };
  }

  const holidayMap = buildHolidayMap(holidays, countryCode);
  let cursor = startDate;
  let calendarDays = 0;
  let workingDays = 0;
  let weekendDaysExcluded = 0;
  const holidayDaysExcluded: PublicHoliday[] = [];

  while (cursor <= endDate) {
    calendarDays += 1;
    const dow = parseIsoDate(cursor).getUTCDay();
    const holiday = holidayMap.get(cursor);
    const isScheduleDay = workScheduleDays.includes(dow);

    if (countsWeekendsAndHolidays) {
      workingDays += 1;
    } else if (!isScheduleDay) {
      weekendDaysExcluded += 1;
    } else if (holiday) {
      holidayDaysExcluded.push(holiday);
    } else {
      workingDays += 1;
    }

    cursor = addUtcDays(cursor, 1);
  }

  // Expected return date is the first working day strictly after endDate.
  let expectedReturnDate = addUtcDays(endDate, 1);
  let guard = 0;
  while (guard < 30 && !isWorkingDate(expectedReturnDate, workScheduleDays, holidayMap, false)) {
    expectedReturnDate = addUtcDays(expectedReturnDate, 1);
    guard += 1;
  }

  return {
    startDate,
    endDate,
    calendarDays,
    workingDays,
    weekendDaysExcluded,
    holidayDaysExcluded,
    expectedReturnDate,
  };
}

/**
 * Computes available balance cleanly without mutating records.
 */
export function computeAvailableBalance(balance?: LeaveBalance): {
  entitledDays: number;
  carriedForwardDays: number;
  usedDays: number;
  pendingDays: number;
  availableDays: number;
} {
  if (!balance) {
    return { entitledDays: 0, carriedForwardDays: 0, usedDays: 0, pendingDays: 0, availableDays: 0 };
  }
  const totalPool = balance.entitledDays + balance.carriedForwardDays + balance.adjustedDays;
  const availableDays = Number((totalPool - balance.usedDays - balance.pendingDays).toFixed(2));
  return {
    entitledDays: balance.entitledDays,
    carriedForwardDays: balance.carriedForwardDays,
    usedDays: balance.usedDays,
    pendingDays: balance.pendingDays,
    availableDays,
  };
}

/**
 * Authoritative Leave Eligibility Engine.
 * Clearly distinguishes: (1) Eligibility, (2) Available Balance,
 * (3) Scheduling Availability, and (4) Approval Requirements.
 */
export function evaluateLeaveEligibility(input: {
  organization: Organization;
  department?: Department;
  employee: Employee;
  policy: LeavePolicy;
  balance?: LeaveBalance;
  holidays: PublicHoliday[];
  workflow: ApprovalWorkflow;
  existingApplications: LeaveApplication[];
  allEmployees: Employee[];
  startDate: string;
  endDate: string;
  referenceDate?: string;
}): EligibilityCheckResult {
  const {
    organization,
    department,
    employee,
    policy,
    balance,
    holidays,
    workflow,
    existingApplications,
    allEmployees,
    startDate,
    endDate,
    referenceDate = new Date().toISOString().slice(0, 10),
  } = input;

  const workingDayBreakdown = calculateWorkingDays({
    startDate,
    endDate,
    workScheduleDays: employee.workScheduleDays,
    holidays,
    countryCode: employee.countryCode || organization.countryCode,
    countsWeekendsAndHolidays: policy.countsWeekendsAndHolidays,
  });

  // 1. ELIGIBILITY
  const eligibilityReasons: string[] = [];
  if (endDate < startDate) {
    eligibilityReasons.push('End date must be on or after start date.');
  }
  if (workingDayBreakdown.workingDays <= 0 && endDate >= startDate) {
    eligibilityReasons.push('Selected date range contains zero working days.');
  }
  if (!['ACTIVE', 'PROBATION'].includes(employee.employmentStatus)) {
    eligibilityReasons.push(`Employment status (${employee.employmentStatus}) is not eligible to apply for leave.`);
  }
  if (!policy.allowedEmploymentTypes.includes(employee.employmentType)) {
    eligibilityReasons.push(`${policy.name} is not available for ${employee.employmentType.replace('_', ' ')} staff.`);
  }
  const serviceMonths = completedServiceMonths(employee.hireDate, startDate);
  if (serviceMonths < policy.minServiceMonths) {
    eligibilityReasons.push(
      `Requires at least ${policy.minServiceMonths} month(s) of service; you will have ${serviceMonths} month(s) on ${startDate}.`,
    );
  }
  if (employee.employmentStatus === 'PROBATION' && !policy.allowedDuringProbation) {
    eligibilityReasons.push(`${policy.name} is not permitted during the probation period.`);
  }
  if (
    employee.employmentStatus === 'PROBATION' &&
    policy.allowedDuringProbation &&
    policy.probationMaxDays !== undefined &&
    workingDayBreakdown.workingDays > policy.probationMaxDays
  ) {
    eligibilityReasons.push(
      `During probation, ${policy.name} is capped at ${policy.probationMaxDays} working day(s) per request.`,
    );
  }
  if (policy.eligibleGenders && policy.eligibleGenders.length > 0 && !policy.eligibleGenders.includes(employee.gender)) {
    eligibilityReasons.push(`${policy.name} policy criteria are not applicable to this employee profile.`);
  }
  if (policy.maxConsecutiveDays !== undefined && workingDayBreakdown.workingDays > policy.maxConsecutiveDays) {
    eligibilityReasons.push(
      `Maximum consecutive duration for ${policy.name} is ${policy.maxConsecutiveDays} day(s) (requested ${workingDayBreakdown.workingDays}).`,
    );
  }

  // Overlap check with employee's own active applications
  const selfOverlap = existingApplications.find(
    (app) =>
      app.employeeId === employee.id &&
      ['SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED', 'APPROVED', 'IN_PROGRESS', 'RTW_PENDING'].includes(app.status) &&
      !(app.endDate < startDate || app.startDate > endDate),
  );
  if (selfOverlap) {
    eligibilityReasons.push(
      `Overlaps with your existing ${selfOverlap.categoryCode} application (${selfOverlap.referenceNumber}: ${selfOverlap.startDate} to ${selfOverlap.endDate}).`,
    );
  }

  const eligibilityPassed = eligibilityReasons.length === 0;

  // 2. BALANCE
  const isUnlimitedOrPerEvent = policy.categoryCode === 'UNPAID' || policy.accrualMethod === 'PER_EVENT';
  const bal = computeAvailableBalance(balance);
  const requestedDays = workingDayBreakdown.workingDays;
  const projectedRemainingDays = isUnlimitedOrPerEvent
    ? bal.availableDays
    : Number((bal.availableDays - requestedDays).toFixed(2));
  const balanceSufficient =
    isUnlimitedOrPerEvent || policy.allowNegativeBalance || requestedDays <= bal.availableDays;

  // 3. SCHEDULING AVAILABILITY
  const actualNoticeDays = diffUtcDays(referenceDate, startDate);
  const noticeMet = actualNoticeDays >= policy.minNoticeDays;
  const deptEmployees = allEmployees.filter(
    (e) => e.organizationId === organization.id && e.departmentId === employee.departmentId && ['ACTIVE', 'PROBATION'].includes(e.employmentStatus),
  );
  const overlappingApps = existingApplications.filter(
    (app) =>
      app.organizationId === organization.id &&
      app.employeeId !== employee.id &&
      ['APPROVED', 'IN_PROGRESS', 'IN_REVIEW', 'SUBMITTED'].includes(app.status) &&
      !(app.endDate < startDate || app.startDate > endDate),
  );
  const overlappingTeammates = overlappingApps
    .map((app) => {
      const mate = deptEmployees.find((e) => e.id === app.employeeId);
      if (!mate) return null;
      return {
        employeeId: mate.id,
        fullName: `${mate.firstName} ${mate.lastName}`,
        startDate: app.startDate,
        endDate: app.endDate,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const deptHeadcount = Math.max(1, deptEmployees.length);
  const departmentAbsentPct = Math.round(((overlappingTeammates.length + 1) / deptHeadcount) * 100);
  const maxAllowedAbsencePct = organization.maxConcurrentDepartmentAbsencePct;
  const schedulingWarnings: string[] = [];
  if (!noticeMet) {
    schedulingWarnings.push(
      `Minimum advance notice is ${policy.minNoticeDays} day(s); current lead time is ${actualNoticeDays} day(s). Manager/HR exception may be required.`,
    );
  }
  if (department && overlappingTeammates.length >= department.maxAbsentCount) {
    schedulingWarnings.push(
      `${overlappingTeammates.length} colleague(s) in ${department.name} already have overlapping leave (department threshold: ${department.maxAbsentCount}).`,
    );
  }
  if (departmentAbsentPct > maxAllowedAbsencePct) {
    schedulingWarnings.push(
      `Projected department absence reaches ${departmentAbsentPct}%, above the ${maxAllowedAbsencePct}% organizational guideline.`,
    );
  }
  const schedulingAvailable = schedulingWarnings.length === 0;

  // 4. APPROVAL REQUIREMENTS
  const requiresSupportingDocument =
    policy.requiresSupportingDocument ||
    (policy.documentRequiredAfterDays !== undefined && requestedDays >= policy.documentRequiredAfterDays);
  const requiresHrReview =
    policy.requiresHrReview ||
    (policy.requiresHrReviewAboveDays !== undefined && requestedDays > policy.requiresHrReviewAboveDays) ||
    !noticeMet;

  const applicableSteps = workflow.steps
    .filter((step) => {
      if (step.conditionMinDays !== undefined && requestedDays < step.conditionMinDays) return false;
      if (step.conditionCategories && !step.conditionCategories.includes(policy.categoryCode)) return false;
      return true;
    })
    .map((step) => ({
      order: step.order,
      label: step.label,
      approverRole: step.approverRole,
      escalationHours: step.escalationHours,
    }));

  if (requiresHrReview && !applicableSteps.some((s) => s.approverRole === 'HR_MANAGER' || s.approverRole === 'HR_ADMIN')) {
    applicableSteps.push({
      order: applicableSteps.length + 1,
      label: 'HR Policy Review',
      approverRole: 'HR_MANAGER',
      escalationHours: 24,
    });
  }

  const canSubmit = eligibilityPassed && balanceSufficient;
  const overallStatus = !canSubmit
    ? 'BLOCKED'
    : schedulingAvailable && !requiresSupportingDocument
      ? 'READY_TO_SUBMIT'
      : 'ELIGIBLE_WITH_CONDITIONS';

  const outcomeSummary = !canSubmit
    ? 'Application cannot be submitted until eligibility or balance constraints are resolved.'
    : overallStatus === 'READY_TO_SUBMIT'
      ? `Eligible and ready to submit. ${requestedDays} working day(s) will route through ${applicableSteps.length} approval step(s).`
      : `Eligible to submit with conditions: review scheduling notices${requiresSupportingDocument ? ' and attach required supporting documentation' : ''}.`;

  return {
    categoryCode: policy.categoryCode,
    categoryName: policy.name,
    eligibility: {
      passed: eligibilityPassed,
      reasons: eligibilityReasons,
    },
    balance: {
      sufficient: balanceSufficient,
      entitledDays: bal.entitledDays,
      carriedForwardDays: bal.carriedForwardDays,
      usedDays: bal.usedDays,
      pendingDays: bal.pendingDays,
      availableDays: bal.availableDays,
      requestedDays,
      projectedRemainingDays,
      isUnlimitedOrPerEvent,
    },
    scheduling: {
      available: schedulingAvailable,
      noticeMet,
      requiredNoticeDays: policy.minNoticeDays,
      actualNoticeDays,
      overlappingTeammates,
      departmentAbsentPct,
      maxAllowedAbsencePct,
      warnings: schedulingWarnings,
    },
    approvalRequirement: {
      requiresHrReview,
      requiresSupportingDocument,
      documentDescription: policy.documentDescription,
      requiresHandover: policy.requiresHandover,
      workflowName: workflow.name,
      approvalSteps: applicableSteps,
      outcomeSummary,
    },
    workingDayBreakdown,
    canSubmit,
    overallStatus,
  };
}
