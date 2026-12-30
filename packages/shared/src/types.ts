export type LeaveCategoryCode =
  | 'ANNUAL'
  | 'SICK'
  | 'MATERNITY'
  | 'PATERNITY'
  | 'COMPASSIONATE'
  | 'BEREAVEMENT'
  | 'UNPAID'
  | 'STUDY'
  | 'EMERGENCY'
  | 'MARRIAGE'
  | 'ADOPTION'
  | 'TOIL'; // Time off in lieu

export type UserRole =
  | 'PLATFORM_SUPER_ADMIN'
  | 'ORGANIZATION_OWNER'
  | 'HR_ADMIN'
  | 'HR_MANAGER'
  | 'DIRECTOR'
  | 'DEPARTMENT_HEAD'
  | 'LINE_MANAGER'
  | 'EMPLOYEE'
  | 'AUDITOR';

export type Permission =
  | 'org:manage'
  | 'org:billing'
  | 'employees:read_all'
  | 'employees:read_team'
  | 'employees:manage'
  | 'policies:read'
  | 'policies:manage'
  | 'workflows:manage'
  | 'leave:apply'
  | 'leave:check_eligibility'
  | 'leave:read_own'
  | 'leave:read_team'
  | 'leave:read_all'
  | 'leave:approve'
  | 'leave:delegate'
  | 'leave:override'
  | 'documents:read_own'
  | 'documents:read_all'
  | 'documents:configure'
  | 'case_files:read_own'
  | 'case_files:read_team'
  | 'case_files:read_all'
  | 'case_files:export'
  | 'rtw:submit'
  | 'rtw:verify'
  | 'reports:read_team'
  | 'reports:read_all'
  | 'reports:export'
  | 'ai:employee_assistant'
  | 'ai:hr_intelligence'
  | 'audit:read'
  | 'platform:manage_tenants';

export type Gender = 'FEMALE' | 'MALE' | 'NON_BINARY' | 'PREFER_NOT_TO_SAY';
export type EmploymentType = 'PERMANENT' | 'CONTRACT' | 'PART_TIME' | 'INTERN';
export type EmploymentStatus = 'ACTIVE' | 'PROBATION' | 'SUSPENDED' | 'TERMINATED';

export type WorkflowMode = 'SINGLE' | 'SEQUENTIAL' | 'PARALLEL' | 'CONDITIONAL';
export type ApprovalStepStatus = 'PENDING' | 'WAITING' | 'APPROVED' | 'REJECTED' | 'INFO_REQUESTED' | 'DELEGATED' | 'ESCALATED' | 'SKIPPED';

export type LeaveApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'IN_REVIEW'
  | 'INFO_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'IN_PROGRESS'
  | 'RTW_PENDING'
  | 'COMPLETED';

export type ReturnExceptionType = 'ON_TIME' | 'EARLY_RETURN' | 'LATE_RETURN' | 'NO_SHOW' | 'MEDICAL_EXTENSION';
export type ReturnVerificationStatus = 'PENDING_SUBMISSION' | 'SUBMITTED' | 'VERIFIED' | 'ADJUSTMENT_REQUIRED';

export type NotificationType =
  | 'APPLICATION_SUBMITTED'
  | 'APPROVAL_PENDING'
  | 'APPLICATION_APPROVED'
  | 'APPLICATION_REJECTED'
  | 'INFO_REQUESTED'
  | 'LEAVE_UPCOMING'
  | 'RETURN_EXPECTED'
  | 'RTW_OUTSTANDING'
  | 'RTW_VERIFIED'
  | 'POLICY_ANNOUNCEMENT';

export type DeploymentMode = 'SAAS' | 'DEDICATED';

export interface LanguageMetadata {
  code: string;
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  tier: 'READY' | 'PLANNED';
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  timezone: string;
  defaultLanguage: string;
  deploymentMode: DeploymentMode;
  subscriptionPlan: 'STARTER' | 'GROWTH' | 'ENTERPRISE' | 'DEDICATED';
  branding: {
    primaryColor: string;
    secondaryColor: string;
    letterheadTitle: string;
    address: string;
    contactEmail: string;
    referencePrefix: string;
    signatoryName: string;
    signatoryTitle: string;
  };
  weekendDays: number[]; // 0=Sun, 6=Sat
  maxConcurrentDepartmentAbsencePct: number;
  createdAt: string;
}

export interface Department {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  headEmployeeId?: string;
  maxAbsentCount: number;
}

export interface Employee {
  id: string;
  organizationId: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  departmentId: string;
  positionTitle: string;
  role: UserRole;
  managerId?: string;
  gender: Gender;
  employmentType: EmploymentType;
  employmentStatus: EmploymentStatus;
  hireDate: string; // YYYY-MM-DD
  probationEndDate?: string; // YYYY-MM-DD
  workScheduleDays: number[]; // 1=Mon..5=Fri
  preferredLanguage: string;
  countryCode: string;
  avatarInitials: string;
}

export interface PublicHoliday {
  id: string;
  organizationId?: string; // undefined = national
  countryCode: string;
  date: string; // YYYY-MM-DD
  name: string;
  isRecurringAnnual: boolean;
}

export interface LeavePolicy {
  id: string;
  organizationId: string;
  categoryCode: LeaveCategoryCode;
  name: string;
  description: string;
  isPaid: boolean;
  annualEntitlementDays: number;
  accrualMethod: 'UPFRONT' | 'MONTHLY' | 'PER_EVENT';
  maxCarryForwardDays: number;
  carryForwardExpiryMonth?: number; // 1..12
  minServiceMonths: number;
  allowedDuringProbation: boolean;
  probationMaxDays?: number;
  allowedEmploymentTypes: EmploymentType[];
  eligibleGenders?: Gender[];
  requiresSupportingDocument: boolean;
  documentRequiredAfterDays?: number;
  documentDescription?: string;
  minNoticeDays: number;
  maxConsecutiveDays?: number;
  requiresHandover: boolean;
  requiresHrReview: boolean;
  requiresHrReviewAboveDays?: number;
  countsWeekendsAndHolidays: boolean;
  allowNegativeBalance: boolean;
  rtwRequired: boolean;
  colorToken: string;
}

export interface LeaveBalance {
  id: string;
  organizationId: string;
  employeeId: string;
  categoryCode: LeaveCategoryCode;
  year: number;
  entitledDays: number;
  carriedForwardDays: number;
  accruedDays: number;
  usedDays: number;
  pendingDays: number;
  adjustedDays: number;
}

export interface WorkflowStepDefinition {
  order: number;
  label: string;
  approverRole: UserRole;
  mode: 'SINGLE' | 'PARALLEL';
  escalationHours: number;
  conditionMinDays?: number;
  conditionCategories?: LeaveCategoryCode[];
  requiresHrVerification?: boolean;
}

export interface ApprovalWorkflow {
  id: string;
  organizationId: string;
  name: string;
  departmentId?: string;
  categoryCode?: LeaveCategoryCode;
  mode: WorkflowMode;
  isDefault: boolean;
  steps: WorkflowStepDefinition[];
  updatedAt: string;
}

export interface WorkingDayBreakdown {
  startDate: string;
  endDate: string;
  calendarDays: number;
  workingDays: number;
  weekendDaysExcluded: number;
  holidayDaysExcluded: PublicHoliday[];
  expectedReturnDate: string; // First working day after endDate
}

export interface EligibilityCheckResult {
  categoryCode: LeaveCategoryCode;
  categoryName: string;
  // Explicitly separates the 4 dimensions required by the proposal:
  eligibility: {
    passed: boolean;
    reasons: string[];
  };
  balance: {
    sufficient: boolean;
    entitledDays: number;
    carriedForwardDays: number;
    usedDays: number;
    pendingDays: number;
    availableDays: number;
    requestedDays: number;
    projectedRemainingDays: number;
    isUnlimitedOrPerEvent: boolean;
  };
  scheduling: {
    available: boolean;
    noticeMet: boolean;
    requiredNoticeDays: number;
    actualNoticeDays: number;
    overlappingTeammates: Array<{ employeeId: string; fullName: string; startDate: string; endDate: string }>;
    departmentAbsentPct: number;
    maxAllowedAbsencePct: number;
    warnings: string[];
  };
  approvalRequirement: {
    requiresHrReview: boolean;
    requiresSupportingDocument: boolean;
    documentDescription?: string;
    requiresHandover: boolean;
    workflowName: string;
    approvalSteps: Array<{ order: number; label: string; approverRole: UserRole; escalationHours: number }>;
    outcomeSummary: string;
  };
  workingDayBreakdown: WorkingDayBreakdown;
  canSubmit: boolean;
  overallStatus: 'READY_TO_SUBMIT' | 'ELIGIBLE_WITH_CONDITIONS' | 'BLOCKED';
}

export interface ApprovalStepInstance {
  id: string;
  order: number;
  label: string;
  approverRole: UserRole;
  assignedApproverId: string;
  assignedApproverName: string;
  delegatedToId?: string;
  delegatedToName?: string;
  status: ApprovalStepStatus;
  comment?: string;
  decidedAt?: string;
  escalationDueAt: string;
}

export interface CaseTimelineEvent {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  eventType:
    | 'APPLICATION_CREATED'
    | 'APPLICATION_SUBMITTED'
    | 'STEP_APPROVED'
    | 'STEP_REJECTED'
    | 'INFO_REQUESTED'
    | 'INFO_PROVIDED'
    | 'DELEGATED'
    | 'ESCALATED'
    | 'DOCUMENT_UPLOADED'
    | 'OFFICIAL_LETTER_GENERATED'
    | 'RTW_SUBMITTED'
    | 'RTW_VERIFIED'
    | 'BALANCE_UPDATED'
    | 'CASE_CLOSED';
  summary: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface SupportingDocument {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: string;
  storageKey: string;
  documentKind: 'MEDICAL_CERT' | 'SUPPORTING_DOC' | 'HANDOVER_NOTE' | 'RTW_ATTACHMENT';
}

export interface OfficialLetter {
  id: string;
  applicationId: string;
  referenceNumber: string;
  type: 'APPROVAL' | 'REJECTION';
  issuedAt: string;
  signatoryName: string;
  signatoryTitle: string;
  recipientName: string;
  employeeNumber: string;
  departmentName: string;
  leaveCategoryName: string;
  startDate: string;
  endDate: string;
  workingDays: number;
  expectedReturnDate: string;
  reasonOrNotes: string;
  htmlContent: string;
}

export interface ReturnToWorkRecord {
  id: string;
  applicationId: string;
  employeeId: string;
  expectedReturnDate: string;
  actualReturnDate?: string;
  exceptionType: ReturnExceptionType;
  fitToWorkConfirmed: boolean;
  handoverReclaimed: boolean;
  employeeNotes?: string;
  submittedAt?: string;
  verificationStatus: ReturnVerificationStatus;
  verifiedById?: string;
  verifiedByName?: string;
  verifiedAt?: string;
  hrNotes?: string;
  proposedBalanceAdjustmentDays?: number;
}

export interface LeaveApplication {
  id: string;
  referenceNumber: string;
  organizationId: string;
  employeeId: string;
  categoryCode: LeaveCategoryCode;
  startDate: string;
  endDate: string;
  workingDays: number;
  calendarDays: number;
  expectedReturnDate: string;
  reason: string;
  handoverEmployeeId?: string;
  handoverNotes?: string;
  contactDuringLeave?: string;
  status: LeaveApplicationStatus;
  workflowId: string;
  workflowName: string;
  approvalSteps: ApprovalStepInstance[];
  documents: SupportingDocument[];
  officialLetter?: OfficialLetter;
  returnToWork?: ReturnToWorkRecord;
  timeline: CaseTimelineEvent[];
  submittedAt: string;
  finalDecisionAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  organizationId: string;
  recipientEmployeeId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedApplicationId?: string;
  read: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  organizationId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

export interface ReportsSummary {
  totalEmployees: number;
  activeOnLeaveToday: number;
  pendingApplications: number;
  avgApprovalTurnaroundHours: number;
  totalApprovedDaysYtd: number;
  overdueRtwCount: number;
  categoryDistribution: Array<{ categoryCode: LeaveCategoryCode; name: string; count: number; totalDays: number; colorToken: string }>;
  departmentUtilization: Array<{ departmentId: string; departmentName: string; employeeCount: number; approvedDays: number; currentlyAbsent: number; absenceRatePct: number }>;
  monthlyTrend: Array<{ month: string; submitted: number; approved: number; rejected: number }>;
}

export type TranslationReviewStatus = 'DRAFT' | 'REVIEWED' | 'AUTHORITATIVE';

export interface PolicyTranslationRecord {
  locale: string;
  title: string;
  summary: string;
  status: TranslationReviewStatus;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface WorkforceForecast {
  generatedAt: string;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH';
  peakOverlapAlerts: Array<{
    departmentId: string;
    departmentName: string;
    headcount: number;
    upcomingAbsentCount: number;
    projectedAbsencePct: number;
    recommendation: string;
  }>;
  approvalBottlenecks: Array<{
    approverName: string;
    pendingCount: number;
    oldestPendingHours: number;
  }>;
  seasonalOutlook: Array<{
    month: string;
    projectedDemandLevel: 'LOW' | 'MEDIUM' | 'HIGH';
    drivers: string;
  }>;
  summary: string;
}

export interface TenantOverview {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  defaultLanguage: string;
  deploymentMode: DeploymentMode;
  subscriptionPlan: Organization['subscriptionPlan'];
  employeeCount: number;
  applicationCount: number;
  createdAt: string;
}
