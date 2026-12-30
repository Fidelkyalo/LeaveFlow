/**
 * LeaveFlow - Production Prisma Database Seed Script
 * Run with: npx ts-node prisma/seed.ts (after configuring DATABASE_URL & running `npx prisma db push`)
 */
import { PrismaClient } from '@prisma/client';
import {
  KENYA_PUBLIC_HOLIDAYS_2026,
  SEED_DEPARTMENTS,
  SEED_EMPLOYEES,
  SEED_ORGANIZATIONS,
  SEED_POLICIES,
  SEED_WORKFLOWS,
} from '@leaveflow/shared';

const prisma = new PrismaClient();

async function main() {
  const org = SEED_ORGANIZATIONS[0];
  await prisma.organization.upsert({
    where: { id: org.id },
    update: {},
    create: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      countryCode: org.countryCode,
      timezone: org.timezone,
      defaultLanguage: org.defaultLanguage,
      deploymentMode: org.deploymentMode,
      subscriptionPlan: org.subscriptionPlan,
      brandingConfig: org.branding,
      weekendDays: org.weekendDays,
      maxConcurrentDepartmentAbsencePct: org.maxConcurrentDepartmentAbsencePct,
    },
  });

  for (const dept of SEED_DEPARTMENTS) {
    await prisma.department.upsert({
      where: { id: dept.id },
      update: {},
      create: {
        id: dept.id,
        organizationId: dept.organizationId,
        name: dept.name,
        code: dept.code,
        headEmployeeId: dept.headEmployeeId,
        maxAbsentCount: dept.maxAbsentCount,
      },
    });
  }

  for (const emp of SEED_EMPLOYEES) {
    await prisma.employee.upsert({
      where: { id: emp.id },
      update: {},
      create: {
        id: emp.id,
        organizationId: emp.organizationId,
        employeeNumber: emp.employeeNumber,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        departmentId: emp.departmentId,
        positionTitle: emp.positionTitle,
        role: emp.role,
        managerId: emp.managerId,
        gender: emp.gender,
        employmentType: emp.employmentType,
        employmentStatus: emp.employmentStatus,
        hireDate: new Date(emp.hireDate),
        probationEndDate: emp.probationEndDate ? new Date(emp.probationEndDate) : null,
        workScheduleDays: emp.workScheduleDays,
        preferredLanguage: emp.preferredLanguage,
        countryCode: emp.countryCode,
      },
    });
  }

  for (const h of KENYA_PUBLIC_HOLIDAYS_2026) {
    await prisma.publicHoliday.upsert({
      where: { id: h.id },
      update: {},
      create: {
        id: h.id,
        countryCode: h.countryCode,
        date: new Date(h.date),
        name: h.name,
        isRecurringAnnual: h.isRecurringAnnual,
      },
    });
  }

  for (const p of SEED_POLICIES) {
    await prisma.leavePolicy.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        organizationId: p.organizationId,
        categoryCode: p.categoryCode,
        name: p.name,
        description: p.description,
        isPaid: p.isPaid,
        annualEntitlementDays: p.annualEntitlementDays,
        accrualMethod: p.accrualMethod,
        maxCarryForwardDays: p.maxCarryForwardDays,
        carryForwardExpiryMonth: p.carryForwardExpiryMonth,
        minServiceMonths: p.minServiceMonths,
        allowedDuringProbation: p.allowedDuringProbation,
        probationMaxDays: p.probationMaxDays,
        allowedEmploymentTypes: p.allowedEmploymentTypes,
        eligibleGenders: p.eligibleGenders ?? [],
        requiresSupportingDocument: p.requiresSupportingDocument,
        documentRequiredAfterDays: p.documentRequiredAfterDays,
        documentDescription: p.documentDescription,
        minNoticeDays: p.minNoticeDays,
        maxConsecutiveDays: p.maxConsecutiveDays,
        requiresHandover: p.requiresHandover,
        requiresHrReview: p.requiresHrReview,
        requiresHrReviewAboveDays: p.requiresHrReviewAboveDays,
        countsWeekendsAndHolidays: p.countsWeekendsAndHolidays,
        allowNegativeBalance: p.allowNegativeBalance,
        rtwRequired: p.rtwRequired,
        colorToken: p.colorToken,
      },
    });
  }

  for (const wf of SEED_WORKFLOWS) {
    await prisma.approvalWorkflow.upsert({
      where: { id: wf.id },
      update: {},
      create: {
        id: wf.id,
        organizationId: wf.organizationId,
        name: wf.name,
        mode: wf.mode,
        isDefault: wf.isDefault,
        stepsConfig: wf.steps as unknown as object,
      },
    });
  }

  console.log('LeaveFlow seed completed.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
