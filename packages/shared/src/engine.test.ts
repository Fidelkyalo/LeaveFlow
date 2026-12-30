import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateWorkingDays,
  evaluateLeaveEligibility,
  formatRestTagline,
  hasPermission,
  KENYA_PUBLIC_HOLIDAYS_2026,
  SEED_APPLICATIONS,
  SEED_BALANCES,
  SEED_DEPARTMENTS,
  SEED_EMPLOYEES,
  SEED_ORGANIZATIONS,
  SEED_POLICIES,
  SEED_WORKFLOWS,
  SUPPORTED_LANGUAGES,
} from './index.js';

test('calculates working days excluding weekends and Kenyan public holidays (Mashujaa Day)', () => {
  const result = calculateWorkingDays({
    startDate: '2026-10-12', // Mon
    endDate: '2026-10-19', // Mon
    workScheduleDays: [1, 2, 3, 4, 5],
    holidays: KENYA_PUBLIC_HOLIDAYS_2026,
    countryCode: 'KE',
  });
  assert.equal(result.calendarDays, 8);
  assert.equal(result.weekendDaysExcluded, 2);
  assert.equal(result.workingDays, 6);
  // Oct 20 is Mashujaa Day -> expected return date shifts to Oct 21
  assert.equal(result.expectedReturnDate, '2026-10-21');
});

test('excludes Jamhuri/Christmas/Boxing Day correctly when counting working days', () => {
  const result = calculateWorkingDays({
    startDate: '2026-12-23', // Wed
    endDate: '2026-12-29', // Tue
    workScheduleDays: [1, 2, 3, 4, 5],
    holidays: KENYA_PUBLIC_HOLIDAYS_2026,
    countryCode: 'KE',
  });
  assert.equal(result.holidayDaysExcluded.length, 1); // Dec 25 (Dec 26 is Saturday)
  assert.equal(result.weekendDaysExcluded, 2);
  assert.equal(result.workingDays, 4);
  assert.equal(result.expectedReturnDate, '2026-12-30');
});

test('separates eligibility, balance, scheduling, and approval requirements for eligible employee', () => {
  const org = SEED_ORGANIZATIONS[0];
  const dept = SEED_DEPARTMENTS[0];
  const emp = SEED_EMPLOYEES.find((e) => e.id === 'emp-amara')!;
  const policy = SEED_POLICIES.find((p) => p.categoryCode === 'ANNUAL')!;
  const balance = SEED_BALANCES.find((b) => b.employeeId === emp.id && b.categoryCode === 'ANNUAL')!;
  const workflow = SEED_WORKFLOWS[0];

  const check = evaluateLeaveEligibility({
    organization: org,
    department: dept,
    employee: emp,
    policy,
    balance,
    holidays: KENYA_PUBLIC_HOLIDAYS_2026,
    workflow,
    existingApplications: SEED_APPLICATIONS,
    allEmployees: SEED_EMPLOYEES,
    startDate: '2027-02-01',
    endDate: '2027-02-05',
    referenceDate: '2026-12-30',
  });

  assert.equal(check.eligibility.passed, true);
  assert.equal(check.balance.sufficient, true);
  assert.equal(check.balance.availableDays, 18); // 21 + 3 - 6
  assert.equal(check.balance.requestedDays, 5);
  assert.equal(check.balance.projectedRemainingDays, 13);
  assert.equal(check.canSubmit, true);
  assert.equal(check.approvalRequirement.approvalSteps.length, 2);
});

test('blocks probation employee from annual leave while permitting short sick leave', () => {
  const org = SEED_ORGANIZATIONS[0];
  const dept = SEED_DEPARTMENTS[0];
  const faith = SEED_EMPLOYEES.find((e) => e.id === 'emp-faith')!;
  const annualPolicy = SEED_POLICIES.find((p) => p.categoryCode === 'ANNUAL')!;
  const sickPolicy = SEED_POLICIES.find((p) => p.categoryCode === 'SICK')!;
  const sickBalance = SEED_BALANCES.find((b) => b.employeeId === faith.id && b.categoryCode === 'SICK')!;

  const annualCheck = evaluateLeaveEligibility({
    organization: org,
    department: dept,
    employee: faith,
    policy: annualPolicy,
    holidays: KENYA_PUBLIC_HOLIDAYS_2026,
    workflow: SEED_WORKFLOWS[0],
    existingApplications: SEED_APPLICATIONS,
    allEmployees: SEED_EMPLOYEES,
    startDate: '2027-01-11',
    endDate: '2027-01-15',
    referenceDate: '2026-12-30',
  });
  assert.equal(annualCheck.eligibility.passed, false);
  assert.equal(annualCheck.canSubmit, false);
  assert.equal(annualCheck.overallStatus, 'BLOCKED');

  const sickCheck = evaluateLeaveEligibility({
    organization: org,
    department: dept,
    employee: faith,
    policy: sickPolicy,
    balance: sickBalance,
    holidays: KENYA_PUBLIC_HOLIDAYS_2026,
    workflow: SEED_WORKFLOWS[0],
    existingApplications: SEED_APPLICATIONS,
    allEmployees: SEED_EMPLOYEES,
    startDate: '2027-01-04',
    endDate: '2027-01-05',
    referenceDate: '2027-01-04',
  });
  assert.equal(sickCheck.eligibility.passed, true);
  assert.equal(sickCheck.balance.sufficient, true);
  assert.equal(sickCheck.canSubmit, true);
});

test('supports all 21 global languages and RTL metadata', () => {
  assert.equal(SUPPORTED_LANGUAGES.length, 21);
  assert.equal(SUPPORTED_LANGUAGES.find((l) => l.code === 'ar')?.dir, 'rtl');
  assert.equal(SUPPORTED_LANGUAGES.find((l) => l.code === 'ur')?.dir, 'rtl');
  assert.equal(SUPPORTED_LANGUAGES.find((l) => l.code === 'sw')?.tier, 'READY');
  assert.equal(formatRestTagline('Amara', 'en'), "You've got to rest, Amara.");
  assert.equal(formatRestTagline('Amara', 'sw'), 'Unapaswa kupumzika, Amara.');
});

test('enforces RBAC permission matrix', () => {
  assert.equal(hasPermission('EMPLOYEE', 'leave:apply'), true);
  assert.equal(hasPermission('EMPLOYEE', 'policies:manage'), false);
  assert.equal(hasPermission('HR_MANAGER', 'rtw:verify'), true);
  assert.equal(hasPermission('AUDITOR', 'audit:read'), true);
  assert.equal(hasPermission('AUDITOR', 'leave:approve'), false);
});
