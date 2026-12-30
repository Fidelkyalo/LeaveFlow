import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import {
  ApprovalStepInstance,
  ApprovalWorkflow,
  AuditLogEntry,
  computeAvailableBalance,
  Department,
  DeploymentMode,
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
  Organization,
  PolicyTranslationRecord,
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
  TenantOverview,
  TranslationReviewStatus,
  UserRole,
  WorkflowMode,
  WorkflowStepDefinition,
  WorkforceForecast,
} from '@leaveflow/shared';
import { LetterGeneratorService } from './letter-generator.service';
import { PrivateStorageService } from './storage.service';
import { JobQueueService } from './queue.service';

export interface RequestActor {
  organizationId: string;
  employeeId: string;
  role: UserRole;
  fullName: string;
}

@Injectable()
export class LeaveFlowStoreService {
  private readonly organizations: Organization[] = structuredClone(SEED_ORGANIZATIONS);
  private readonly departments: Department[] = structuredClone(SEED_DEPARTMENTS);
  private readonly employees: Employee[] = structuredClone(SEED_EMPLOYEES);
  private readonly policies: LeavePolicy[] = structuredClone(SEED_POLICIES);
  private readonly balances: LeaveBalance[] = structuredClone(SEED_BALANCES);
  private readonly workflows: ApprovalWorkflow[] = structuredClone(SEED_WORKFLOWS);
  private readonly holidays: PublicHoliday[] = structuredClone(KENYA_PUBLIC_HOLIDAYS_2026);
  private readonly applications: LeaveApplication[] = structuredClone(SEED_APPLICATIONS);
  private readonly notifications: NotificationItem[] = structuredClone(SEED_NOTIFICATIONS);
  private readonly auditLogs: AuditLogEntry[] = structuredClone(SEED_AUDIT_LOGS);
  private readonly policyTranslations: Map<string, PolicyTranslationRecord[]> = new Map();
  // employeeId -> bcrypt hash. Populated by AuthService.setPassword().
  // Demo seeds are set lazily by seedDemoPasswords() so the API starts without bcrypt at import time.
  private readonly passwordHashes: Map<string, string> = new Map();
  private appSequence = 59;

  constructor(
    private readonly letterGenerator: LetterGeneratorService,
    private readonly storage: PrivateStorageService = new PrivateStorageService(),
    private readonly queue: JobQueueService = new JobQueueService(),
  ) {
    this.regenerateAllLetterHtml();
    // Initialize baseline human-review status for translated organizational policies
    this.policyTranslations.set('org-savannah-tech:ANNUAL', [
      { locale: 'en', title: 'Annual Leave', summary: '21 working days statutory rest leave.', status: 'AUTHORITATIVE', reviewedBy: 'Grace Wanjiku', reviewedAt: '2026-01-20T09:00:00.000Z' },
      { locale: 'sw', title: 'Likizo ya Mwaka', summary: 'Siku 21 za kazi za mapumziko ya kisheria.', status: 'REVIEWED', reviewedBy: 'Grace Wanjiku', reviewedAt: '2026-02-04T11:30:00.000Z' },
      { locale: 'fr', title: 'Congé annuel', summary: '21 jours ouvrés de repos légal.', status: 'DRAFT' },
      { locale: 'ar', title: 'إجازة سنوية', summary: '21 يوم عمل إجازة راحة قانونية.', status: 'DRAFT' },
    ]);
  }

  private regenerateAllLetterHtml(orgId?: string) {
    for (const app of this.applications) {
      if (orgId && app.organizationId !== orgId) continue;
      if (app.officialLetter) {
        const org = this.getOrganization(app.organizationId);
        const emp = this.employees.find((e) => e.id === app.employeeId);
        const dept = this.departments.find((d) => d.id === emp?.departmentId);
        if (org && emp) {
          const generated = this.letterGenerator.generateLetter({
            organization: org,
            employee: emp,
            department: dept,
            application: app,
            type: app.officialLetter.type,
            reasonOrNotes: app.officialLetter.reasonOrNotes,
          });
          app.officialLetter.htmlContent = generated.htmlContent;
          app.officialLetter.signatoryName = org.branding.signatoryName;
          app.officialLetter.signatoryTitle = org.branding.signatoryTitle;
        }
      }
    }
  }

  resolveActor(orgIdHeader?: string, employeeIdHeader?: string): RequestActor {
    const orgId =
      orgIdHeader && this.organizations.some((o) => o.id === orgIdHeader)
        ? orgIdHeader
        : this.organizations[0].id;
    const emp =
      this.employees.find((e) => e.organizationId === orgId && e.id === employeeIdHeader) ??
      this.employees.find((e) => e.organizationId === orgId && e.id === 'emp-amara') ??
      this.employees[0];
    return {
      organizationId: orgId,
      employeeId: emp.id,
      role: emp.role,
      fullName: `${emp.firstName} ${emp.lastName}`,
    };
  }

  getOrganization(orgId: string): Organization | undefined {
    return this.organizations.find((o) => o.id === orgId);
  }

  updateOrganizationBranding(actor: RequestActor, patch: Partial<Organization['branding']>): Organization {
    if (!hasPermission(actor.role, 'org:manage') && !hasPermission(actor.role, 'documents:configure')) {
      throw new ForbiddenException('Only Organization Owners or HR Administrators can update branding.');
    }
    const org = this.getOrganization(actor.organizationId);
    if (!org) throw new NotFoundException('Organization not found.');
    const allowed: Array<keyof Organization['branding']> = [
      'primaryColor',
      'secondaryColor',
      'letterheadTitle',
      'address',
      'contactEmail',
      'referencePrefix',
      'signatoryName',
      'signatoryTitle',
    ];
    for (const key of allowed) {
      if (patch[key] !== undefined && String(patch[key]).trim()) {
        Object.assign(org.branding, { [key]: String(patch[key]).trim() });
      }
    }
    this.regenerateAllLetterHtml(actor.organizationId);
    this.recordAudit(actor, 'BRANDING_UPDATED', 'Organization', org.id, `Updated letterhead & branding (${org.branding.referencePrefix}).`);
    return org;
  }

  getBootstrap(actor: RequestActor) {
    const organization = this.getOrganization(actor.organizationId)!;
    const activeEmployee = this.employees.find((e) => e.id === actor.employeeId)!;
    return {
      organization,
      activeEmployee,
      employees: this.employees.filter((e) => e.organizationId === actor.organizationId),
      departments: this.departments.filter((d) => d.organizationId === actor.organizationId),
      policies: this.policies.filter((p) => p.organizationId === actor.organizationId),
      workflows: this.workflows.filter((w) => w.organizationId === actor.organizationId),
      holidays: this.holidays
        .filter((h) => h.countryCode === organization.countryCode || h.organizationId === actor.organizationId)
        .sort((a, b) => a.date.localeCompare(b.date)),
      balances: this.getBalancesForEmployee(actor.organizationId, actor.employeeId),
      deploymentMode: process.env.DEPLOYMENT_MODE ?? 'saas',
      persistenceMode: process.env.DATABASE_URL ? 'postgresql-prisma' : 'demo-in-memory',
      aiMode: process.env.OPENAI_API_KEY ? 'openai-api' : 'deterministic-grounded',
    };
  }

  getDepartments(orgId: string): Department[] {
    return this.departments.filter((d) => d.organizationId === orgId);
  }

  getEmployees(orgId: string): Employee[] {
    return this.employees.filter((e) => e.organizationId === orgId);
  }

  createEmployee(actor: RequestActor, payload: Partial<Employee>): Employee {
    if (!hasPermission(actor.role, 'employees:manage')) {
      throw new ForbiddenException('Insufficient permissions to add employees.');
    }
    if (!payload.firstName || !payload.lastName || !payload.email || !payload.departmentId) {
      throw new BadRequestException('firstName, lastName, email, and departmentId are required.');
    }
    const num = String(this.employees.length + 201).padStart(4, '0');
    const org = this.getOrganization(actor.organizationId)!;
    const created: Employee = {
      id: `emp-${Date.now()}`,
      organizationId: actor.organizationId,
      employeeNumber: payload.employeeNumber || `${org.branding.referencePrefix.split('-')[0]}-${num}`,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      email: payload.email.trim().toLowerCase(),
      departmentId: payload.departmentId,
      positionTitle: payload.positionTitle?.trim() || 'Team Member',
      role: payload.role || 'EMPLOYEE',
      managerId: payload.managerId,
      gender: payload.gender || 'PREFER_NOT_TO_SAY',
      employmentType: payload.employmentType || 'PERMANENT',
      employmentStatus: payload.employmentStatus || 'PROBATION',
      hireDate: payload.hireDate || new Date().toISOString().slice(0, 10),
      probationEndDate: payload.probationEndDate,
      workScheduleDays: payload.workScheduleDays || [1, 2, 3, 4, 5],
      preferredLanguage: payload.preferredLanguage || 'en',
      countryCode: payload.countryCode || org.countryCode,
      avatarInitials: `${payload.firstName[0]}${payload.lastName[0]}`.toUpperCase(),
    };
    this.employees.push(created);

    // Seed baseline Annual & Sick balances for the new employee
    this.balances.push(
      {
        id: `bal-${created.id}-annual`,
        organizationId: actor.organizationId,
        employeeId: created.id,
        categoryCode: 'ANNUAL',
        year: 2026,
        entitledDays: 21,
        carriedForwardDays: 0,
        accruedDays: 21,
        usedDays: 0,
        pendingDays: 0,
        adjustedDays: 0,
      },
      {
        id: `bal-${created.id}-sick`,
        organizationId: actor.organizationId,
        employeeId: created.id,
        categoryCode: 'SICK',
        year: 2026,
        entitledDays: 14,
        carriedForwardDays: 0,
        accruedDays: 14,
        usedDays: 0,
        pendingDays: 0,
        adjustedDays: 0,
      },
    );

    this.recordAudit(actor, 'EMPLOYEE_CREATED', 'Employee', created.id, `Added ${created.firstName} ${created.lastName} (${created.employeeNumber}).`);
    return created;
  }

  updateEmployee(actor: RequestActor, employeeId: string, patch: Partial<Employee>): Employee {
    if (!hasPermission(actor.role, 'employees:manage')) {
      throw new ForbiddenException('Insufficient permissions to update employee records.');
    }
    const emp = this.employees.find((e) => e.organizationId === actor.organizationId && e.id === employeeId);
    if (!emp) throw new NotFoundException('Employee not found.');
    const allowed: Array<keyof Employee> = ['positionTitle', 'departmentId', 'role', 'employmentStatus', 'employmentType', 'managerId'];
    for (const k of allowed) {
      if (patch[k] !== undefined) {
        Object.assign(emp, { [k]: patch[k] });
      }
    }
    this.recordAudit(actor, 'EMPLOYEE_UPDATED', 'Employee', emp.id, `Updated ${emp.firstName} ${emp.lastName} (${emp.employmentStatus}, ${emp.role}).`);
    return emp;
  }

  getHolidays(orgId: string): PublicHoliday[] {
    const org = this.getOrganization(orgId)!;
    return this.holidays
      .filter((h) => h.countryCode === org.countryCode || h.organizationId === orgId)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  addHoliday(actor: RequestActor, payload: { name: string; date: string; isRecurringAnnual?: boolean }): PublicHoliday {
    if (!hasPermission(actor.role, 'policies:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can manage public holidays.');
    }
    if (!payload.name?.trim() || !payload.date?.trim()) {
      throw new BadRequestException('Holiday name and date are required.');
    }
    const org = this.getOrganization(actor.organizationId)!;
    const holiday: PublicHoliday = {
      id: `hol-custom-${Date.now()}`,
      organizationId: actor.organizationId,
      countryCode: org.countryCode,
      date: payload.date,
      name: payload.name.trim(),
      isRecurringAnnual: payload.isRecurringAnnual ?? false,
    };
    this.holidays.push(holiday);
    this.recordAudit(actor, 'HOLIDAY_ADDED', 'PublicHoliday', holiday.id, `Added holiday "${holiday.name}" on ${holiday.date}.`);
    return holiday;
  }

  deleteHoliday(actor: RequestActor, holidayId: string): { deleted: boolean } {
    if (!hasPermission(actor.role, 'policies:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can remove holidays.');
    }
    const idx = this.holidays.findIndex((h) => h.id === holidayId);
    if (idx === -1) throw new NotFoundException('Holiday not found.');
    const removed = this.holidays.splice(idx, 1)[0];
    this.recordAudit(actor, 'HOLIDAY_REMOVED', 'PublicHoliday', holidayId, `Removed holiday "${removed.name}" (${removed.date}).`);
    return { deleted: true };
  }

  getPolicies(orgId: string): LeavePolicy[] {
    return this.policies.filter((p) => p.organizationId === orgId);
  }

  updatePolicy(actor: RequestActor, categoryCode: LeaveCategoryCode, patch: Partial<LeavePolicy>): LeavePolicy {
    if (!hasPermission(actor.role, 'policies:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can modify leave policies.');
    }
    const policy = this.policies.find((p) => p.organizationId === actor.organizationId && p.categoryCode === categoryCode);
    if (!policy) {
      throw new NotFoundException(`Leave policy not found for ${categoryCode}.`);
    }
    const allowedFields: Array<keyof LeavePolicy> = [
      'annualEntitlementDays',
      'accrualMethod',
      'maxCarryForwardDays',
      'minServiceMonths',
      'allowedDuringProbation',
      'minNoticeDays',
      'maxConsecutiveDays',
      'requiresSupportingDocument',
      'requiresHandover',
      'requiresHrReview',
      'rtwRequired',
      'description',
    ];
    for (const key of allowedFields) {
      if (patch[key] !== undefined) {
        Object.assign(policy, { [key]: patch[key] });
      }
    }
    this.recordAudit(actor, 'POLICY_UPDATED', 'LeavePolicy', policy.id, `Updated ${policy.name} policy rules.`);
    return policy;
  }

  getWorkflows(orgId: string): ApprovalWorkflow[] {
    return this.workflows.filter((w) => w.organizationId === orgId);
  }

  createWorkflow(
    actor: RequestActor,
    payload: { name: string; mode: WorkflowMode; departmentId?: string; categoryCode?: LeaveCategoryCode; isDefault?: boolean; steps: WorkflowStepDefinition[] },
  ): ApprovalWorkflow {
    if (!hasPermission(actor.role, 'workflows:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can create approval workflows.');
    }
    if (!payload.name?.trim() || !Array.isArray(payload.steps) || payload.steps.length === 0) {
      throw new BadRequestException('Workflow name and at least one approval step are required.');
    }
    if (payload.isDefault) {
      for (const wf of this.workflows) {
        if (wf.organizationId === actor.organizationId) wf.isDefault = false;
      }
    }
    const created: ApprovalWorkflow = {
      id: `wf-${Date.now()}`,
      organizationId: actor.organizationId,
      name: payload.name.trim(),
      mode: payload.mode || 'SEQUENTIAL',
      departmentId: payload.departmentId,
      categoryCode: payload.categoryCode,
      isDefault: Boolean(payload.isDefault),
      steps: payload.steps.map((s, idx) => ({
        ...s,
        order: idx + 1,
        escalationHours: Number(s.escalationHours) || 24,
      })),
      updatedAt: new Date().toISOString(),
    };
    this.workflows.push(created);
    this.recordAudit(actor, 'WORKFLOW_CREATED', 'ApprovalWorkflow', created.id, `Created workflow "${created.name}" (${created.steps.length} step(s)).`);
    return created;
  }

  deleteWorkflow(actor: RequestActor, workflowId: string): { deleted: boolean } {
    if (!hasPermission(actor.role, 'workflows:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can delete approval workflows.');
    }
    const idx = this.workflows.findIndex((w) => w.organizationId === actor.organizationId && w.id === workflowId);
    if (idx === -1) throw new NotFoundException('Workflow not found.');
    if (this.workflows[idx].isDefault) {
      throw new BadRequestException('Cannot delete the default organization workflow.');
    }
    const removed = this.workflows.splice(idx, 1)[0];
    this.recordAudit(actor, 'WORKFLOW_DELETED', 'ApprovalWorkflow', workflowId, `Deleted workflow "${removed.name}".`);
    return { deleted: true };
  }

  bulkImportEmployees(
    actor: RequestActor,
    rows: Array<{ firstName: string; lastName: string; email: string; departmentCode?: string; positionTitle?: string; role?: UserRole }>,
  ): { imported: Employee[]; skipped: number } {
    if (!hasPermission(actor.role, 'employees:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can bulk import employees.');
    }
    const imported: Employee[] = [];
    let skipped = 0;
    for (const row of rows) {
      if (!row.firstName?.trim() || !row.lastName?.trim() || !row.email?.trim()) {
        skipped += 1;
        continue;
      }
      const existing = this.employees.find(
        (e) => e.organizationId === actor.organizationId && e.email.toLowerCase() === row.email.trim().toLowerCase(),
      );
      if (existing) {
        skipped += 1;
        continue;
      }
      const dept =
        this.departments.find((d) => d.organizationId === actor.organizationId && d.code.toUpperCase() === (row.departmentCode || '').toUpperCase()) ??
        this.departments.find((d) => d.organizationId === actor.organizationId)!;
      const emp = this.createEmployee(actor, {
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email,
        departmentId: dept.id,
        positionTitle: row.positionTitle || 'Team Member',
        role: row.role || 'EMPLOYEE',
        employmentStatus: 'ACTIVE',
      });
      imported.push(emp);
    }
    this.recordAudit(actor, 'EMPLOYEES_BULK_IMPORTED', 'Employee', actor.organizationId, `Imported ${imported.length} employee(s), skipped ${skipped}.`);
    return { imported, skipped };
  }

  async uploadApplicationDocument(
    actor: RequestActor,
    appId: string,
    payload: { fileName: string; mimeType: string; contentBase64: string; documentKind?: 'MEDICAL_CERT' | 'SUPPORTING_DOC' | 'HANDOVER_NOTE' | 'RTW_ATTACHMENT' },
  ) {
    const app = this.getApplicationById(actor, appId);
    if (!payload.fileName?.trim() || !payload.contentBase64) {
      throw new BadRequestException('fileName and contentBase64 are required.');
    }
    const stored = await this.storage.saveDocument({
      organizationId: actor.organizationId,
      applicationId: app.id,
      fileName: payload.fileName,
      mimeType: payload.mimeType || 'application/octet-stream',
      contentBase64: payload.contentBase64,
    });
    const now = new Date().toISOString();
    const doc = {
      id: `doc-${Date.now()}`,
      fileName: payload.fileName,
      mimeType: payload.mimeType || 'application/octet-stream',
      sizeBytes: stored.sizeBytes,
      uploadedAt: now,
      uploadedBy: actor.fullName,
      storageKey: stored.storageKey,
      documentKind: payload.documentKind || ('SUPPORTING_DOC' as const),
    };
    app.documents.push(doc);
    app.timeline.push({
      id: `ev-${Date.now()}`,
      timestamp: now,
      actorId: actor.employeeId,
      actorName: actor.fullName,
      actorRole: actor.role,
      eventType: 'DOCUMENT_UPLOADED',
      summary: `Uploaded private document: ${payload.fileName} (${stored.provider}).`,
    });
    this.recordAudit(actor, 'DOCUMENT_UPLOADED', 'SupportingDocument', doc.id, `Uploaded ${payload.fileName} to ${app.referenceNumber}.`);
    return {
      document: doc,
      signedDownload: this.storage.createSignedDownloadUrl(doc.storageKey, 300),
    };
  }

  getSignedDocumentUrl(actor: RequestActor, appId: string, docId: string) {
    const app = this.getApplicationById(actor, appId);
    const doc = app.documents.find((d) => d.id === docId);
    if (!doc) throw new NotFoundException('Document not found.');
    return this.storage.createSignedDownloadUrl(doc.storageKey, 300);
  }

  readSignedDocument(storageKey: string, exp: string, sig: string): Buffer {
    return this.storage.verifyAndReadLocal(storageKey, exp, sig);
  }

  listRecentJobs(actor: RequestActor) {
    if (!hasPermission(actor.role, 'audit:read') && !hasPermission(actor.role, 'org:manage')) {
      throw new ForbiddenException('Queue inspection requires HR, Owner, or Auditor access.');
    }
    return {
      mode: this.queue.mode,
      jobs: this.queue.listRecentJobs(25),
    };
  }

  getBalancesForEmployee(orgId: string, employeeId: string) {
    const policies = this.getPolicies(orgId);
    const empBalances = this.balances.filter((b) => b.organizationId === orgId && b.employeeId === employeeId);
    return policies.map((p) => {
      const bal = empBalances.find((b) => b.categoryCode === p.categoryCode);
      return {
        categoryCode: p.categoryCode,
        categoryName: p.name,
        colorToken: p.colorToken,
        isPaid: p.isPaid,
        accrualMethod: p.accrualMethod,
        adjustedDays: bal?.adjustedDays ?? 0,
        ...computeAvailableBalance(bal),
      };
    });
  }

  adjustBalance(
    actor: RequestActor,
    payload: { employeeId: string; categoryCode: LeaveCategoryCode; adjustmentDays: number; reason: string },
  ) {
    if (!hasPermission(actor.role, 'policies:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can adjust leave balances.');
    }
    if (!Number.isFinite(payload.adjustmentDays) || payload.adjustmentDays === 0) {
      throw new BadRequestException('A non-zero numeric adjustmentDays value is required.');
    }
    if (!payload.reason?.trim()) {
      throw new BadRequestException('An audit reason is required for every leave balance adjustment.');
    }
    let bal = this.balances.find(
      (b) => b.organizationId === actor.organizationId && b.employeeId === payload.employeeId && b.categoryCode === payload.categoryCode,
    );
    if (!bal) {
      const policy = this.policies.find((p) => p.categoryCode === payload.categoryCode);
      bal = {
        id: `bal-${payload.employeeId}-${payload.categoryCode.toLowerCase()}`,
        organizationId: actor.organizationId,
        employeeId: payload.employeeId,
        categoryCode: payload.categoryCode,
        year: 2026,
        entitledDays: policy?.annualEntitlementDays ?? 0,
        carriedForwardDays: 0,
        accruedDays: policy?.annualEntitlementDays ?? 0,
        usedDays: 0,
        pendingDays: 0,
        adjustedDays: 0,
      };
      this.balances.push(bal);
    }
    bal.adjustedDays = Number((bal.adjustedDays + payload.adjustmentDays).toFixed(2));
    const emp = this.employees.find((e) => e.id === payload.employeeId);
    this.recordAudit(
      actor,
      'BALANCE_ADJUSTED',
      'LeaveBalance',
      bal.id,
      `Adjusted ${emp?.firstName ?? payload.employeeId} ${payload.categoryCode} by ${payload.adjustmentDays > 0 ? '+' : ''}${payload.adjustmentDays} day(s): ${payload.reason.trim()}`,
    );
    this.notify(
      actor.organizationId,
      payload.employeeId,
      'POLICY_ANNOUNCEMENT',
      `Leave Balance Updated (${LEAVE_CATEGORY_LABELS[payload.categoryCode]})`,
      `${payload.adjustmentDays > 0 ? '+' : ''}${payload.adjustmentDays} day(s) applied by ${actor.fullName}. Reason: ${payload.reason.trim()}`,
    );
    return this.getBalancesForEmployee(actor.organizationId, payload.employeeId);
  }

  private selectWorkflow(orgId: string, policy: LeavePolicy, workingDays: number): ApprovalWorkflow {
    const orgWorkflows = this.getWorkflows(orgId);
    if (policy.requiresHrReview || workingDays > 10) {
      const extended = orgWorkflows.find((w) => w.id === 'wf-executive-cond');
      if (extended) return extended;
    }
    return orgWorkflows.find((w) => w.isDefault) ?? orgWorkflows[0];
  }

  checkEligibility(
    actor: RequestActor,
    params: { employeeId?: string; categoryCode: LeaveCategoryCode; startDate: string; endDate: string },
  ): EligibilityCheckResult {
    const org = this.getOrganization(actor.organizationId)!;
    const targetEmployeeId = params.employeeId || actor.employeeId;
    const employee = this.employees.find((e) => e.organizationId === actor.organizationId && e.id === targetEmployeeId);
    if (!employee) throw new NotFoundException('Employee not found.');
    const department = this.departments.find((d) => d.id === employee.departmentId);
    const policy = this.policies.find((p) => p.organizationId === actor.organizationId && p.categoryCode === params.categoryCode);
    if (!policy) throw new NotFoundException(`Leave policy ${params.categoryCode} not found.`);
    const balance = this.balances.find(
      (b) => b.organizationId === actor.organizationId && b.employeeId === employee.id && b.categoryCode === params.categoryCode,
    );
    const roughDays = Math.max(1, Math.round((new Date(params.endDate).getTime() - new Date(params.startDate).getTime()) / 86_400_000) + 1);
    const workflow = this.selectWorkflow(actor.organizationId, policy, roughDays);

    return evaluateLeaveEligibility({
      organization: org,
      department,
      employee,
      policy,
      balance,
      holidays: this.holidays,
      workflow,
      existingApplications: this.applications,
      allEmployees: this.employees,
      startDate: params.startDate,
      endDate: params.endDate,
    });
  }

  listApplications(actor: RequestActor): LeaveApplication[] {
    const orgApps = this.applications.filter((a) => a.organizationId === actor.organizationId);
    if (hasPermission(actor.role, 'leave:read_all')) {
      return orgApps.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }
    if (hasPermission(actor.role, 'leave:read_team')) {
      const teamIds = new Set(
        this.employees
          .filter((e) => e.organizationId === actor.organizationId && (e.id === actor.employeeId || e.managerId === actor.employeeId))
          .map((e) => e.id),
      );
      return orgApps.filter((a) => teamIds.has(a.employeeId)).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
    }
    return orgApps.filter((a) => a.employeeId === actor.employeeId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  getApplicationById(actor: RequestActor, id: string): LeaveApplication {
    const app = this.applications.find((a) => a.organizationId === actor.organizationId && a.id === id);
    if (!app) throw new NotFoundException('Leave application not found.');
    const canSeeAll = hasPermission(actor.role, 'leave:read_all');
    const isOwn = app.employeeId === actor.employeeId;
    const emp = this.employees.find((e) => e.id === app.employeeId);
    const isTeamManager = hasPermission(actor.role, 'leave:read_team') && emp?.managerId === actor.employeeId;
    if (!canSeeAll && !isOwn && !isTeamManager) {
      throw new ForbiddenException('You do not have access to this leave case file.');
    }
    return app;
  }

  submitApplication(
    actor: RequestActor,
    payload: {
      categoryCode: LeaveCategoryCode;
      startDate: string;
      endDate: string;
      reason: string;
      handoverEmployeeId?: string;
      handoverNotes?: string;
      contactDuringLeave?: string;
      documentFileName?: string;
      documentMimeType?: string;
      documentSizeBytes?: number;
    },
  ): LeaveApplication {
    const check = this.checkEligibility(actor, {
      categoryCode: payload.categoryCode,
      startDate: payload.startDate,
      endDate: payload.endDate,
    });
    if (!check.canSubmit) {
      throw new BadRequestException({
        message: 'Leave application blocked by authoritative policy rules.',
        reasons: check.eligibility.reasons,
        balanceSufficient: check.balance.sufficient,
      });
    }
    if (!payload.reason?.trim()) {
      throw new BadRequestException('A brief reason for the leave application is required.');
    }
    const org = this.getOrganization(actor.organizationId)!;
    const employee = this.employees.find((e) => e.id === actor.employeeId)!;
    const workflow = this.selectWorkflow(
      actor.organizationId,
      this.policies.find((p) => p.categoryCode === payload.categoryCode)!,
      check.workingDayBreakdown.workingDays,
    );

    const ref = `${org.branding.referencePrefix}-2026-${String(this.appSequence++).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const approvalSteps: ApprovalStepInstance[] = check.approvalRequirement.approvalSteps.map((s, idx) => {
      const assignedEmp = this.findApproverForRole(actor.organizationId, employee, s.approverRole);
      return {
        id: `step-${Date.now()}-${idx}`,
        order: s.order,
        label: s.label,
        approverRole: s.approverRole,
        assignedApproverId: assignedEmp.id,
        assignedApproverName: `${assignedEmp.firstName} ${assignedEmp.lastName}`,
        status: idx === 0 ? 'PENDING' : 'WAITING',
        escalationDueAt: new Date(Date.now() + s.escalationHours * 3_600_000).toISOString(),
      };
    });

    const appId = `app-${Date.now()}`;
    const documents = payload.documentFileName
      ? [
          {
            id: `doc-${Date.now()}`,
            fileName: payload.documentFileName,
            mimeType: payload.documentMimeType || 'application/pdf',
            sizeBytes: payload.documentSizeBytes || 124_000,
            uploadedAt: now,
            uploadedBy: actor.fullName,
            storageKey: `${actor.organizationId}/${appId}/${payload.documentFileName}`,
            documentKind: 'SUPPORTING_DOC' as const,
          },
        ]
      : [];

    const app: LeaveApplication = {
      id: appId,
      referenceNumber: ref,
      organizationId: actor.organizationId,
      employeeId: actor.employeeId,
      categoryCode: payload.categoryCode,
      startDate: payload.startDate,
      endDate: payload.endDate,
      workingDays: check.workingDayBreakdown.workingDays,
      calendarDays: check.workingDayBreakdown.calendarDays,
      expectedReturnDate: check.workingDayBreakdown.expectedReturnDate,
      reason: payload.reason.trim(),
      handoverEmployeeId: payload.handoverEmployeeId,
      handoverNotes: payload.handoverNotes,
      contactDuringLeave: payload.contactDuringLeave,
      status: 'IN_REVIEW',
      workflowId: workflow.id,
      workflowName: workflow.name,
      approvalSteps,
      documents,
      timeline: [
        {
          id: `ev-${Date.now()}`,
          timestamp: now,
          actorId: actor.employeeId,
          actorName: actor.fullName,
          actorRole: actor.role,
          eventType: 'APPLICATION_SUBMITTED',
          summary: `Submitted ${LEAVE_CATEGORY_LABELS[payload.categoryCode]} application (${check.workingDayBreakdown.workingDays} working days).`,
        },
      ],
      submittedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const bal = this.balances.find(
      (b) => b.organizationId === actor.organizationId && b.employeeId === actor.employeeId && b.categoryCode === payload.categoryCode,
    );
    if (bal && !check.balance.isUnlimitedOrPerEvent) {
      bal.pendingDays = Number((bal.pendingDays + app.workingDays).toFixed(2));
    }

    this.applications.push(app);
    this.notify(actor.organizationId, approvalSteps[0].assignedApproverId, 'APPROVAL_PENDING', 'Leave Approval Required', `${actor.fullName} requested ${app.workingDays} working day(s) of ${LEAVE_CATEGORY_LABELS[app.categoryCode]}.`, app.id);
    this.notify(actor.organizationId, actor.employeeId, 'APPLICATION_SUBMITTED', `Application Submitted (${ref})`, `Your request is now with ${approvalSteps[0].assignedApproverName} for review.`, app.id);
    this.recordAudit(actor, 'APPLICATION_SUBMITTED', 'LeaveApplication', app.id, `Submitted ${ref} (${app.workingDays} working days).`);
    return app;
  }

  replyToInfoRequest(
    actor: RequestActor,
    appId: string,
    payload: { message: string; documentFileName?: string },
  ): LeaveApplication {
    const app = this.applications.find((a) => a.organizationId === actor.organizationId && a.id === appId);
    if (!app) throw new NotFoundException('Application not found.');
    if (app.employeeId !== actor.employeeId && !hasPermission(actor.role, 'leave:approve')) {
      throw new ForbiddenException('Only the applicant can respond to this information request.');
    }
    if (!payload.message?.trim()) {
      throw new BadRequestException('Please include your response message.');
    }
    const now = new Date().toISOString();
    const step = app.approvalSteps.find((s) => s.status === 'INFO_REQUESTED') ?? app.approvalSteps.find((s) => s.status === 'PENDING');
    if (step) {
      step.status = 'PENDING';
    }
    app.status = 'IN_REVIEW';
    if (payload.documentFileName) {
      app.documents.push({
        id: `doc-${Date.now()}`,
        fileName: payload.documentFileName,
        mimeType: 'application/pdf',
        sizeBytes: 98_000,
        uploadedAt: now,
        uploadedBy: actor.fullName,
        storageKey: `${actor.organizationId}/${app.id}/${payload.documentFileName}`,
        documentKind: 'SUPPORTING_DOC',
      });
    }
    app.timeline.push({
      id: `ev-${Date.now()}`,
      timestamp: now,
      actorId: actor.employeeId,
      actorName: actor.fullName,
      actorRole: actor.role,
      eventType: 'INFO_PROVIDED',
      summary: `Employee responded: ${payload.message.trim()}${payload.documentFileName ? ` (attached ${payload.documentFileName})` : ''}`,
    });
    if (step) {
      this.notify(actor.organizationId, step.assignedApproverId, 'APPROVAL_PENDING', `Info Provided (${app.referenceNumber})`, `${actor.fullName} replied: ${payload.message.trim()}`, app.id);
    }
    this.recordAudit(actor, 'INFO_PROVIDED', 'LeaveApplication', app.id, `Replied to info request for ${app.referenceNumber}.`);
    app.updatedAt = now;
    return app;
  }

  decideApplication(
    actor: RequestActor,
    appId: string,
    payload: { action: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'DELEGATE'; comment?: string; delegateToEmployeeId?: string },
  ): LeaveApplication {
    if (!hasPermission(actor.role, 'leave:approve')) {
      throw new ForbiddenException('You do not have permission to act on leave approvals.');
    }
    const app = this.applications.find((a) => a.organizationId === actor.organizationId && a.id === appId);
    if (!app) throw new NotFoundException('Leave application not found.');
    const activeStep = app.approvalSteps.find((s) => s.status === 'PENDING' || s.status === 'INFO_REQUESTED');
    if (!activeStep) {
      throw new BadRequestException('No pending approval step remains for this application.');
    }

    const now = new Date().toISOString();
    const org = this.getOrganization(actor.organizationId)!;
    const employee = this.employees.find((e) => e.id === app.employeeId)!;
    const dept = this.departments.find((d) => d.id === employee.departmentId);
    const bal = this.balances.find(
      (b) => b.organizationId === actor.organizationId && b.employeeId === app.employeeId && b.categoryCode === app.categoryCode,
    );

    if (payload.action === 'DELEGATE') {
      const delegateEmp = this.employees.find((e) => e.id === payload.delegateToEmployeeId);
      if (!delegateEmp) throw new BadRequestException('Valid delegate employee is required.');
      activeStep.delegatedToId = delegateEmp.id;
      activeStep.delegatedToName = `${delegateEmp.firstName} ${delegateEmp.lastName}`;
      activeStep.assignedApproverId = delegateEmp.id;
      activeStep.assignedApproverName = `${delegateEmp.firstName} ${delegateEmp.lastName}`;
      activeStep.status = 'PENDING';
      app.timeline.push({
        id: `ev-${Date.now()}`,
        timestamp: now,
        actorId: actor.employeeId,
        actorName: actor.fullName,
        actorRole: actor.role,
        eventType: 'DELEGATED',
        summary: `Approval step "${activeStep.label}" delegated to ${activeStep.assignedApproverName}.`,
      });
      this.notify(actor.organizationId, delegateEmp.id, 'APPROVAL_PENDING', `Delegated Approval (${app.referenceNumber})`, `${actor.fullName} delegated this review to you.`, app.id);
      this.recordAudit(actor, 'APPROVAL_DELEGATED', 'LeaveApplication', app.id, `Delegated ${app.referenceNumber} to ${activeStep.assignedApproverName}.`);
      app.updatedAt = now;
      return app;
    }

    if (payload.action === 'REQUEST_INFO') {
      activeStep.status = 'INFO_REQUESTED';
      activeStep.comment = payload.comment || 'Please provide additional clarification or supporting documents.';
      app.status = 'INFO_REQUESTED';
      app.timeline.push({
        id: `ev-${Date.now()}`,
        timestamp: now,
        actorId: actor.employeeId,
        actorName: actor.fullName,
        actorRole: actor.role,
        eventType: 'INFO_REQUESTED',
        summary: `Additional information requested by ${actor.fullName}: ${activeStep.comment}`,
      });
      this.notify(actor.organizationId, app.employeeId, 'INFO_REQUESTED', `More Info Needed (${app.referenceNumber})`, activeStep.comment, app.id);
      app.updatedAt = now;
      return app;
    }

    if (payload.action === 'REJECT') {
      if (!payload.comment?.trim()) {
        throw new BadRequestException('A rejection reason must be recorded for official correspondence.');
      }
      activeStep.status = 'REJECTED';
      activeStep.comment = payload.comment.trim();
      activeStep.decidedAt = now;
      app.status = 'REJECTED';
      app.finalDecisionAt = now;
      app.rejectionReason = payload.comment.trim();

      if (bal) {
        bal.pendingDays = Math.max(0, Number((bal.pendingDays - app.workingDays).toFixed(2)));
      }

      app.officialLetter = this.letterGenerator.generateLetter({
        organization: org,
        employee,
        department: dept,
        application: app,
        type: 'REJECTION',
        reasonOrNotes: payload.comment.trim(),
      });

      app.timeline.push(
        { id: `ev-${Date.now()}-1`, timestamp: now, actorId: actor.employeeId, actorName: actor.fullName, actorRole: actor.role, eventType: 'STEP_REJECTED', summary: `Rejected by ${actor.fullName}: ${payload.comment.trim()}` },
        { id: `ev-${Date.now()}-2`, timestamp: now, actorId: actor.employeeId, actorName: actor.fullName, actorRole: actor.role, eventType: 'OFFICIAL_LETTER_GENERATED', summary: `Official Rejection Notice ${app.referenceNumber} issued.` },
      );
      this.notify(actor.organizationId, app.employeeId, 'APPLICATION_REJECTED', `Leave Not Approved (${app.referenceNumber})`, payload.comment.trim(), app.id);
      this.recordAudit(actor, 'APPLICATION_REJECTED', 'LeaveApplication', app.id, `Rejected ${app.referenceNumber}.`);
      app.updatedAt = now;
      return app;
    }

    // APPROVE
    activeStep.status = 'APPROVED';
    activeStep.comment = payload.comment?.trim() || 'Approved.';
    activeStep.decidedAt = now;
    app.timeline.push({
      id: `ev-${Date.now()}`,
      timestamp: now,
      actorId: actor.employeeId,
      actorName: actor.fullName,
      actorRole: actor.role,
      eventType: 'STEP_APPROVED',
      summary: `Step "${activeStep.label}" approved by ${actor.fullName}.`,
    });

    const nextStep = app.approvalSteps.find((s) => s.status === 'WAITING');
    if (nextStep) {
      nextStep.status = 'PENDING';
      app.status = 'IN_REVIEW';
      this.notify(actor.organizationId, nextStep.assignedApproverId, 'APPROVAL_PENDING', `Next Approval Step (${app.referenceNumber})`, `${employee.firstName} ${employee.lastName}'s request awaits your review.`, app.id);
    } else {
      app.status = 'APPROVED';
      app.finalDecisionAt = now;
      if (bal) {
        bal.pendingDays = Math.max(0, Number((bal.pendingDays - app.workingDays).toFixed(2)));
        bal.usedDays = Number((bal.usedDays + app.workingDays).toFixed(2));
      }
      app.officialLetter = this.letterGenerator.generateLetter({
        organization: org,
        employee,
        department: dept,
        application: app,
        type: 'APPROVAL',
        reasonOrNotes: activeStep.comment || 'Approved per policy.',
      });
      const policy = this.policies.find((p) => p.categoryCode === app.categoryCode);
      if (policy?.rtwRequired) {
        app.returnToWork = {
          id: `rtw-${Date.now()}`,
          applicationId: app.id,
          employeeId: app.employeeId,
          expectedReturnDate: app.expectedReturnDate,
          exceptionType: 'ON_TIME',
          fitToWorkConfirmed: false,
          handoverReclaimed: false,
          verificationStatus: 'PENDING_SUBMISSION',
        };
      }
      app.timeline.push({
        id: `ev-${Date.now()}-ltr`,
        timestamp: now,
        actorId: actor.employeeId,
        actorName: actor.fullName,
        actorRole: actor.role,
        eventType: 'OFFICIAL_LETTER_GENERATED',
        summary: `Official Approval Letter ${app.referenceNumber} issued. Expected return: ${app.expectedReturnDate}.`,
      });
      this.notify(actor.organizationId, app.employeeId, 'APPLICATION_APPROVED', `Approved! Rest well, ${employee.firstName} (${app.referenceNumber})`, `Official approval letter is ready. Expected return: ${app.expectedReturnDate}.`, app.id);
      this.recordAudit(actor, 'APPLICATION_APPROVED', 'LeaveApplication', app.id, `Final approval & letter issued for ${app.referenceNumber}.`);
    }
    app.updatedAt = now;
    return app;
  }

  submitReturnToWork(
    actor: RequestActor,
    appId: string,
    payload: { actualReturnDate: string; fitToWorkConfirmed: boolean; handoverReclaimed: boolean; employeeNotes?: string },
  ): LeaveApplication {
    const app = this.applications.find((a) => a.organizationId === actor.organizationId && a.id === appId);
    if (!app) throw new NotFoundException('Application not found.');
    if (app.employeeId !== actor.employeeId && !hasPermission(actor.role, 'rtw:verify')) {
      throw new ForbiddenException('Only the employee or HR may submit return-to-work details.');
    }
    const now = new Date().toISOString();
    let exceptionType: ReturnExceptionType = 'ON_TIME';
    if (payload.actualReturnDate < app.expectedReturnDate) exceptionType = 'EARLY_RETURN';
    if (payload.actualReturnDate > app.expectedReturnDate) exceptionType = 'LATE_RETURN';

    app.returnToWork = {
      id: app.returnToWork?.id ?? `rtw-${Date.now()}`,
      applicationId: app.id,
      employeeId: app.employeeId,
      expectedReturnDate: app.expectedReturnDate,
      actualReturnDate: payload.actualReturnDate,
      exceptionType,
      fitToWorkConfirmed: payload.fitToWorkConfirmed,
      handoverReclaimed: payload.handoverReclaimed,
      employeeNotes: payload.employeeNotes,
      submittedAt: now,
      verificationStatus: 'SUBMITTED',
    };
    app.status = 'RTW_PENDING';
    app.updatedAt = now;
    app.timeline.push({
      id: `ev-${Date.now()}`,
      timestamp: now,
      actorId: actor.employeeId,
      actorName: actor.fullName,
      actorRole: actor.role,
      eventType: 'RTW_SUBMITTED',
      summary: `Return-to-Work submitted (Actual: ${payload.actualReturnDate}, status: ${exceptionType}). Pending HR verification.`,
    });
    const hrUser = this.employees.find((e) => e.organizationId === actor.organizationId && e.role === 'HR_MANAGER');
    if (hrUser) {
      this.notify(actor.organizationId, hrUser.id, 'RTW_OUTSTANDING', `RTW Verification Needed (${app.referenceNumber})`, `${actor.fullName} submitted RTW (${exceptionType}).`, app.id);
    }
    return app;
  }

  verifyReturnToWork(
    actor: RequestActor,
    appId: string,
    payload: { hrNotes?: string; adjustmentDays?: number },
  ): LeaveApplication {
    if (!hasPermission(actor.role, 'rtw:verify')) {
      throw new ForbiddenException('Only authorized HR personnel can verify return-to-work records.');
    }
    const app = this.applications.find((a) => a.organizationId === actor.organizationId && a.id === appId);
    if (!app || !app.returnToWork) throw new NotFoundException('Return-to-work record not found.');
    const now = new Date().toISOString();
    app.returnToWork.verificationStatus = 'VERIFIED';
    app.returnToWork.verifiedById = actor.employeeId;
    app.returnToWork.verifiedByName = actor.fullName;
    app.returnToWork.verifiedAt = now;
    app.returnToWork.hrNotes = payload.hrNotes;
    app.returnToWork.proposedBalanceAdjustmentDays = payload.adjustmentDays ?? 0;

    if (payload.adjustmentDays && payload.adjustmentDays !== 0) {
      const bal = this.balances.find(
        (b) => b.organizationId === actor.organizationId && b.employeeId === app.employeeId && b.categoryCode === app.categoryCode,
      );
      if (bal) {
        bal.adjustedDays = Number((bal.adjustedDays + payload.adjustmentDays).toFixed(2));
      }
      app.timeline.push({
        id: `ev-${Date.now()}-adj`,
        timestamp: now,
        actorId: actor.employeeId,
        actorName: actor.fullName,
        actorRole: actor.role,
        eventType: 'BALANCE_UPDATED',
        summary: `Authorized leave balance adjustment applied: ${payload.adjustmentDays > 0 ? '+' : ''}${payload.adjustmentDays} day(s).`,
      });
    }

    app.status = 'COMPLETED';
    app.updatedAt = now;
    app.timeline.push({
      id: `ev-${Date.now()}`,
      timestamp: now,
      actorId: actor.employeeId,
      actorName: actor.fullName,
      actorRole: actor.role,
      eventType: 'RTW_VERIFIED',
      summary: `Return-to-Work verified by ${actor.fullName}. Permanent case file closed.`,
    });
    this.notify(actor.organizationId, app.employeeId, 'RTW_VERIFIED', `Welcome Back! Case Closed (${app.referenceNumber})`, 'Your return-to-work confirmation has been verified by HR.', app.id);
    this.recordAudit(actor, 'RTW_VERIFIED', 'ReturnToWork', app.id, `Verified RTW for ${app.referenceNumber}.`);
    return app;
  }

  getNotifications(actor: RequestActor): NotificationItem[] {
    return this.notifications
      .filter((n) => n.organizationId === actor.organizationId && n.recipientEmployeeId === actor.employeeId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  markNotificationRead(actor: RequestActor, id: string): NotificationItem {
    const item = this.notifications.find((n) => n.organizationId === actor.organizationId && n.id === id);
    if (!item) throw new NotFoundException('Notification not found.');
    item.read = true;
    return item;
  }

  markAllNotificationsRead(actor: RequestActor): { count: number } {
    let count = 0;
    for (const n of this.notifications) {
      if (n.organizationId === actor.organizationId && n.recipientEmployeeId === actor.employeeId && !n.read) {
        n.read = true;
        count += 1;
      }
    }
    return { count };
  }

  getAuditLogs(actor: RequestActor): AuditLogEntry[] {
    if (!hasPermission(actor.role, 'audit:read')) {
      throw new ForbiddenException('Audit logs are restricted to authorized HR, owners, and auditors.');
    }
    return this.auditLogs
      .filter((l) => l.organizationId === actor.organizationId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getReportsSummary(
    actor: RequestActor,
    filters?: { departmentId?: string; startDate?: string; endDate?: string },
  ): ReportsSummary {
    const allEmployees = this.getEmployees(actor.organizationId);
    const employees = filters?.departmentId
      ? allEmployees.filter((e) => e.departmentId === filters.departmentId)
      : allEmployees;
    const empFilterIds = new Set(employees.map((e) => e.id));
    const departments = filters?.departmentId
      ? this.getDepartments(actor.organizationId).filter((d) => d.id === filters.departmentId)
      : this.getDepartments(actor.organizationId);
    const apps = this.applications.filter((a) => {
      if (a.organizationId !== actor.organizationId) return false;
      if (filters?.departmentId && !empFilterIds.has(a.employeeId)) return false;
      if (filters?.startDate && a.endDate < filters.startDate) return false;
      if (filters?.endDate && a.startDate > filters.endDate) return false;
      return true;
    });
    const policies = this.getPolicies(actor.organizationId);

    const today = '2026-12-30';
    const activeOnLeaveToday = apps.filter(
      (a) => ['APPROVED', 'IN_PROGRESS'].includes(a.status) && a.startDate <= today && a.endDate >= today,
    ).length;
    const pendingApplications = apps.filter((a) => ['SUBMITTED', 'IN_REVIEW', 'INFO_REQUESTED'].includes(a.status)).length;
    const overdueRtwCount = apps.filter(
      (a) => a.status === 'RTW_PENDING' && a.returnToWork?.verificationStatus === 'PENDING_SUBMISSION',
    ).length;
    const decidedApps = apps.filter((a) => a.finalDecisionAt);
    const avgTurnaround = decidedApps.length
      ? Number(
          (
            decidedApps.reduce(
              (acc, a) => acc + (new Date(a.finalDecisionAt!).getTime() - new Date(a.submittedAt).getTime()) / 3_600_000,
              0,
            ) / decidedApps.length
          ).toFixed(1),
        )
      : 0;

    const categoryMap = new Map<LeaveCategoryCode, { count: number; totalDays: number }>();
    let totalApprovedDaysYtd = 0;
    for (const app of apps) {
      if (['APPROVED', 'IN_PROGRESS', 'RTW_PENDING', 'COMPLETED'].includes(app.status)) {
        totalApprovedDaysYtd += app.workingDays;
        const curr = categoryMap.get(app.categoryCode) ?? { count: 0, totalDays: 0 };
        categoryMap.set(app.categoryCode, { count: curr.count + 1, totalDays: curr.totalDays + app.workingDays });
      }
    }

    const categoryDistribution = Array.from(categoryMap.entries()).map(([code, stats]) => ({
      categoryCode: code,
      name: LEAVE_CATEGORY_LABELS[code],
      count: stats.count,
      totalDays: stats.totalDays,
      colorToken: policies.find((p) => p.categoryCode === code)?.colorToken ?? '#0F6B5C',
    }));

    const departmentUtilization = departments.map((dept) => {
      const deptEmps = employees.filter((e) => e.departmentId === dept.id);
      const empIds = new Set(deptEmps.map((e) => e.id));
      const approvedDays = apps
        .filter((a) => empIds.has(a.employeeId) && ['APPROVED', 'RTW_PENDING', 'COMPLETED'].includes(a.status))
        .reduce((acc, a) => acc + a.workingDays, 0);
      const currentlyAbsent = apps.filter(
        (a) => empIds.has(a.employeeId) && ['APPROVED', 'IN_PROGRESS'].includes(a.status) && a.startDate <= today && a.endDate >= today,
      ).length;
      return {
        departmentId: dept.id,
        departmentName: dept.name,
        employeeCount: deptEmps.length,
        approvedDays,
        currentlyAbsent,
        absenceRatePct: deptEmps.length ? Math.round((currentlyAbsent / deptEmps.length) * 100) : 0,
      };
    });

    return {
      totalEmployees: employees.length,
      activeOnLeaveToday,
      pendingApplications,
      avgApprovalTurnaroundHours: avgTurnaround,
      totalApprovedDaysYtd,
      overdueRtwCount,
      categoryDistribution,
      departmentUtilization,
      monthlyTrend: [
        { month: 'Sep', submitted: 3, approved: 3, rejected: 0 },
        { month: 'Oct', submitted: 5, approved: 4, rejected: 1 },
        { month: 'Nov', submitted: 4, approved: 4, rejected: 0 },
        { month: 'Dec', submitted: apps.filter((a) => a.submittedAt.startsWith('2026-12')).length, approved: 2, rejected: 0 },
      ],
    };
  }

  getWorkforceForecast(actor: RequestActor): WorkforceForecast {
    const departments = this.getDepartments(actor.organizationId);
    const employees = this.getEmployees(actor.organizationId);
    const orgApps = this.applications.filter((a) => a.organizationId === actor.organizationId);
    const org = this.getOrganization(actor.organizationId)!;

    const upcomingApps = orgApps.filter((a) =>
      ['APPROVED', 'IN_REVIEW', 'SUBMITTED', 'INFO_REQUESTED'].includes(a.status),
    );

    const peakOverlapAlerts = departments.map((dept) => {
      const deptEmps = employees.filter((e) => e.departmentId === dept.id);
      const deptIds = new Set(deptEmps.map((e) => e.id));
      const deptUpcoming = upcomingApps.filter((a) => deptIds.has(a.employeeId));
      const headcount = Math.max(1, deptEmps.length);
      const uniqueAbsent = new Set(deptUpcoming.map((a) => a.employeeId)).size;
      const pct = Math.round((uniqueAbsent / headcount) * 100);
      const recommendation =
        pct >= org.maxConcurrentDepartmentAbsencePct
          ? 'Stagger upcoming approvals or assign cross-department backup coverage.'
          : pct >= 20
            ? 'Monitor overlapping Sprint/operations handovers closely.'
            : 'Capacity healthy; routine approval flow recommended.';
      return {
        departmentId: dept.id,
        departmentName: dept.name,
        headcount: deptEmps.length,
        upcomingAbsentCount: uniqueAbsent,
        projectedAbsencePct: pct,
        recommendation,
      };
    });

    // Approval SLA bottlenecks
    const pendingByApprover = new Map<string, { name: string; count: number; oldestHours: number }>();
    const nowMs = Date.now();
    for (const app of orgApps) {
      for (const step of app.approvalSteps) {
        if (step.status === 'PENDING' || step.status === 'INFO_REQUESTED') {
          const ageHours = Math.max(1, Math.round((nowMs - new Date(app.submittedAt).getTime()) / 3_600_000));
          const cur = pendingByApprover.get(step.assignedApproverId) ?? {
            name: step.assignedApproverName,
            count: 0,
            oldestHours: 0,
          };
          pendingByApprover.set(step.assignedApproverId, {
            name: step.assignedApproverName,
            count: cur.count + 1,
            oldestHours: Math.max(cur.oldestHours, ageHours),
          });
        }
      }
    }

    const approvalBottlenecks = Array.from(pendingByApprover.values())
      .map((v) => ({ approverName: v.name, pendingCount: v.count, oldestPendingHours: v.oldestHours }))
      .sort((a, b) => b.pendingCount - a.pendingCount);

    const maxPct = Math.max(0, ...peakOverlapAlerts.map((a) => a.projectedAbsencePct));
    const riskLevel = maxPct >= 40 ? 'HIGH' : maxPct >= 25 ? 'MODERATE' : 'LOW';

    return {
      generatedAt: new Date().toISOString(),
      riskLevel,
      peakOverlapAlerts,
      approvalBottlenecks,
      seasonalOutlook: [
        { month: 'Jan 2027', projectedDemandLevel: 'MEDIUM', drivers: 'Post-holiday annual leave carryover & family travel.' },
        { month: 'Apr 2027', projectedDemandLevel: 'HIGH', drivers: 'Easter school holidays (Good Friday / Easter Monday cluster).' },
        { month: 'Aug 2027', projectedDemandLevel: 'MEDIUM', drivers: 'Mid-year family breaks & professional exam season.' },
        { month: 'Dec 2027', projectedDemandLevel: 'HIGH', drivers: 'Jamhuri Day, Christmas & Boxing Day peak demand.' },
      ],
      summary: `Staffing risk is currently ${riskLevel}. Peak projected department absence is ${maxPct}% (threshold: ${org.maxConcurrentDepartmentAbsencePct}%), with ${approvalBottlenecks.reduce((s, b) => s + b.pendingCount, 0)} pending approval step(s) queued.`,
    };
  }

  getPolicyTranslations(orgId: string, categoryCode: LeaveCategoryCode = 'ANNUAL'): PolicyTranslationRecord[] {
    return this.policyTranslations.get(`${orgId}:${categoryCode}`) ?? [];
  }

  updatePolicyTranslationStatus(
    actor: RequestActor,
    categoryCode: LeaveCategoryCode,
    locale: string,
    status: TranslationReviewStatus,
  ): PolicyTranslationRecord[] {
    if (!hasPermission(actor.role, 'policies:manage')) {
      throw new ForbiddenException('Only authorized HR administrators can approve official policy translations.');
    }
    const key = `${actor.organizationId}:${categoryCode}`;
    const list = this.policyTranslations.get(key) ?? [];
    const existing = list.find((item) => item.locale === locale);
    const now = new Date().toISOString();
    if (existing) {
      existing.status = status;
      existing.reviewedBy = actor.fullName;
      existing.reviewedAt = now;
    } else {
      list.push({
        locale,
        title: LEAVE_CATEGORY_LABELS[categoryCode],
        summary: `Policy translation (${locale})`,
        status,
        reviewedBy: actor.fullName,
        reviewedAt: now,
      });
      this.policyTranslations.set(key, list);
    }
    this.recordAudit(
      actor,
      'POLICY_TRANSLATION_REVIEWED',
      'LeavePolicy',
      `${categoryCode}:${locale}`,
      `Marked ${categoryCode} translation (${locale}) as ${status}.`,
    );
    return list;
  }

  listTenants(): TenantOverview[] {
    return this.organizations.map((org) => ({
      id: org.id,
      name: org.name,
      slug: org.slug,
      countryCode: org.countryCode,
      defaultLanguage: org.defaultLanguage,
      deploymentMode: org.deploymentMode,
      subscriptionPlan: org.subscriptionPlan,
      employeeCount: this.employees.filter((e) => e.organizationId === org.id).length,
      applicationCount: this.applications.filter((a) => a.organizationId === org.id).length,
      createdAt: org.createdAt,
    }));
  }

  onboardOrganization(payload: {
    name: string;
    countryCode?: string;
    defaultLanguage?: string;
    deploymentMode?: DeploymentMode;
    subscriptionPlan?: Organization['subscriptionPlan'];
    ownerFirstName: string;
    ownerLastName: string;
    ownerEmail: string;
  }): { organization: Organization; owner: Employee } {
    if (!payload.name?.trim() || !payload.ownerEmail?.trim() || !payload.ownerFirstName?.trim()) {
      throw new BadRequestException('Organization name, owner name, and owner email are required.');
    }
    const slug = payload.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const orgId = `org-${slug}-${Date.now().toString().slice(-4)}`;
    const prefix = slug.slice(0, 3).toUpperCase() || 'ORG';

    const org: Organization = {
      id: orgId,
      name: payload.name.trim(),
      slug,
      countryCode: payload.countryCode || 'KE',
      timezone: payload.countryCode === 'KE' ? 'Africa/Nairobi' : 'UTC',
      defaultLanguage: payload.defaultLanguage || 'en',
      deploymentMode: payload.deploymentMode || 'SAAS',
      subscriptionPlan: payload.subscriptionPlan || 'GROWTH',
      branding: {
        primaryColor: '#0F6B5C',
        secondaryColor: '#D97706',
        letterheadTitle: `${payload.name.trim().toUpperCase()} - PEOPLE & CULTURE`,
        address: payload.countryCode === 'KE' ? 'Nairobi, Kenya' : 'Global Headquarters',
        contactEmail: payload.ownerEmail.trim().toLowerCase(),
        referencePrefix: `${prefix}-LV`,
        signatoryName: `${payload.ownerFirstName.trim()} ${payload.ownerLastName?.trim() || ''}`.trim(),
        signatoryTitle: 'Organization Owner',
      },
      weekendDays: [0, 6],
      maxConcurrentDepartmentAbsencePct: 35,
      createdAt: new Date().toISOString(),
    };
    this.organizations.push(org);

    const deptId = `dept-${orgId}-hq`;
    this.departments.push({
      id: deptId,
      organizationId: orgId,
      name: 'Operations',
      code: 'OPS',
      maxAbsentCount: 1,
    });

    const owner: Employee = {
      id: `emp-${orgId}-owner`,
      organizationId: orgId,
      employeeNumber: `${prefix}-0001`,
      firstName: payload.ownerFirstName.trim(),
      lastName: payload.ownerLastName?.trim() || 'Admin',
      email: payload.ownerEmail.trim().toLowerCase(),
      departmentId: deptId,
      positionTitle: 'Organization Owner',
      role: 'ORGANIZATION_OWNER',
      gender: 'PREFER_NOT_TO_SAY',
      employmentType: 'PERMANENT',
      employmentStatus: 'ACTIVE',
      hireDate: new Date().toISOString().slice(0, 10),
      workScheduleDays: [1, 2, 3, 4, 5],
      preferredLanguage: org.defaultLanguage,
      countryCode: org.countryCode,
      avatarInitials: `${payload.ownerFirstName[0]}${(payload.ownerLastName || 'A')[0]}`.toUpperCase(),
    };
    this.employees.push(owner);

    // Clone all 12 baseline policies and default workflow into the isolated tenant
    for (const p of SEED_POLICIES) {
      this.policies.push({
        ...structuredClone(p),
        id: `pol-${orgId}-${p.categoryCode.toLowerCase()}`,
        organizationId: orgId,
      });
    }
    this.workflows.push({
      ...structuredClone(SEED_WORKFLOWS[0]),
      id: `wf-${orgId}-default`,
      organizationId: orgId,
    });
    this.balances.push({
      id: `bal-${owner.id}-annual`,
      organizationId: orgId,
      employeeId: owner.id,
      categoryCode: 'ANNUAL',
      year: 2026,
      entitledDays: 21,
      carriedForwardDays: 0,
      accruedDays: 21,
      usedDays: 0,
      pendingDays: 0,
      adjustedDays: 0,
    });

    return { organization: org, owner };
  }

  // ---------------------------------------------------------------------------
  // Auth helpers
  // ---------------------------------------------------------------------------

  findEmployeeByEmail(email: string): { employee: Employee | undefined; org: Organization | undefined } {
    const employee = this.employees.find((e) => e.email.toLowerCase() === email.toLowerCase());
    if (!employee) return { employee: undefined, org: undefined };
    const org = this.organizations.find((o) => o.id === employee.organizationId);
    return { employee, org };
  }

  findEmployeeById(orgId: string, employeeId: string): { employee: Employee | undefined } {
    const employee = this.employees.find((e) => e.organizationId === orgId && e.id === employeeId);
    return { employee };
  }

  getPasswordHash(employeeId: string): string | undefined {
    return this.passwordHashes.get(employeeId);
  }

  setPasswordHash(employeeId: string, hash: string): void {
    this.passwordHashes.set(employeeId, hash);
  }

  // ---------------------------------------------------------------------------

  private findApproverForRole(orgId: string, employee: Employee, role: UserRole): Employee {
    if (role === 'LINE_MANAGER' && employee.managerId) {
      const mgr = this.employees.find((e) => e.id === employee.managerId);
      if (mgr) return mgr;
    }
    return (
      this.employees.find((e) => e.organizationId === orgId && e.role === role) ??
      this.employees.find((e) => e.organizationId === orgId && e.role === 'HR_MANAGER') ??
      this.employees.find((e) => e.organizationId === orgId && e.role === 'ORGANIZATION_OWNER') ??
      employee
    );
  }

  private notify(orgId: string, recipientId: string, type: NotificationItem['type'], title: string, message: string, relatedApplicationId?: string) {
    this.notifications.push({
      id: `not-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      organizationId: orgId,
      recipientEmployeeId: recipientId,
      type,
      title,
      message,
      relatedApplicationId,
      read: false,
      createdAt: new Date().toISOString(),
    });
    this.queue.enqueue('notifications', type, { orgId, recipientId, title, relatedApplicationId });
  }

  private recordAudit(actor: RequestActor, action: string, entityType: string, entityId: string, details: string) {
    this.auditLogs.push({
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      organizationId: actor.organizationId,
      actorId: actor.employeeId,
      actorName: actor.fullName,
      actorRole: actor.role,
      action,
      entityType,
      entityId,
      details,
      createdAt: new Date().toISOString(),
    });
  }
}
