import { LeaveCategoryCode, UserRole } from '@leaveflow/shared';
import { EXTRA_LOCALE_PACKS } from './locale-pack';

export type SupportedActiveLocale = 'en' | 'sw' | 'fr' | 'ar';

export interface UiTranslations {
  appName: string;
  loading: string;
  nav: {
    dashboard: string;
    eligibility: string;
    apply: string;
    approvals: string;
    cases: string;
    rtw: string;
    calendar: string;
    policies: string;
    people: string;
    reports: string;
    audit: string;
    ai: string;
  };
  extras: {
    markAllRead: string;
    delegateStep: string;
    reply: string;
    replyPlaceholder: string;
    exportArchive: string;
    edit: string;
    save: string;
    addHolidayPlaceholder: string;
    brandingTitle: string;
    brandingOwnerHint: string;
    letterheadPlaceholder: string;
    refPrefixPlaceholder: string;
    signatoryNamePlaceholder: string;
    signatoryTitlePlaceholder: string;
    balanceAdjTitle: string;
    auditReasonPlaceholder: string;
    bulkImportBtn: string;
    bulkImportHint: string;
    workflowBuilderTitle: string;
    workflowNamePlaceholder: string;
    addStepBtn: string;
    createWorkflowBtn: string;
    auditTitle: string;
    auditSubtitle: string;
    auditRestricted: string;
    eventsLabel: string;
    monthsUnit: string;
    hoursUnit: string;
    prevMonth: string;
    nextMonth: string;
  };
  common: {
    submit: string;
    approve: string;
    reject: string;
    info: string;
    requestInfo: string;
    workingDays: string;
    days: string;
    day: string;
    expectedReturn: string;
    available: string;
    used: string;
    pending: string;
    rolePreview: string;
    language: string;
    apiLive: string;
    localPreview: string;
    editionLabel: string;
    globalReady: string;
    notifications: string;
    close: string;
    noNotifications: string;
    paid: string;
    unpaid: string;
    saved: string;
    allowed: string;
    blocked: string;
    required: string;
    optional: string;
    standard: string;
    readOnly: string;
    select: string;
    startDate: string;
    endDate: string;
    leaveCategory: string;
    department: string;
    employee: string;
    status: string;
    hireDate: string;
    role: string;
    viewAll: string;
    exportCsv: string;
    printPdf: string;
    yes: string;
    no: string;
    thinking: string;
    returnToWorkShort: string;
  };
  dashboard: {
    heroBody: string;
    checkEligibility: string;
    applyForLeave: string;
    annualAvailable: string;
    sickAvailable: string;
    sickNote: string;
    pendingApprovals: string;
    reviewInbox: string;
    rtwPending: string;
    openRtw: string;
    recentCases: string;
    roadmapTitle: string;
    roadmapDesc: string;
    sampleNotifTitle: string;
    sampleNotifBody: string;
  };
  eligibility: {
    title: string;
    subtitle: string;
    runCheck: string;
    card1Title: string;
    card1Passed: string;
    card2Title: string;
    card3Title: string;
    card4Title: string;
    requested: string;
    projectedRemaining: string;
    weekendsExcluded: string;
    holidaysExcluded: string;
    leadTime: string;
    requiredShort: string;
    deptAbsence: string;
    workflow: string;
    steps: string;
    hrReview: string;
    supportingDoc: string;
    summaryReady: string;
    summaryConditions: string;
    summaryBlocked: string;
    noConflicts: string;
    noticeWarningPrefix: string;
  };
  apply: {
    title: string;
    subtitle: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    handoverLabel: string;
    docLabel: string;
    docPlaceholder: string;
    handoverNotesLabel: string;
    handoverNotesPlaceholder: string;
    submittedPrefix: string;
    submittedMiddle: string;
  };
  approvals: {
    title: string;
    subtitle: string;
    readOnlyHint: string;
    allCaughtUp: string;
    noPending: string;
    commentPlaceholder: string;
    returnWord: string;
    defaultApproveComment: string;
    defaultRejectComment: string;
    defaultInfoComment: string;
  };
  cases: {
    listTitle: string;
    selectPrompt: string;
    permanentLabel: string;
    timelineTitle: string;
    officialApprovalLetter: string;
    officialRejectionLetter: string;
    pdfReadyNote: string;
    noRecords: string;
    letterHeadingApproval: string;
    letterHeadingRejection: string;
    letterRef: string;
    letterDate: string;
    letterDear: string;
    letterBodyApproval: string;
    letterBodyRejection: string;
    letterEmpName: string;
    letterDept: string;
    letterCategory: string;
    letterPeriod: string;
    letterDays: string;
    letterReturn: string;
    letterNotes: string;
    letterClosingApproval: string;
    letterClosingRejection: string;
    letterSincerely: string;
  };
  rtw: {
    title: string;
    subtitle: string;
    empty: string;
    actualReturn: string;
    notesPlaceholder: string;
    submitRtw: string;
    hrRemarksPlaceholder: string;
    verifyClose: string;
    defaultNotes: string;
    defaultHrNotes: string;
  };
  calendar: {
    title: string;
    holidaysTitle: string;
  };
  policies: {
    title: string;
    subtitle: string;
    editHint: string;
    notice: string;
    carryForward: string;
    minService: string;
    probation: string;
    workflowsTitle: string;
    slaLabel: string;
  };
  people: {
    title: string;
    recordsLabel: string;
    isolatedBadge: string;
  };
  reports: {
    title: string;
    subtitle: string;
    loading: string;
    activeEmployees: string;
    onLeaveToday: string;
    avgTurnaround: string;
    approvedDaysYtd: string;
    deptUtilization: string;
    staffWord: string;
    approvedDaysWord: string;
    absentTodayWord: string;
    categoryDist: string;
    appsWord: string;
    csvHeaders: string[];
  };
  ai: {
    title: string;
    subtitle: string;
    modePolicy: string;
    modeSimulator: string;
    modeHr: string;
    defaultPrompt: string;
    promptPlaceholder: string;
    askButton: string;
    responseHeader: string;
    restrictedMsg: string;
    disclaimerPolicy: string;
    disclaimerSimulator: string;
    disclaimerHr: string;
  };
  categories: Record<LeaveCategoryCode, { name: string; desc: string }>;
  roles: Record<UserRole, string>;
  statuses: Record<string, string>;
  workflowNames: Record<string, string>;
  workflowStepLabels: Record<string, string>;
  months: Record<string, string>;
  holidays: Record<string, string>;
  departments: Record<string, string>;
}

const EN: UiTranslations = {
  appName: 'LeaveFlow',
  loading: 'Loading LeaveFlow…',
  nav: {
    dashboard: 'Dashboard',
    eligibility: 'Eligibility Checker',
    apply: 'Apply for Leave',
    approvals: 'Approvals Inbox',
    cases: 'Case Files',
    rtw: 'Return to Work',
    calendar: 'Leave Calendar',
    policies: 'Policies & Workflows',
    people: 'Employees',
    reports: 'Reports & Analytics',
    audit: 'Audit Trail',
    ai: 'AI Assistant',
  },
  extras: {
    markAllRead: 'Mark all read',
    delegateStep: 'Delegate Step',
    reply: 'Reply',
    replyPlaceholder: 'Reply with requested clarification...',
    exportArchive: 'Export Archive',
    edit: 'Edit',
    save: 'Save',
    addHolidayPlaceholder: 'Holiday name...',
    brandingTitle: 'Official Letterhead & Branding',
    brandingOwnerHint: 'Switch to Organization Owner to update official branding.',
    letterheadPlaceholder: 'Letterhead title',
    refPrefixPlaceholder: 'Ref prefix (e.g. SDL-LV)',
    signatoryNamePlaceholder: 'Signatory name',
    signatoryTitlePlaceholder: 'Signatory title',
    balanceAdjTitle: 'HR Leave Balance Adjustment (Audited)',
    auditReasonPlaceholder: 'Audit reason (e.g. Carry-forward correction, authorized overtime TOIL)...',
    bulkImportBtn: 'Bulk CSV Import',
    bulkImportHint: 'Paste CSV rows: FirstName,LastName,Email,DeptCode,Title',
    workflowBuilderTitle: 'Create Approval Workflow',
    workflowNamePlaceholder: 'Workflow name (e.g. Finance Fast-Track)',
    addStepBtn: '+ Step',
    createWorkflowBtn: 'Create Workflow',
    auditTitle: 'Compliance & Audit Trail',
    auditSubtitle: 'Immutable operational history aligned with Kenya Data Protection Act, 2019.',
    auditRestricted: 'Audit trails are restricted to Organization Owners, HR Administrators, HR Managers, and Auditors.',
    eventsLabel: 'events',
    monthsUnit: 'mo',
    hoursUnit: 'hr',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
  },
  common: {
    submit: 'Submit Application',
    approve: 'Approve',
    reject: 'Reject',
    info: 'Info',
    requestInfo: 'Request Info',
    workingDays: 'Working Days',
    days: 'days',
    day: 'day',
    expectedReturn: 'Expected Return',
    available: 'Available',
    used: 'Used',
    pending: 'Pending',
    rolePreview: 'Switch Role',
    language: 'Language',
    apiLive: 'NestJS API Connected',
    localPreview: 'Shared Engine Mode',
    editionLabel: 'SAAS Edition • KE DPA Ready',
    globalReady: '21 Global Languages Supported',
    notifications: 'Notifications',
    close: 'Close',
    noNotifications: 'No notifications yet.',
    paid: 'Paid',
    unpaid: 'Unpaid',
    saved: 'Saved!',
    allowed: 'Allowed',
    blocked: 'Blocked',
    required: 'Required',
    optional: 'Optional',
    standard: 'Standard',
    readOnly: 'Read-only view',
    select: 'Select',
    startDate: 'Start Date',
    endDate: 'End Date',
    leaveCategory: 'Leave Category',
    department: 'Department',
    employee: 'Employee',
    status: 'Status',
    hireDate: 'Hire Date',
    role: 'Role',
    viewAll: 'View all',
    exportCsv: 'Export CSV',
    printPdf: 'Print / Export PDF Letter',
    yes: 'Yes',
    no: 'No',
    thinking: 'Thinking...',
    returnToWorkShort: 'RTW',
  },
  dashboard: {
    heroBody:
      'Check your eligibility before applying, track real-time approvals, access official leave letters, and keep every case file organized in one calm workspace.',
    checkEligibility: 'Check Eligibility',
    applyForLeave: 'Apply for Leave',
    annualAvailable: 'Annual Leave Available',
    sickAvailable: 'Sick Leave Available',
    sickNote: 'Med cert after 2 consecutive days',
    pendingApprovals: 'Pending Approvals',
    reviewInbox: 'Review inbox →',
    rtwPending: 'Return-to-Work Pending',
    openRtw: 'Open RTW tracker →',
    recentCases: 'Recent Leave Case Files',
    roadmapTitle: 'Active Global Language Roadmap',
    roadmapDesc: 'All 21 global languages active (including RTL for Arabic, Egyptian Arabic & Urdu):',
    sampleNotifTitle: 'Action Required',
    sampleNotifBody: 'Please review pending leave updates in your workspace.',
  },
  eligibility: {
    title: 'Employee Leave Eligibility Checker',
    subtitle: 'Evaluates 4 distinct dimensions: Eligibility, Available Balance, Scheduling Availability, and Final Approval Requirements.',
    runCheck: 'Run Policy Check',
    card1Title: '1. Policy Eligibility',
    card1Passed: 'Length of service, probation status, employment type, and date-overlap checks all passed.',
    card2Title: '2. Available Balance',
    card3Title: '3. Scheduling Availability',
    card4Title: '4. Approval & Document Requirements',
    requested: 'Requested',
    projectedRemaining: 'Projected remaining',
    weekendsExcluded: 'Weekends excluded',
    holidaysExcluded: 'Public holidays excluded',
    leadTime: 'Lead time',
    requiredShort: 'required',
    deptAbsence: 'Dept absence',
    workflow: 'Workflow',
    steps: 'step(s)',
    hrReview: 'HR Review',
    supportingDoc: 'Supporting Doc',
    summaryReady: 'Eligible and ready to submit. Your request will route smoothly through the configured approval workflow.',
    summaryConditions: 'Eligible to submit with conditions: review scheduling notices and any required supporting documents.',
    summaryBlocked: 'Application cannot be submitted until eligibility or balance constraints are resolved.',
    noConflicts: 'No scheduling or capacity conflicts detected.',
    noticeWarningPrefix: 'Minimum advance notice requirement not met.',
  },
  apply: {
    title: 'Submit Leave Application',
    subtitle: 'Validated directly against the authoritative policy engine before creating a permanent case file.',
    reasonLabel: 'Reason for Leave',
    reasonPlaceholder: 'Briefly share context for your manager...',
    handoverLabel: 'Handover Colleague',
    docLabel: 'Supporting Document Filename (Optional)',
    docPlaceholder: 'e.g. medical_certificate.pdf',
    handoverNotesLabel: 'Handover Notes',
    handoverNotesPlaceholder: 'Links to handover docs, pending tasks, escalation contact...',
    submittedPrefix: 'Application submitted:',
    submittedMiddle: 'working days. Routed to',
  },
  approvals: {
    title: 'Approvals Inbox',
    subtitle: 'Configurable sequential, parallel & conditional approval queues with escalation tracking.',
    readOnlyHint: 'Switch to David (Line Manager) or Grace (HR) to act.',
    allCaughtUp: 'All caught up!',
    noPending: 'No pending leave applications await review right now.',
    commentPlaceholder: 'Optional approval note or mandatory rejection reason...',
    returnWord: 'Return',
    defaultApproveComment: 'Approved per policy.',
    defaultRejectComment: 'Unable to approve requested dates due to staffing.',
    defaultInfoComment: 'Please provide additional details.',
  },
  cases: {
    listTitle: 'Permanent Leave Case Files',
    selectPrompt: 'Select a case file to inspect its permanent record.',
    permanentLabel: 'Permanent Digital Case File',
    timelineTitle: 'Chronological Audit Timeline',
    officialApprovalLetter: 'Official Approval Letter',
    officialRejectionLetter: 'Official Rejection Letter',
    pdfReadyNote: 'Playwright PDF-ready HTML template',
    noRecords: 'No records available.',
    letterHeadingApproval: 'OFFICIAL LEAVE APPROVAL LETTER',
    letterHeadingRejection: 'OFFICIAL LEAVE DECISION NOTICE',
    letterRef: 'Reference',
    letterDate: 'Date Issued',
    letterDear: 'Dear',
    letterBodyApproval: 'We are pleased to formally confirm that your leave application has been approved. Please disconnect and rest well.',
    letterBodyRejection: 'Following careful review under organizational leave policy, your leave application could not be approved at this time.',
    letterEmpName: 'Employee Name & ID',
    letterDept: 'Department',
    letterCategory: 'Leave Category',
    letterPeriod: 'Requested Period',
    letterDays: 'Working Days Charged',
    letterReturn: 'Expected Return Date',
    letterNotes: 'Decision Notes',
    letterClosingApproval: 'Upon completion of your leave, please submit your Return-to-Work confirmation inside LeaveFlow.',
    letterClosingRejection: 'You may test alternative dates using the LeaveFlow Eligibility Checker or contact HR for guidance.',
    letterSincerely: 'Sincerely,',
  },
  rtw: {
    title: 'Return-to-Work Management',
    subtitle: 'Confirm actual return dates, track early/late return exceptions, and complete HR verification before closing case files.',
    empty: 'No return-to-work records require attention.',
    actualReturn: 'Actual return',
    notesPlaceholder: 'Return notes (fit to resume, handover reclaimed)...',
    submitRtw: 'Submit RTW',
    hrRemarksPlaceholder: 'HR verification remarks...',
    verifyClose: 'Verify & Close Case',
    defaultNotes: 'Returned and ready.',
    defaultHrNotes: 'Verified and closed.',
  },
  calendar: {
    title: 'Team Leave Timeline',
    holidaysTitle: 'Kenya Public Holidays (2026)',
  },
  policies: {
    title: 'Leave Policies & Approval Workflows',
    subtitle: 'All 12 configurable leave categories aligned with Kenya Employment Act baseline.',
    editHint: 'Switch to HR Manager or Owner to edit',
    notice: 'Notice',
    carryForward: 'Carry-fwd',
    minService: 'Min service',
    probation: 'Probation',
    workflowsTitle: 'Configured Approval Workflows',
    slaLabel: 'SLA',
  },
  people: {
    title: 'Employees & Departments',
    recordsLabel: 'records',
    isolatedBadge: 'Multi-tenant isolated',
  },
  reports: {
    title: 'Reports & Workforce Analytics',
    subtitle: 'Utilization, turnaround times, category distribution, and departmental availability.',
    loading: 'Loading workforce analytics...',
    activeEmployees: 'Active Employees',
    onLeaveToday: 'On Leave Today',
    avgTurnaround: 'Avg Turnaround',
    approvedDaysYtd: 'Approved Days YTD',
    deptUtilization: 'Department Utilization',
    staffWord: 'staff',
    approvedDaysWord: 'approved days',
    absentTodayWord: 'absent today',
    categoryDist: 'Leave Category Distribution',
    appsWord: 'app(s)',
    csvHeaders: ['Department', 'Employees', 'Approved Days', 'Currently Absent', 'Absence Rate (%)'],
  },
  ai: {
    title: 'LeaveFlow AI Assistant',
    subtitle: 'Strictly assistive - grounded in your policy engine. Never replaces human approvers.',
    modePolicy: 'Policy Assistant',
    modeSimulator: 'Application Simulator',
    modeHr: 'HR Intelligence',
    defaultPrompt: 'What are the carry-forward and probation rules for Annual Leave?',
    promptPlaceholder: 'Ask about leave policies, simulate dates, or request authorized HR metrics...',
    askButton: 'Ask LeaveFlow AI',
    responseHeader: 'Grounded Response',
    restrictedMsg: 'You do not have permission to query organization-wide workforce analytics. Switch to Grace Wanjiku (HR Manager) or use the Policy Assistant.',
    disclaimerPolicy: 'Grounded in approved organizational policies. AI never alters balances or approves requests.',
    disclaimerSimulator: 'Explains authoritative LeaveFlow policy engine output; final approval requires human action.',
    disclaimerHr: 'Evidence-based insight derived from authorized LeaveFlow data. Human HR decisions remain authoritative.',
  },
  categories: {
    ANNUAL: { name: 'Annual Leave', desc: 'Statutory rest leave aligned with Kenya Employment Act (21 working days minimum). Accrues monthly at 1.75 days.' },
    SICK: { name: 'Sick Leave', desc: 'Paid medical recovery leave. Medical certificate required for absences exceeding 2 consecutive working days.' },
    MATERNITY: { name: 'Maternity Leave', desc: 'Three months (90 calendar days) fully paid maternity leave under the Kenya Employment Act.' },
    PATERNITY: { name: 'Paternity Leave', desc: 'Two weeks (14 calendar days) fully paid paternity leave upon birth of a child.' },
    COMPASSIONATE: { name: 'Compassionate Leave', desc: 'Paid leave for urgent family illness or serious personal circumstances.' },
    BEREAVEMENT: { name: 'Bereavement Leave', desc: 'Dedicated paid leave upon loss of an immediate family member.' },
    UNPAID: { name: 'Unpaid Leave', desc: 'Approved absence without pay subject to department capacity and HR sign-off.' },
    STUDY: { name: 'Study Leave', desc: 'Paid leave for approved examinations and professional certification programs.' },
    EMERGENCY: { name: 'Emergency Leave', desc: 'Short-notice leave for unforeseen urgent incidents affecting safety or home.' },
    MARRIAGE: { name: 'Marriage Leave', desc: 'Paid celebratory leave for an employee’s legal wedding ceremony.' },
    ADOPTION: { name: 'Adoption Leave', desc: 'Pre-adoptive placement leave aligned with statutory protections.' },
    TOIL: { name: 'Time Off in Lieu', desc: 'Compensatory rest days earned from authorized weekend or public holiday work.' },
  },
  roles: {
    PLATFORM_SUPER_ADMIN: 'Platform Super Administrator',
    ORGANIZATION_OWNER: 'Organization Owner',
    HR_ADMIN: 'HR Administrator',
    HR_MANAGER: 'HR Manager',
    DIRECTOR: 'Director',
    DEPARTMENT_HEAD: 'Department Head',
    LINE_MANAGER: 'Line Manager',
    EMPLOYEE: 'Employee',
    AUDITOR: 'Auditor',
  },
  statuses: {
    DRAFT: 'Draft',
    SUBMITTED: 'Submitted',
    IN_REVIEW: 'In Review',
    INFO_REQUESTED: 'Info Requested',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    CANCELLED: 'Cancelled',
    IN_PROGRESS: 'In Progress',
    RTW_PENDING: 'RTW Pending',
    COMPLETED: 'Completed',
    PENDING: 'Pending',
    WAITING: 'Waiting',
    VERIFIED: 'Verified',
    PENDING_SUBMISSION: 'Pending Submission',
    ADJUSTMENT_REQUIRED: 'Adjustment Required',
    ACTIVE: 'Active',
    PROBATION: 'Probation',
    SUSPENDED: 'Suspended',
    TERMINATED: 'Terminated',
    READY_TO_SUBMIT: 'Ready to Submit',
    ELIGIBLE_WITH_CONDITIONS: 'Eligible with Conditions',
    BLOCKED: 'Blocked',
    ON_TIME: 'On Time',
    EARLY_RETURN: 'Early Return',
    LATE_RETURN: 'Late Return',
    SEQUENTIAL: 'Sequential',
    CONDITIONAL: 'Conditional',
    SINGLE: 'Single',
    PARALLEL: 'Parallel',
  },
  workflowNames: {
    'Standard Sequential Approval': 'Standard Sequential Approval',
    'Extended & Statutory Leave Workflow': 'Extended & Statutory Leave Workflow',
  },
  workflowStepLabels: {
    'Line Manager Review': 'Line Manager Review',
    'HR Verification': 'HR Verification',
    'HR Compliance Review': 'HR Compliance Review',
    'Executive Sign-Off': 'Executive Sign-Off',
    'HR Policy Review': 'HR Policy Review',
  },
  months: { Sep: 'Sep', Oct: 'Oct', Nov: 'Nov', Dec: 'Dec' },
  holidays: {
    "New Year's Day": "New Year's Day",
    'Idd-ul-Fitr (Tentative)': 'Idd-ul-Fitr (Tentative)',
    'Good Friday': 'Good Friday',
    'Easter Monday': 'Easter Monday',
    'Labour Day': 'Labour Day',
    'Madaraka Day': 'Madaraka Day',
    'Mazingira Day': 'Mazingira Day',
    'Mashujaa Day': 'Mashujaa Day',
    'Jamhuri Day': 'Jamhuri Day',
    'Christmas Day': 'Christmas Day',
    'Boxing Day': 'Boxing Day',
  },
  departments: {
    Engineering: 'Engineering',
    'People & Culture': 'People & Culture',
    Operations: 'Operations',
    'Finance & Compliance': 'Finance & Compliance',
  },
};

const SW: UiTranslations = {
  appName: 'LeaveFlow',
  loading: 'Inapakia LeaveFlow…',
  nav: {
    dashboard: 'Dashibodi',
    eligibility: 'Ukaguzi wa Ustahiki',
    apply: 'Omba Likizo',
    approvals: 'Uidhinishaji',
    cases: 'Majalada ya Likizo',
    rtw: 'Kurudi Kazini',
    calendar: 'Kalenda ya Likizo',
    policies: 'Sera na Taratibu',
    people: 'Wafanyakazi',
    reports: 'Ripoti na Takwimu',
    audit: 'Kumbukumbu za Ukaguzi',
    ai: 'Msaidizi wa AI',
  },
  extras: {
    markAllRead: 'Soma zote',
    delegateStep: 'Kaimu Hatua',
    reply: 'Jibu',
    replyPlaceholder: 'Jibu na ufafanuzi ulioombwa...',
    exportArchive: 'Pakua Jalada',
    edit: 'Hariri',
    save: 'Hifadhi',
    addHolidayPlaceholder: 'Jina la sikukuu...',
    brandingTitle: 'Kichwa Rasmi cha Barua na Nembo',
    brandingOwnerHint: 'Badili kwa Mmiliki wa Shirika ili kuhariri nembo rasmi.',
    letterheadPlaceholder: 'Kichwa cha barua',
    refPrefixPlaceholder: 'Kiambishi (mf. SDL-LV)',
    signatoryNamePlaceholder: 'Jina la mtia saini',
    signatoryTitlePlaceholder: 'Cheo cha mtia saini',
    balanceAdjTitle: 'Marekebisho ya Salio la Likizo (Yanakaguliwa)',
    auditReasonPlaceholder: 'Sababu ya ukaguzi (mf. marekebisho ya uhamisho wa siku)...',
    bulkImportBtn: 'Leta CSV kwa Wingi',
    bulkImportHint: 'Bandika safu za CSV: JinaLaKwanza,JinaLaMwisho,BaruaPepe,MsimboWaIdara,Cheo',
    workflowBuilderTitle: 'Unda Utaratibu wa Uidhinishaji',
    workflowNamePlaceholder: 'Jina la utaratibu',
    addStepBtn: '+ Hatua',
    createWorkflowBtn: 'Unda Utaratibu',
    auditTitle: 'Uzingatiaji na Kumbukumbu za Ukaguzi',
    auditSubtitle: 'Historia isiyobadilika kulingana na Sheria ya Ulinzi wa Data ya Kenya, 2019.',
    auditRestricted: 'Kumbukumbu za ukaguzi ni za Wamiliki, Wasimamizi wa HR, na Wakaguzi pekee.',
    eventsLabel: 'matukio',
    monthsUnit: 'mwezi',
    hoursUnit: 'saa',
    prevMonth: 'Mwezi uliopita',
    nextMonth: 'Mwezi ujao',
  },
  common: {
    submit: 'Wasilisha Ombi',
    approve: 'Idhinisha',
    reject: 'Kataa',
    info: 'Maelezo',
    requestInfo: 'Omba Maelezo',
    workingDays: 'Siku za Kazi',
    days: 'siku',
    day: 'siku',
    expectedReturn: 'Tarehe ya Kurudi',
    available: 'Zilizopo',
    used: 'Zimetumika',
    pending: 'Zinasubiri',
    rolePreview: 'Badili Jukumu',
    language: 'Lugha',
    apiLive: 'API ya NestJS Imeunganishwa',
    localPreview: 'Hali ya Injini ya Pamoja',
    editionLabel: 'Toleo la SAAS • Tayari kwa DPA ya Kenya',
    globalReady: 'Lugha 21 za Kimataifa Zinatumika',
    notifications: 'Arifa',
    close: 'Funga',
    noNotifications: 'Hakuna arifa bado.',
    paid: 'Ya Malipo',
    unpaid: 'Bila Malipo',
    saved: 'Imehifadhiwa!',
    allowed: 'Inaruhusiwa',
    blocked: 'Imezuiwa',
    required: 'Inahitajika',
    optional: 'Si lazima',
    standard: 'Ya Kawaida',
    readOnly: 'Hali ya kusoma pekee',
    select: 'Chagua',
    startDate: 'Tarehe ya Kuanza',
    endDate: 'Tarehe ya Kumaliza',
    leaveCategory: 'Aina ya Likizo',
    department: 'Idara',
    employee: 'Mfanyakazi',
    status: 'Hali',
    hireDate: 'Tarehe ya Kuajiriwa',
    role: 'Jukumu',
    viewAll: 'Ona zote',
    exportCsv: 'Pakua CSV',
    printPdf: 'Chapisha / Pakua Barua ya PDF',
    yes: 'Ndiyo',
    no: 'Hapana',
    thinking: 'Inafikiri...',
    returnToWorkShort: 'Kurudi',
  },
  dashboard: {
    heroBody:
      'Kagua ustahiki wako kabla ya kuomba, fuatilia uidhinishaji kwa wakati halisi, fikia barua rasmi za likizo, na hifadhi kila jalada kwa mpangilio mzuri.',
    checkEligibility: 'Kagua Ustahiki',
    applyForLeave: 'Omba Likizo',
    annualAvailable: 'Likizo ya Mwaka Iliyopo',
    sickAvailable: 'Likizo ya Ugonjwa Iliyopo',
    sickNote: 'Cheti cha daktari baada ya siku 2 mfululizo',
    pendingApprovals: 'Uidhinishaji Unaosubiri',
    reviewInbox: 'Fungua kisanduku →',
    rtwPending: 'Fomu za Kurudi Zinasubiri',
    openRtw: 'Fungua ufuatiliaji →',
    recentCases: 'Majalada ya Likizo ya Hivi Karibuni',
    roadmapTitle: 'Mpango wa Lugha za Kimataifa',
    roadmapDesc: 'Lugha 4 zinatumika sasa (na RTL), 17 zaidi zimepangwa kwenye mfumo mmoja:',
    sampleNotifTitle: 'Hatua Inahitajika',
    sampleNotifBody: 'Tafadhali kagua masasisho ya likizo yanayosubiri.',
  },
  eligibility: {
    title: 'Ukaguzi wa Ustahiki wa Likizo',
    subtitle: 'Hukagua vipengele 4 tofauti: Ustahiki wa Sera, Salio Lililopo, Upatikanaji wa Ratiba, na Mahitaji ya Uidhinishaji.',
    runCheck: 'Fanya Ukaguzi wa Sera',
    card1Title: '1. Ustahiki wa Sera',
    card1Passed: 'Muda wa kazi, hali ya majaribio, aina ya ajira, na ukaguzi wa tarehe vyote vimefaulu.',
    card2Title: '2. Salio Lililopo',
    card3Title: '3. Upatikanaji wa Ratiba',
    card4Title: '4. Mahitaji ya Uidhinishaji na Nyaraka',
    requested: 'Zilizoombwa',
    projectedRemaining: 'Salio linalotarajiwa',
    weekendsExcluded: 'Wikendi zimetolewa',
    holidaysExcluded: 'Sikukuu za taifa zimetolewa',
    leadTime: 'Muda wa taarifa',
    requiredShort: 'inayotakiwa',
    deptAbsence: 'Kutokuwepo idarani',
    workflow: 'Utaratibu',
    steps: 'hatua',
    hrReview: 'Mapitio ya HR',
    supportingDoc: 'Hati ya Uthibitisho',
    summaryReady: 'Unastahiki na uko tayari kuwasilisha. Ombi litapitia hatua za uidhinishaji zilizowekwa.',
    summaryConditions: 'Unastahiki kuwasilisha kwa masharti: kagua ilani za ratiba na nyaraka zinazohitajika.',
    summaryBlocked: 'Ombi haliwezi kuwasilishwa hadi vikwazo vya ustahiki au salio vitatuliwe.',
    noConflicts: 'Hakuna migongano ya ratiba au uwezo wa timu iliyogunduliwa.',
    noticeWarningPrefix: 'Muda wa chini wa taarifa haujafikiwa.',
  },
  apply: {
    title: 'Wasilisha Ombi la Likizo',
    subtitle: 'Linathibitishwa moja kwa moja na injini ya sera kabla ya kuunda jalada la kudumu.',
    reasonLabel: 'Sababu ya Likizo',
    reasonPlaceholder: 'Eleza kwa ufupi muktadha kwa meneja wako...',
    handoverLabel: 'Mfanyakazi wa Kukabidhi Kazi',
    docLabel: 'Jina la Hati ya Uthibitisho (Si lazima)',
    docPlaceholder: 'mf. cheti_cha_daktari.pdf',
    handoverNotesLabel: 'Maelezo ya Makabidhiano',
    handoverNotesPlaceholder: 'Viungo vya nyaraka, kazi zinazoendelea, mawasiliano ya dharura...',
    submittedPrefix: 'Ombi limewasilishwa:',
    submittedMiddle: 'siku za kazi. Limetumwa kwa',
  },
  approvals: {
    title: 'Kisanduku cha Uidhinishaji',
    subtitle: 'Foleni za uidhinishaji wa mfuatano, sambamba na masharti pamoja na ufuatiliaji wa ucheleweshaji.',
    readOnlyHint: 'Badili kwa David (Meneja) au Grace (HR) ili kuchukua hatua.',
    allCaughtUp: 'Kila kitu kimekamilika!',
    noPending: 'Hakuna maombi ya likizo yanayosubiri mapitio kwa sasa.',
    commentPlaceholder: 'Maelezo ya hiari ya uidhinishaji au sababu ya lazima ya kukataa...',
    returnWord: 'Kurudi',
    defaultApproveComment: 'Imeidhinishwa kulingana na sera.',
    defaultRejectComment: 'Haiwezekani kuidhinisha tarehe zilizoombwa kutokana na upungufu wa wafanyakazi.',
    defaultInfoComment: 'Tafadhali toa maelezo ya ziada.',
  },
  cases: {
    listTitle: 'Majalada ya Kudumu ya Likizo',
    selectPrompt: 'Chagua jalada ili kuona kumbukumbu zake za kudumu.',
    permanentLabel: 'Jalada la Kudumu la Kidijitali',
    timelineTitle: 'Mtiririko wa Kihistoria na Ukaguzi',
    officialApprovalLetter: 'Barua Rasmi ya Uidhinishaji',
    officialRejectionLetter: 'Barua Rasmi ya Kukataliwa',
    pdfReadyNote: 'Kiolezo cha HTML kilicho tayari kwa PDF ya Playwright',
    noRecords: 'Hakuna kumbukumbu zilizopo.',
    letterHeadingApproval: 'BARUA RASMI YA UIDHINISHAJI WA LIKIZO',
    letterHeadingRejection: 'ILANI RASMI YA UAMUZI WA LIKIZO',
    letterRef: 'Kumbukumbu',
    letterDate: 'Tarehe ya Kutolewa',
    letterDear: 'Mpendwa',
    letterBodyApproval: 'Tunafurahi kuthibitisha rasmi kuwa ombi lako la likizo limeidhinishwa. Tafadhali pumzika vizuri.',
    letterBodyRejection: 'Baada ya mapitio ya sera ya shirika, tunasikitika kuwa ombi lako la likizo halikuweza kuidhinishwa kwa sasa.',
    letterEmpName: 'Jina na Namba ya Mfanyakazi',
    letterDept: 'Idara',
    letterCategory: 'Aina ya Likizo',
    letterPeriod: 'Kipindi Kilichoombwa',
    letterDays: 'Siku za Kazi',
    letterReturn: 'Tarehe Inayotarajiwa ya Kurudi',
    letterNotes: 'Maelezo ya Uamuzi',
    letterClosingApproval: 'Baada ya kumaliza likizo, tafadhali wasilisha uthibitisho wa kurudi kazini ndani ya LeaveFlow.',
    letterClosingRejection: 'Unaweza kujaribu tarehe nyingine kwenye Ukaguzi wa Ustahiki au kuwasiliana na HR.',
    letterSincerely: 'Wako mwaminifu,',
  },
  rtw: {
    title: 'Usimamizi wa Kurudi Kazini',
    subtitle: 'Thibitisha tarehe halisi ya kurudi, fuatilia kurudi mapema au kuchelewa, na kamilisha uthibitisho wa HR.',
    empty: 'Hakuna kumbukumbu za kurudi kazini zinazohitaji hatua.',
    actualReturn: 'Tarehe halisi ya kurudi',
    notesPlaceholder: 'Maelezo ya kurudi (tayari kwa kazi, makabidhiano yamerejeshwa)...',
    submitRtw: 'Wasilisha Kurudi Kazini',
    hrRemarksPlaceholder: 'Maoni ya uthibitisho wa HR...',
    verifyClose: 'Thibitisha na Funga Jalada',
    defaultNotes: 'Nimerudi na niko tayari.',
    defaultHrNotes: 'Imethibitishwa na kufungwa.',
  },
  calendar: {
    title: 'Ratiba ya Likizo za Timu',
    holidaysTitle: 'Sikukuu za Taifa za Kenya (2026)',
  },
  policies: {
    title: 'Sera za Likizo na Taratibu za Uidhinishaji',
    subtitle: 'Aina zote 12 za likizo zinazoweza kusanidiwa kulingana na Sheria ya Ajira ya Kenya.',
    editHint: 'Badili kwa Meneja wa HR au Mmiliki ili kuhariri',
    notice: 'Taarifa',
    carryForward: 'Uhamisho',
    minService: 'Muda wa chini',
    probation: 'Majaribio',
    workflowsTitle: 'Taratibu za Uidhinishaji Zilizowekwa',
    slaLabel: 'Muda',
  },
  people: {
    title: 'Wafanyakazi na Idara',
    recordsLabel: 'kumbukumbu',
    isolatedBadge: 'Imetengwa kwa kila shirika',
  },
  reports: {
    title: 'Ripoti na Takwimu za Wafanyakazi',
    subtitle: 'Matumizi, muda wa kuidhinisha, mgawanyo wa aina za likizo, na upatikanaji wa idara.',
    loading: 'Inapakia takwimu za wafanyakazi...',
    activeEmployees: 'Wafanyakazi Wanaofanya Kazi',
    onLeaveToday: 'Walioko Likizoni Leo',
    avgTurnaround: 'Wastani wa Muda',
    approvedDaysYtd: 'Siku Zilizoidhinishwa Mwaka Huu',
    deptUtilization: 'Matumizi kwa Idara',
    staffWord: 'wafanyakazi',
    approvedDaysWord: 'siku zilizoidhinishwa',
    absentTodayWord: 'hawapo leo',
    categoryDist: 'Mgawanyo wa Aina za Likizo',
    appsWord: 'maombi',
    csvHeaders: ['Idara', 'Wafanyakazi', 'Siku Zilizoidhinishwa', 'Hawapo Leo', 'Kiwango (%)'],
  },
  ai: {
    title: 'Msaidizi wa AI wa LeaveFlow',
    subtitle: 'Ni msaidizi pekee - hutegemea injini ya sera. Hachukui nafasi ya waidhinishaji.',
    modePolicy: 'Msaidizi wa Sera',
    modeSimulator: 'Kifani cha Ombi',
    modeHr: 'Uchambuzi wa HR',
    defaultPrompt: 'Ni zipi sheria za uhamisho wa siku na majaribio kwa Likizo ya Mwaka?',
    promptPlaceholder: 'Uliza kuhusu sera za likizo, jaribu tarehe, au omba takwimu za HR zilizoidhinishwa...',
    askButton: 'Uliza LeaveFlow AI',
    responseHeader: 'Jibu Linalotokana na Sera',
    restrictedMsg: 'Huna ruhusa ya kuona takwimu za shirika zima. Badili kwa Grace Wanjiku (Meneja wa HR) au tumia Msaidizi wa Sera.',
    disclaimerPolicy: 'Kulingana na sera zilizoidhinishwa za shirika. AI haibadilishi salio wala kuidhinisha maombi.',
    disclaimerSimulator: 'Hueleza matokeo ya injini ya sera ya LeaveFlow; uamuzi wa mwisho ni wa binadamu.',
    disclaimerHr: 'Uchambuzi unaotokana na data iliyoidhinishwa ya LeaveFlow. Maamuzi ya HR yanabaki kuwa ya mwisho.',
  },
  categories: {
    ANNUAL: { name: 'Likizo ya Mwaka', desc: 'Likizo ya mapumziko kulingana na Sheria ya Ajira ya Kenya (angalau siku 21 za kazi). Hukusanyika 1.75 kwa mwezi.' },
    SICK: { name: 'Likizo ya Ugonjwa', desc: 'Likizo ya matibabu yenye malipo. Cheti cha daktari kinahitajika baada ya siku 2 mfululizo.' },
    MATERNITY: { name: 'Likizo ya Uzazi (Mama)', desc: 'Miezi mitatu (siku 90) yenye malipo kamili kulingana na Sheria ya Ajira ya Kenya.' },
    PATERNITY: { name: 'Likizo ya Uzazi (Baba)', desc: 'Wiki mbili (siku 14) yenye malipo kamili mtoto anapozaliwa.' },
    COMPASSIONATE: { name: 'Likizo ya Huruma', desc: 'Likizo yenye malipo kwa dharura za ugonjwa wa familia au masuala mazito ya kibinafsi.' },
    BEREAVEMENT: { name: 'Likizo ya Msiba', desc: 'Likizo maalum yenye malipo kwa kufiwa na mwanafamilia wa karibu.' },
    UNPAID: { name: 'Likizo Bila Malipo', desc: 'Kutokuwepo kazini bila malipo kwa idhini ya idara na HR.' },
    STUDY: { name: 'Likizo ya Masomo', desc: 'Likizo yenye malipo kwa mitihani na vyeti vilivyoidhinishwa.' },
    EMERGENCY: { name: 'Likizo ya Dharura', desc: 'Likizo ya taarifa fupi kwa matukio yasiyotarajiwa ya usalama au nyumbani.' },
    MARRIAGE: { name: 'Likizo ya Ndoa', desc: 'Likizo yenye malipo kwa sherehe rasmi ya harusi ya mfanyakazi.' },
    ADOPTION: { name: 'Likizo ya Kuasili', desc: 'Likizo ya malezi ya awali ya mtoto wa kuasili kulingana na sheria.' },
    TOIL: { name: 'Muda wa Fidia', desc: 'Siku za mapumziko zinazotokana na kufanya kazi wikendi au sikukuu za taifa.' },
  },
  roles: {
    PLATFORM_SUPER_ADMIN: 'Msimamizi Mkuu wa Jukwaa',
    ORGANIZATION_OWNER: 'Mmiliki wa Shirika',
    HR_ADMIN: 'Msimamizi wa HR',
    HR_MANAGER: 'Meneja wa HR',
    DIRECTOR: 'Mkurugenzi',
    DEPARTMENT_HEAD: 'Mkuu wa Idara',
    LINE_MANAGER: 'Meneja wa Timu',
    EMPLOYEE: 'Mfanyakazi',
    AUDITOR: 'Mkaguzi',
  },
  statuses: {
    DRAFT: 'Rasimu',
    SUBMITTED: 'Imewasilishwa',
    IN_REVIEW: 'Inakaguliwa',
    INFO_REQUESTED: 'Maelezo Yameombwa',
    APPROVED: 'Imeidhinishwa',
    REJECTED: 'Imekataliwa',
    CANCELLED: 'Imeghairiwa',
    IN_PROGRESS: 'Inaendelea',
    RTW_PENDING: 'Kurudi Kunasubiri',
    COMPLETED: 'Imekamilika',
    PENDING: 'Inasubiri',
    WAITING: 'Inangoja',
    VERIFIED: 'Imethibitishwa',
    PENDING_SUBMISSION: 'Inasubiri Kuwasilishwa',
    ADJUSTMENT_REQUIRED: 'Marekebisho Yanahitajika',
    ACTIVE: 'Kazini',
    PROBATION: 'Majaribio',
    SUSPENDED: 'Amesimamishwa',
    TERMINATED: 'Amesitishwa',
    READY_TO_SUBMIT: 'Tayari Kuwasilishwa',
    ELIGIBLE_WITH_CONDITIONS: 'Unastahiki kwa Masharti',
    BLOCKED: 'Imezuiwa',
    ON_TIME: 'Kwa Wakati',
    EARLY_RETURN: 'Amerudi Mapema',
    LATE_RETURN: 'Amechelewa Kurudi',
    SEQUENTIAL: 'Ya Mfuatano',
    CONDITIONAL: 'Ya Masharti',
    SINGLE: 'Moja',
    PARALLEL: 'Sambamba',
  },
  workflowNames: {
    'Standard Sequential Approval': 'Uidhinishaji wa Kawaida wa Mfuatano',
    'Extended & Statutory Leave Workflow': 'Utaratibu wa Likizo Ndefu na za Kisheria',
  },
  workflowStepLabels: {
    'Line Manager Review': 'Mapitio ya Meneja wa Timu',
    'HR Verification': 'Uthibitisho wa HR',
    'HR Compliance Review': 'Mapitio ya Uzingatiaji wa HR',
    'Executive Sign-Off': 'Idhini ya Uongozi Mkuu',
    'HR Policy Review': 'Mapitio ya Sera ya HR',
  },
  months: { Sep: 'Sep', Oct: 'Okt', Nov: 'Nov', Dec: 'Des' },
  holidays: {
    "New Year's Day": 'Sikukuu ya Mwaka Mpya',
    'Idd-ul-Fitr (Tentative)': 'Idd-ul-Fitr (Makadirio)',
    'Good Friday': 'Ijumaa Kuu',
    'Easter Monday': 'Jumatatu ya Pasaka',
    'Labour Day': 'Sikukuu ya Wafanyakazi',
    'Madaraka Day': 'Siku ya Madaraka',
    'Mazingira Day': 'Siku ya Mazingira',
    'Mashujaa Day': 'Siku ya Mashujaa',
    'Jamhuri Day': 'Siku ya Jamhuri',
    'Christmas Day': 'Krismasi',
    'Boxing Day': 'Siku ya Zawadi',
  },
  departments: {
    Engineering: 'Uhandisi',
    'People & Culture': 'Watu na Utamaduni',
    Operations: 'Operesheni',
    'Finance & Compliance': 'Fedha na Uzingatiaji',
  },
};

const FR: UiTranslations = {
  appName: 'LeaveFlow',
  loading: 'Chargement de LeaveFlow…',
  nav: {
    dashboard: 'Tableau de bord',
    eligibility: 'Vérifier l’éligibilité',
    apply: 'Demander un congé',
    approvals: 'Approbations',
    cases: 'Dossiers de congé',
    rtw: 'Retour au travail',
    calendar: 'Calendrier',
    policies: 'Politiques & Flux',
    people: 'Employés',
    reports: 'Rapports & Analyses',
    audit: 'Journal d’audit',
    ai: 'Assistant IA',
  },
  extras: {
    markAllRead: 'Tout marquer lu',
    delegateStep: 'Déléguer l’étape',
    reply: 'Répondre',
    replyPlaceholder: 'Répondez avec les précisions demandées...',
    exportArchive: 'Exporter l’archive',
    edit: 'Modifier',
    save: 'Enregistrer',
    addHolidayPlaceholder: 'Nom du jour férié...',
    brandingTitle: 'En-tête officiel et identité',
    brandingOwnerHint: 'Passez au Propriétaire pour modifier l’identité officielle.',
    letterheadPlaceholder: 'Titre de l’en-tête',
    refPrefixPlaceholder: 'Préfixe (ex. SDL-LV)',
    signatoryNamePlaceholder: 'Nom du signataire',
    signatoryTitlePlaceholder: 'Titre du signataire',
    balanceAdjTitle: 'Ajustement de solde RH (Audité)',
    auditReasonPlaceholder: 'Motif d’audit (ex. correction de report)...',
    bulkImportBtn: 'Import CSV en masse',
    bulkImportHint: 'Collez des lignes CSV : Prénom,Nom,Email,CodeDépt,Poste',
    workflowBuilderTitle: 'Créer un flux d’approbation',
    workflowNamePlaceholder: 'Nom du flux',
    addStepBtn: '+ Étape',
    createWorkflowBtn: 'Créer le flux',
    auditTitle: 'Conformité et journal d’audit',
    auditSubtitle: 'Historique immuable conforme à la loi kenyane sur la protection des données (2019).',
    auditRestricted: 'Le journal d’audit est réservé aux Propriétaires, RH et Auditeurs.',
    eventsLabel: 'événements',
    monthsUnit: 'mois',
    hoursUnit: 'h',
    prevMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
  },
  common: {
    submit: 'Soumettre la demande',
    approve: 'Approuver',
    reject: 'Refuser',
    info: 'Infos',
    requestInfo: 'Demander des infos',
    workingDays: 'Jours ouvrés',
    days: 'jours',
    day: 'jour',
    expectedReturn: 'Retour prévu',
    available: 'Disponibles',
    used: 'Utilisés',
    pending: 'En attente',
    rolePreview: 'Changer de rôle',
    language: 'Langue',
    apiLive: 'API NestJS connectée',
    localPreview: 'Mode moteur partagé',
    editionLabel: 'Édition SAAS • Conforme DPA Kenya',
    globalReady: '21 langues mondiales prises en charge',
    notifications: 'Notifications',
    close: 'Fermer',
    noNotifications: 'Aucune notification.',
    paid: 'Payé',
    unpaid: 'Sans solde',
    saved: 'Enregistré !',
    allowed: 'Autorisé',
    blocked: 'Bloqué',
    required: 'Requis',
    optional: 'Optionnel',
    standard: 'Standard',
    readOnly: 'Lecture seule',
    select: 'Choisir',
    startDate: 'Date de début',
    endDate: 'Date de fin',
    leaveCategory: 'Type de congé',
    department: 'Département',
    employee: 'Employé',
    status: 'Statut',
    hireDate: 'Date d’embauche',
    role: 'Rôle',
    viewAll: 'Tout voir',
    exportCsv: 'Exporter CSV',
    printPdf: 'Imprimer / Exporter PDF',
    yes: 'Oui',
    no: 'Non',
    thinking: 'Analyse...',
    returnToWorkShort: 'Retour',
  },
  dashboard: {
    heroBody:
      'Vérifiez votre éligibilité avant de postuler, suivez les validations en temps réel, accédez à vos lettres officielles et conservez chaque dossier dans un espace serein.',
    checkEligibility: 'Vérifier l’éligibilité',
    applyForLeave: 'Demander un congé',
    annualAvailable: 'Congé annuel disponible',
    sickAvailable: 'Congé maladie disponible',
    sickNote: 'Certificat médical après 2 jours consécutifs',
    pendingApprovals: 'Approbations en attente',
    reviewInbox: 'Voir la boîte →',
    rtwPending: 'Retours en attente',
    openRtw: 'Ouvrir le suivi →',
    recentCases: 'Dossiers de congé récents',
    roadmapTitle: 'Feuille de route multilingue',
    roadmapDesc: '4 langues actives aujourd’hui (avec RTL), 17 autres prévues dans l’architecture partagée :',
    sampleNotifTitle: 'Action requise',
    sampleNotifBody: 'Veuillez consulter les demandes en attente.',
  },
  eligibility: {
    title: 'Vérificateur d’éligibilité aux congés',
    subtitle: 'Évalue 4 dimensions distinctes : Éligibilité, Solde disponible, Disponibilité d’équipe et Approbations requises.',
    runCheck: 'Lancer la vérification',
    card1Title: '1. Éligibilité politique',
    card1Passed: 'Ancienneté, période d’essai, type de contrat et chevauchements validés.',
    card2Title: '2. Solde disponible',
    card3Title: '3. Disponibilité de planification',
    card4Title: '4. Approbation et documents',
    requested: 'Demandés',
    projectedRemaining: 'Solde projeté',
    weekendsExcluded: 'Week-ends exclus',
    holidaysExcluded: 'Jours fériés exclus',
    leadTime: 'Préavis',
    requiredShort: 'requis',
    deptAbsence: 'Absence du département',
    workflow: 'Flux',
    steps: 'étape(s)',
    hrReview: 'Revue RH',
    supportingDoc: 'Justificatif',
    summaryReady: 'Éligible et prêt à soumettre via le flux d’approbation configuré.',
    summaryConditions: 'Éligible sous conditions : vérifiez les alertes de planning et justificatifs.',
    summaryBlocked: 'La demande est bloquée tant que les contraintes ne sont pas résolues.',
    noConflicts: 'Aucun conflit de planning ou de capacité détecté.',
    noticeWarningPrefix: 'Délai de préavis minimal non respecté.',
  },
  apply: {
    title: 'Soumettre une demande de congé',
    subtitle: 'Validée par le moteur de règles officiel avant la création du dossier permanent.',
    reasonLabel: 'Motif du congé',
    reasonPlaceholder: 'Expliquez brièvement votre demande à votre manager...',
    handoverLabel: 'Collègue de relai',
    docLabel: 'Nom du justificatif (Optionnel)',
    docPlaceholder: 'ex. certificat_medical.pdf',
    handoverNotesLabel: 'Notes de passation',
    handoverNotesPlaceholder: 'Liens de passation, tâches en cours, contact d’escalade...',
    submittedPrefix: 'Demande soumise :',
    submittedMiddle: 'jours ouvrés. Transmise à',
  },
  approvals: {
    title: 'Boîte d’approbations',
    subtitle: 'Files séquentielles, parallèles et conditionnelles avec suivi des délais.',
    readOnlyHint: 'Passez à David (Manager) ou Grace (RH) pour décider.',
    allCaughtUp: 'Tout est à jour !',
    noPending: 'Aucune demande de congé en attente pour le moment.',
    commentPlaceholder: 'Commentaire optionnel ou motif de refus obligatoire...',
    returnWord: 'Retour',
    defaultApproveComment: 'Approuvé conformément à la politique.',
    defaultRejectComment: 'Impossible d’approuver ces dates pour raisons de capacité.',
    defaultInfoComment: 'Merci de fournir des précisions supplémentaires.',
  },
  cases: {
    listTitle: 'Dossiers permanents',
    selectPrompt: 'Sélectionnez un dossier pour consulter son historique.',
    permanentLabel: 'Dossier numérique permanent',
    timelineTitle: 'Historique chronologique d’audit',
    officialApprovalLetter: 'Lettre officielle d’approbation',
    officialRejectionLetter: 'Lettre officielle de refus',
    pdfReadyNote: 'Modèle HTML prêt pour PDF Playwright',
    noRecords: 'Aucun dossier.',
    letterHeadingApproval: 'LETTRE OFFICIELLE D’APPROBATION DE CONGÉ',
    letterHeadingRejection: 'AVIS OFFICIEL DE DÉCISION DE CONGÉ',
    letterRef: 'Référence',
    letterDate: 'Date d’émission',
    letterDear: 'Bonjour',
    letterBodyApproval: 'Nous confirmons officiellement que votre demande de congé a été approuvée. Reposez-vous bien.',
    letterBodyRejection: 'Après examen selon la politique interne, votre demande ne peut être approuvée pour le moment.',
    letterEmpName: 'Employé et matricule',
    letterDept: 'Département',
    letterCategory: 'Type de congé',
    letterPeriod: 'Période demandée',
    letterDays: 'Jours ouvrés décomptés',
    letterReturn: 'Date de retour prévue',
    letterNotes: 'Observations',
    letterClosingApproval: 'À votre retour, veuillez soumettre votre confirmation de reprise dans LeaveFlow.',
    letterClosingRejection: 'Vous pouvez tester d’autres dates dans le vérificateur d’éligibilité ou contacter les RH.',
    letterSincerely: 'Cordialement,',
  },
  rtw: {
    title: 'Gestion du retour au travail',
    subtitle: 'Confirmez la date réelle de retour, suivez les exceptions et validez par les RH avant clôture.',
    empty: 'Aucun retour au travail à traiter.',
    actualReturn: 'Retour réel',
    notesPlaceholder: 'Notes de reprise (apte, passation récupérée)...',
    submitRtw: 'Valider le retour',
    hrRemarksPlaceholder: 'Remarques RH...',
    verifyClose: 'Vérifier et clôturer',
    defaultNotes: 'De retour et prêt.',
    defaultHrNotes: 'Vérifié et clôturé.',
  },
  calendar: {
    title: 'Calendrier des absences d’équipe',
    holidaysTitle: 'Jours fériés du Kenya (2026)',
  },
  policies: {
    title: 'Politiques de congé et flux d’approbation',
    subtitle: 'Les 12 catégories configurables alignées sur la loi du travail du Kenya.',
    editHint: 'Passez au rôle RH ou Propriétaire pour modifier',
    notice: 'Préavis',
    carryForward: 'Report',
    minService: 'Ancienneté min',
    probation: 'Essai',
    workflowsTitle: 'Flux d’approbation configurés',
    slaLabel: 'SLA',
  },
  people: {
    title: 'Employés et départements',
    recordsLabel: 'dossiers',
    isolatedBadge: 'Isolation multi-locataire',
  },
  reports: {
    title: 'Rapports et analyses RH',
    subtitle: 'Utilisation, délais de validation, répartition par type et disponibilité.',
    loading: 'Chargement des analyses...',
    activeEmployees: 'Employés actifs',
    onLeaveToday: 'En congé aujourd’hui',
    avgTurnaround: 'Délai moyen',
    approvedDaysYtd: 'Jours approuvés (année)',
    deptUtilization: 'Utilisation par département',
    staffWord: 'employés',
    approvedDaysWord: 'jours approuvés',
    absentTodayWord: 'absent(s) aujourd’hui',
    categoryDist: 'Répartition par catégorie',
    appsWord: 'demande(s)',
    csvHeaders: ['Département', 'Employés', 'Jours approuvés', 'Absents aujourd’hui', 'Taux (%)'],
  },
  ai: {
    title: 'Assistant IA LeaveFlow',
    subtitle: 'Strictement consultatif - fondé sur le moteur de règles. Ne remplace jamais les approbateurs humains.',
    modePolicy: 'Assistant Politiques',
    modeSimulator: 'Simulateur de demande',
    modeHr: 'Intelligence RH',
    defaultPrompt: 'Quelles sont les règles de report et de période d’essai pour le congé annuel ?',
    promptPlaceholder: 'Posez une question sur les politiques, simulez des dates ou demandez des métriques RH...',
    askButton: 'Interroger l’IA LeaveFlow',
    responseHeader: 'Réponse fondée sur les politiques',
    restrictedMsg: 'Accès refusé aux analyses globales. Passez à Grace Wanjiku (RH) ou utilisez l’Assistant Politiques.',
    disclaimerPolicy: 'Basé sur les politiques approuvées. L’IA ne modifie jamais les soldes ni n’approuve les demandes.',
    disclaimerSimulator: 'Explique le résultat du moteur de règles LeaveFlow ; la décision finale reste humaine.',
    disclaimerHr: 'Synthèse issue des données autorisées de LeaveFlow. Les décisions RH restent souveraines.',
  },
  categories: {
    ANNUAL: { name: 'Congé annuel', desc: 'Congé légal de repos (minimum 21 jours ouvrés selon la loi du Kenya). Acquisition de 1,75 jour/mois.' },
    SICK: { name: 'Congé maladie', desc: 'Congé médical payé. Certificat requis au-delà de 2 jours ouvrés consécutifs.' },
    MATERNITY: { name: 'Congé maternité', desc: 'Trois mois (90 jours calendaires) intégralement rémunérés.' },
    PATERNITY: { name: 'Congé paternité', desc: 'Deux semaines (14 jours calendaires) rémunérées à la naissance.' },
    COMPASSIONATE: { name: 'Congé de compassion', desc: 'Congé payé pour maladie familiale urgente ou événement personnel grave.' },
    BEREAVEMENT: { name: 'Congé de deuil', desc: 'Congé dédié en cas de décès d’un proche.' },
    UNPAID: { name: 'Congé sans solde', desc: 'Absence approuvée non rémunérée sous réserve de capacité d’équipe.' },
    STUDY: { name: 'Congé d’études', desc: 'Congé payé pour examens et certifications approuvées.' },
    EMERGENCY: { name: 'Congé d’urgence', desc: 'Congé à court préavis pour incident urgent imprévu.' },
    MARRIAGE: { name: 'Congé mariage', desc: 'Congé payé pour le mariage légal de l’employé.' },
    ADOPTION: { name: 'Congé d’adoption', desc: 'Congé de placement pré-adoptif conformément à la loi.' },
    TOIL: { name: 'Repos compensateur', desc: 'Jours de repos acquis après travail autorisé le week-end ou jour férié.' },
  },
  roles: {
    PLATFORM_SUPER_ADMIN: 'Super administrateur',
    ORGANIZATION_OWNER: 'Propriétaire',
    HR_ADMIN: 'Administrateur RH',
    HR_MANAGER: 'Responsable RH',
    DIRECTOR: 'Directeur',
    DEPARTMENT_HEAD: 'Chef de département',
    LINE_MANAGER: 'Manager d’équipe',
    EMPLOYEE: 'Employé',
    AUDITOR: 'Auditeur',
  },
  statuses: {
    DRAFT: 'Brouillon',
    SUBMITTED: 'Soumise',
    IN_REVIEW: 'En cours d’examen',
    INFO_REQUESTED: 'Infos demandées',
    APPROVED: 'Approuvée',
    REJECTED: 'Refusée',
    CANCELLED: 'Annulée',
    IN_PROGRESS: 'En cours',
    RTW_PENDING: 'Retour attendu',
    COMPLETED: 'Clôturée',
    PENDING: 'En attente',
    WAITING: 'En file',
    VERIFIED: 'Vérifié',
    PENDING_SUBMISSION: 'En attente d’envoi',
    ADJUSTMENT_REQUIRED: 'Ajustement requis',
    ACTIVE: 'Actif',
    PROBATION: 'Période d’essai',
    SUSPENDED: 'Suspendu',
    TERMINATED: 'Clôturé',
    READY_TO_SUBMIT: 'Prêt à soumettre',
    ELIGIBLE_WITH_CONDITIONS: 'Éligible sous conditions',
    BLOCKED: 'Bloqué',
    ON_TIME: 'À l’heure',
    EARLY_RETURN: 'Retour anticipé',
    LATE_RETURN: 'Retour tardif',
    SEQUENTIAL: 'Séquentiel',
    CONDITIONAL: 'Conditionnel',
    SINGLE: 'Simple',
    PARALLEL: 'Parallèle',
  },
  workflowNames: {
    'Standard Sequential Approval': 'Validation séquentielle standard',
    'Extended & Statutory Leave Workflow': 'Flux prolongé et légal',
  },
  workflowStepLabels: {
    'Line Manager Review': 'Revue du manager',
    'HR Verification': 'Vérification RH',
    'HR Compliance Review': 'Revue de conformité RH',
    'Executive Sign-Off': 'Signature de la direction',
    'HR Policy Review': 'Revue de politique RH',
  },
  months: { Sep: 'Sep', Oct: 'Oct', Nov: 'Nov', Dec: 'Déc' },
  holidays: {
    "New Year's Day": 'Jour de l’An',
    'Idd-ul-Fitr (Tentative)': 'Aïd el-Fitr (provisoire)',
    'Good Friday': 'Vendredi Saint',
    'Easter Monday': 'Lundi de Pâques',
    'Labour Day': 'Fête du Travail',
    'Madaraka Day': 'Journée Madaraka',
    'Mazingira Day': 'Journée Mazingira',
    'Mashujaa Day': 'Journée des Héros (Mashujaa)',
    'Jamhuri Day': 'Journée Jamhuri',
    'Christmas Day': 'Noël',
    'Boxing Day': 'Lendemain de Noël',
  },
  departments: {
    Engineering: 'Ingénierie',
    'People & Culture': 'Ressources Humaines',
    Operations: 'Opérations',
    'Finance & Compliance': 'Finance & Conformité',
  },
};

const AR: UiTranslations = {
  appName: 'LeaveFlow',
  loading: 'جارٍ تحميل LeaveFlow…',
  nav: {
    dashboard: 'لوحة التحكم',
    eligibility: 'فحص الأهلية',
    apply: 'طلب إجازة',
    approvals: 'صندوق الموافقات',
    cases: 'ملفات الإجازات',
    rtw: 'العودة للعمل',
    calendar: 'تقويم الإجازات',
    policies: 'السياسات وسير العمل',
    people: 'الموظفون',
    reports: 'التقارير والتحليلات',
    audit: 'سجل التدقيق',
    ai: 'المساعد الذكي',
  },
  extras: {
    markAllRead: 'تحديد الكل كمقروء',
    delegateStep: 'تفويض الخطوة',
    reply: 'رد',
    replyPlaceholder: 'أضف التوضيح المطلوب...',
    exportArchive: 'تصدير الأرشيف',
    edit: 'تعديل',
    save: 'حفظ',
    addHolidayPlaceholder: 'اسم العطلة...',
    brandingTitle: 'الترويسة الرسمية والهوية',
    brandingOwnerHint: 'انتقل إلى مالك المنظمة لتعديل الهوية الرسمية.',
    letterheadPlaceholder: 'عنوان الترويسة',
    refPrefixPlaceholder: 'البادئة المرجعية (مثال: SDL-LV)',
    signatoryNamePlaceholder: 'اسم الموقّع',
    signatoryTitlePlaceholder: 'المسمى الوظيفي للموقّع',
    balanceAdjTitle: 'تعديل رصيد الإجازة (مُدقّق)',
    auditReasonPlaceholder: 'سبب التدقيق (مثال: تصحيح رصيد مرحّل)...',
    bulkImportBtn: 'استيراد CSV جماعي',
    bulkImportHint: 'ألصق صفوف CSV: الاسم_الأول,الاسم_الأخير,البريد,رمز_القسم,المنصب',
    workflowBuilderTitle: 'إنشاء مسار موافقة',
    workflowNamePlaceholder: 'اسم المسار',
    addStepBtn: '+ خطوة',
    createWorkflowBtn: 'إنشاء المسار',
    auditTitle: 'الامتثال وسجل التدقيق',
    auditSubtitle: 'سجل تشغيلي غير قابل للتعديل متوافق مع قانون حماية البيانات الكيني 2019.',
    auditRestricted: 'سجل التدقيق مقتصر على مالكي المنظمة ومسؤولي الموارد البشرية والمدققين.',
    eventsLabel: 'أحداث',
    monthsUnit: 'شهر',
    hoursUnit: 'ساعة',
    prevMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
  },
  common: {
    submit: 'تقديم الطلب',
    approve: 'موافقة',
    reject: 'رفض',
    info: 'معلومات',
    requestInfo: 'طلب معلومات',
    workingDays: 'أيام العمل',
    days: 'أيام',
    day: 'يوم',
    expectedReturn: 'تاريخ العودة المتوقع',
    available: 'المتاح',
    used: 'المستخدم',
    pending: 'قيد الانتظار',
    rolePreview: 'تغيير الدور',
    language: 'اللغة',
    apiLive: 'واجهة NestJS متصلة',
    localPreview: 'وضع المحرك المشترك',
    editionLabel: 'نسخة SAAS • جاهز لقانون حماية البيانات في كينيا',
    globalReady: 'يدعم 21 لغة عالمية',
    notifications: 'الإشعارات',
    close: 'إغلاق',
    noNotifications: 'لا توجد إشعارات بعد.',
    paid: 'مدفوعة',
    unpaid: 'غير مدفوعة',
    saved: 'تم الحفظ!',
    allowed: 'مسموح',
    blocked: 'محظور',
    required: 'مطلوب',
    optional: 'اختياري',
    standard: 'قياسي',
    readOnly: 'عرض للقراءة فقط',
    select: 'اختر',
    startDate: 'تاريخ البداية',
    endDate: 'تاريخ النهاية',
    leaveCategory: 'فئة الإجازة',
    department: 'القسم',
    employee: 'الموظف',
    status: 'الحالة',
    hireDate: 'تاريخ التعيين',
    role: 'الدور',
    viewAll: 'عرض الكل',
    exportCsv: 'تصدير CSV',
    printPdf: 'طباعة / تصدير PDF',
    yes: 'نعم',
    no: 'لا',
    thinking: 'جارٍ التحليل...',
    returnToWorkShort: 'العودة',
  },
  dashboard: {
    heroBody:
      'تحقق من أهليتك قبل التقديم، وتابع الموافقات فورياً، واحصل على خطابات الإجازة الرسمية، واحتفظ بكل ملف في مساحة عمل هادئة ومنظمة.',
    checkEligibility: 'فحص الأهلية',
    applyForLeave: 'طلب إجازة',
    annualAvailable: 'رصيد الإجازة السنوية',
    sickAvailable: 'رصيد الإجازة المرضية',
    sickNote: 'شهادة طبية بعد يومين متتاليين',
    pendingApprovals: 'موافقات معلقة',
    reviewInbox: 'مراجعة الصندوق ←',
    rtwPending: 'تأكيدات العودة المعلقة',
    openRtw: 'فتح متابعة العودة ←',
    recentCases: 'أحدث ملفات الإجازات',
    roadmapTitle: 'خارطة اللغات العالمية',
    roadmapDesc: '4 لغات فعّالة اليوم (مع دعم RTL)، و17 لغة أخرى في البنية المشتركة:',
    sampleNotifTitle: 'إجراء مطلوب',
    sampleNotifBody: 'يرجى مراجعة التحديثات المعلقة.',
  },
  eligibility: {
    title: 'أداة فحص أهلية الإجازة',
    subtitle: 'تقيّم 4 أبعاد منفصلة: الأهلية، الرصيد المتاح، التوافر التشغيلي، ومتطلبات الموافقة.',
    runCheck: 'تشغيل فحص السياسة',
    card1Title: '1. الأهلية وفق السياسة',
    card1Passed: 'تم اجتياز شروط مدة الخدمة، فترة التجربة، نوع التوظيف، وعدم التعارض.',
    card2Title: '2. الرصيد المتاح',
    card3Title: '3. توافر الجدول والفريق',
    card4Title: '4. متطلبات الموافقة والمستندات',
    requested: 'المطلوب',
    projectedRemaining: 'الرصيد المتوقع بعد الطلب',
    weekendsExcluded: 'عطلات نهاية الأسبوع المستبعدة',
    holidaysExcluded: 'العطلات الرسمية المستبعدة',
    leadTime: 'مدة الإشعار المسبق',
    requiredShort: 'المطلوب',
    deptAbsence: 'نسبة غياب القسم',
    workflow: 'سير العمل',
    steps: 'خطوة',
    hrReview: 'مراجعة الموارد البشرية',
    supportingDoc: 'المستند الداعم',
    summaryReady: 'مؤهل وجاهز للتقديم عبر مسار الموافقات المعتمد.',
    summaryConditions: 'مؤهل مع شروط: راجع ملاحظات الجدول والمستندات المطلوبة.',
    summaryBlocked: 'لا يمكن تقديم الطلب حتى تتم معالجة قيود الأهلية أو الرصيد.',
    noConflicts: 'لا توجد تعارضات في الجدول أو السعة.',
    noticeWarningPrefix: 'لم يتم استيفاء الحد الأدنى للإشعار المسبق.',
  },
  apply: {
    title: 'تقديم طلب إجازة',
    subtitle: 'يتم التحقق مباشرة من محرك السياسات قبل إنشاء ملف الإجازة الدائم.',
    reasonLabel: 'سبب الإجازة',
    reasonPlaceholder: 'اشرح بإيجاز سبب الطلب لمديرك...',
    handoverLabel: 'الزميل المستلم للمهام',
    docLabel: 'اسم المستند الداعم (اختياري)',
    docPlaceholder: 'مثال: شهادة_طبية.pdf',
    handoverNotesLabel: 'ملاحظات التسليم',
    handoverNotesPlaceholder: 'روابط التسليم والمهام الجارية وجهة الاتصال...',
    submittedPrefix: 'تم تقديم الطلب:',
    submittedMiddle: 'أيام عمل. تم التوجيه إلى',
  },
  approvals: {
    title: 'صندوق الموافقات',
    subtitle: 'مسارات موافقة تسلسلية ومتوازية ومشروطة مع تتبع التصعيد.',
    readOnlyHint: 'انتقل إلى ديفيد (مدير مباشر) أو غريس (الموارد البشرية) لاتخاذ إجراء.',
    allCaughtUp: 'تمت معالجة كل الطلبات!',
    noPending: 'لا توجد طلبات إجازة معلقة حالياً.',
    commentPlaceholder: 'ملاحظة موافقة اختيارية أو سبب رفض إلزامي...',
    returnWord: 'العودة',
    defaultApproveComment: 'تمت الموافقة وفق السياسة.',
    defaultRejectComment: 'تعذرت الموافقة على التواريخ المطلوبة بسبب تغطية الفريق.',
    defaultInfoComment: 'يرجى تقديم تفاصيل إضافية.',
  },
  cases: {
    listTitle: 'ملفات الإجازات الدائمة',
    selectPrompt: 'اختر ملفاً لعرض سجله الكامل.',
    permanentLabel: 'ملف إجازة رقمي دائم',
    timelineTitle: 'السجل الزمني للتدقيق',
    officialApprovalLetter: 'خطاب الموافقة الرسمي',
    officialRejectionLetter: 'خطاب الرفض الرسمي',
    pdfReadyNote: 'قالب HTML جاهز للتصدير عبر Playwright PDF',
    noRecords: 'لا توجد سجلات.',
    letterHeadingApproval: 'خطاب موافقة رسمي على الإجازة',
    letterHeadingRejection: 'إشعار قرار رسمي بشأن الإجازة',
    letterRef: 'الرقم المرجعي',
    letterDate: 'تاريخ الإصدار',
    letterDear: 'عزيزي/عزيزتي',
    letterBodyApproval: 'يسعدنا تأكيد الموافقة الرسمية على طلب إجازتك. نتمنى لك راحة هانئة.',
    letterBodyRejection: 'بعد مراجعة سياسة الإجازات المعتمدة، نعتذر عن عدم إمكانية الموافقة في الوقت الحالي.',
    letterEmpName: 'اسم الموظف والرقم الوظيفي',
    letterDept: 'القسم',
    letterCategory: 'فئة الإجازة',
    letterPeriod: 'الفترة المطلوبة',
    letterDays: 'أيام العمل المحتسبة',
    letterReturn: 'تاريخ العودة المتوقع',
    letterNotes: 'ملاحظات القرار',
    letterClosingApproval: 'بعد انتهاء الإجازة، يرجى إرسال نموذج العودة إلى العمل عبر LeaveFlow.',
    letterClosingRejection: 'يمكنك تجربة تواريخ بديلة عبر أداة فحص الأهلية أو التواصل مع الموارد البشرية.',
    letterSincerely: 'مع خالص التحية،',
  },
  rtw: {
    title: 'إدارة العودة إلى العمل',
    subtitle: 'تأكيد تاريخ العودة الفعلي وتتبع الاستثناءات والتحقق من الموارد البشرية قبل إغلاق الملف.',
    empty: 'لا توجد سجلات عودة إلى العمل تتطلب إجراءً.',
    actualReturn: 'العودة الفعلية',
    notesPlaceholder: 'ملاحظات العودة (جاهزية العمل واستلام المهام)...',
    submitRtw: 'إرسال نموذج العودة',
    hrRemarksPlaceholder: 'ملاحظات تحقق الموارد البشرية...',
    verifyClose: 'تحقق وأغلق الملف',
    defaultNotes: 'عدت إلى العمل وأنا جاهز.',
    defaultHrNotes: 'تم التحقق وإغلاق الملف.',
  },
  calendar: {
    title: 'تقويم إجازات الفريق',
    holidaysTitle: 'العطلات الرسمية في كينيا (2026)',
  },
  policies: {
    title: 'سياسات الإجازة وسير العمل',
    subtitle: 'جميع فئات الإجازة الـ 12 القابلة للتخصيص وفق قانون العمل الكيني.',
    editHint: 'انتقل إلى مدير الموارد البشرية أو المالك للتعديل',
    notice: 'الإشعار',
    carryForward: 'الترحيل',
    minService: 'أقل خدمة',
    probation: 'التجربة',
    workflowsTitle: 'مسارات الموافقة المعتمدة',
    slaLabel: 'المهلة',
  },
  people: {
    title: 'الموظفون والأقسام',
    recordsLabel: 'سجلات',
    isolatedBadge: 'عزل متعدد المستأجرين',
  },
  reports: {
    title: 'التقارير وتحليلات القوى العاملة',
    subtitle: 'نسب الاستخدام، أزمنة الموافقة، توزيع الفئات، وتوافر الأقسام.',
    loading: 'جارٍ تحميل التحليلات...',
    activeEmployees: 'الموظفون النشطون',
    onLeaveToday: 'في إجازة اليوم',
    avgTurnaround: 'متوسط زمن الموافقة',
    approvedDaysYtd: 'الأيام المعتمدة هذا العام',
    deptUtilization: 'استخدام الإجازات حسب القسم',
    staffWord: 'موظفين',
    approvedDaysWord: 'يوم معتمد',
    absentTodayWord: 'غائب اليوم',
    categoryDist: 'توزيع فئات الإجازة',
    appsWord: 'طلب',
    csvHeaders: ['القسم', 'الموظفون', 'الأيام المعتمدة', 'الغائبون اليوم', 'النسبة (%)'],
  },
  ai: {
    title: 'مساعد LeaveFlow الذكي',
    subtitle: 'طبقة مساعدة فقط - مستندة إلى محرك السياسات ولا تستبدل أصحاب القرار.',
    modePolicy: 'مساعد السياسات',
    modeSimulator: 'محاكي الطلبات',
    modeHr: 'ذكاء الموارد البشرية',
    defaultPrompt: 'ما هي قواعد ترحيل الرصيد وفترة التجربة للإجازة السنوية؟',
    promptPlaceholder: 'اسأل عن السياسات أو حاكِ تواريخ إجازة أو اطلب مؤشرات الموارد البشرية...',
    askButton: 'اسأل ذكاء LeaveFlow',
    responseHeader: 'إجابة موثّقة من السياسات',
    restrictedMsg: 'لا تملك صلاحية الاطلاع على تحليلات المنظمة. انتقل إلى غريس (الموارد البشرية) أو استخدم مساعد السياسات.',
    disclaimerPolicy: 'مستند إلى السياسات المعتمدة. الذكاء الاصطناعي لا يعدّل الأرصدة ولا يوافق على الطلبات.',
    disclaimerSimulator: 'يشرح مخرجات محرك السياسات؛ القرار النهائي يبقى بشرياً.',
    disclaimerHr: 'ملخص مستند إلى بيانات LeaveFlow المصرح بها. قرارات الموارد البشرية تظل معتمدة.',
  },
  categories: {
    ANNUAL: { name: 'إجازة سنوية', desc: 'إجازة راحة قانونية (21 يوم عمل كحد أدنى حسب قانون العمل الكيني). تُستحق بمعدل 1.75 يوم شهرياً.' },
    SICK: { name: 'إجازة مرضية', desc: 'إجازة طبية مدفوعة. يُشترط تقديم شهادة طبية بعد يومي عمل متتاليين.' },
    MATERNITY: { name: 'إجازة أمومة', desc: 'ثلاثة أشهر (90 يوماً تقويمياً) مدفوعة بالكامل.' },
    PATERNITY: { name: 'إجازة أبوة', desc: 'أسبوعان (14 يوماً تقويمياً) مدفوعة عند ولادة مولود.' },
    COMPASSIONATE: { name: 'إجازة ظروف عائلية', desc: 'إجازة مدفوعة لمرض عائلي طارئ أو ظروف شخصية ملحة.' },
    BEREAVEMENT: { name: 'إجازة وفاة', desc: 'إجازة مخصصة مدفوعة عند وفاة أحد أفراد الأسرة المقربين.' },
    UNPAID: { name: 'إجازة بدون راتب', desc: 'غياب معتمد بدون أجر وفق قدرة القسم وموافقة الموارد البشرية.' },
    STUDY: { name: 'إجازة دراسية', desc: 'إجازة مدفوعة للاختبارات والشهادات المهنية المعتمدة.' },
    EMERGENCY: { name: 'إجازة طارئة', desc: 'إجازة بإشعار قصير للحوادث الطارئة غير المتوقعة.' },
    MARRIAGE: { name: 'إجازة زواج', desc: 'إجازة مدفوعة لمناسبة الزواج القانوني للموظف.' },
    ADOPTION: { name: 'إجازة تبنٍ', desc: 'إجازة رعاية ما قبل التبني وفق الحمايات القانونية.' },
    TOIL: { name: 'إجازة تعويضية', desc: 'أيام راحة تعويضية مقابل العمل المصرح به في العطل.' },
  },
  roles: {
    PLATFORM_SUPER_ADMIN: 'مدير المنصة العام',
    ORGANIZATION_OWNER: 'مالك المنظمة',
    HR_ADMIN: 'مسؤول الموارد البشرية',
    HR_MANAGER: 'مدير الموارد البشرية',
    DIRECTOR: 'مدير تنفيذي',
    DEPARTMENT_HEAD: 'رئيس قسم',
    LINE_MANAGER: 'مدير مباشر',
    EMPLOYEE: 'موظف',
    AUDITOR: 'مدقق',
  },
  statuses: {
    DRAFT: 'مسودة',
    SUBMITTED: 'مُقدّم',
    IN_REVIEW: 'قيد المراجعة',
    INFO_REQUESTED: 'مطلوب معلومات',
    APPROVED: 'موافق عليه',
    REJECTED: 'مرفوض',
    CANCELLED: 'ملغى',
    IN_PROGRESS: 'جارٍ',
    RTW_PENDING: 'بانتظار العودة',
    COMPLETED: 'مكتمل',
    PENDING: 'معلق',
    WAITING: 'في الانتظار',
    VERIFIED: 'تم التحقق',
    PENDING_SUBMISSION: 'بانتظار التقديم',
    ADJUSTMENT_REQUIRED: 'يتطلب تعديلاً',
    ACTIVE: 'نشط',
    PROBATION: 'فترة تجربة',
    SUSPENDED: 'موقوف',
    TERMINATED: 'منتهي الخدمة',
    READY_TO_SUBMIT: 'جاهز للتقديم',
    ELIGIBLE_WITH_CONDITIONS: 'مؤهل بشروط',
    BLOCKED: 'محظور',
    ON_TIME: 'في الموعد',
    EARLY_RETURN: 'عودة مبكرة',
    LATE_RETURN: 'عودة متأخرة',
    SEQUENTIAL: 'تسلسلي',
    CONDITIONAL: 'مشروط',
    SINGLE: 'فردي',
    PARALLEL: 'متوازٍ',
  },
  workflowNames: {
    'Standard Sequential Approval': 'الموافقة التسلسلية القياسية',
    'Extended & Statutory Leave Workflow': 'مسار الإجازات الممتدة والقانونية',
  },
  workflowStepLabels: {
    'Line Manager Review': 'مراجعة المدير المباشر',
    'HR Verification': 'تحقق الموارد البشرية',
    'HR Compliance Review': 'مراجعة الامتثال للموارد البشرية',
    'Executive Sign-Off': 'اعتماد الإدارة العليا',
    'HR Policy Review': 'مراجعة سياسة الموارد البشرية',
  },
  months: { Sep: 'سبتمبر', Oct: 'أكتوبر', Nov: 'نوفمبر', Dec: 'ديسمبر' },
  holidays: {
    "New Year's Day": 'رأس السنة الميلادية',
    'Idd-ul-Fitr (Tentative)': 'عيد الفطر (تقديري)',
    'Good Friday': 'الجمعة العظيمة',
    'Easter Monday': 'إثنين الفصح',
    'Labour Day': 'عيد العمال',
    'Madaraka Day': 'يوم ماداراكا',
    'Mazingira Day': 'يوم البيئة (مازينغيرا)',
    'Mashujaa Day': 'يوم الأبطال (ماشوجا)',
    'Jamhuri Day': 'يوم جامهوري',
    'Christmas Day': 'عيد الميلاد',
    'Boxing Day': 'يوم الصناديق',
  },
  departments: {
    Engineering: 'الهندسة',
    'People & Culture': 'الموارد البشرية والثقافة',
    Operations: 'العمليات',
    'Finance & Compliance': 'المالية والامتثال',
  },
};

export const TRANSLATIONS: Record<string, UiTranslations> = { en: EN, sw: SW, fr: FR, ar: AR };

export function getUiText(locale: string): UiTranslations {
  if (TRANSLATIONS[locale]) return TRANSLATIONS[locale];
  const pack = EXTRA_LOCALE_PACKS[locale];
  if (!pack) return EN;
  return {
    ...EN,
    nav: { ...EN.nav, ...pack.nav },
    common: { ...EN.common, ...pack.common },
    dashboard: { ...EN.dashboard, ...pack.dashboard },
    eligibility: { ...EN.eligibility, title: pack.eligibilityTitle },
    apply: { ...EN.apply, title: pack.applyTitle },
    approvals: { ...EN.approvals, title: pack.approvalsTitle },
    cases: { ...EN.cases, listTitle: pack.casesTitle },
    rtw: { ...EN.rtw, title: pack.rtwTitle },
    policies: { ...EN.policies, title: pack.policiesTitle },
    people: { ...EN.people, title: pack.peopleTitle },
    reports: { ...EN.reports, title: pack.reportsTitle },
    ai: { ...EN.ai, title: pack.aiTitle },
  };
}

export function tCategoryName(locale: string, code: LeaveCategoryCode): string {
  return getUiText(locale).categories[code]?.name ?? code;
}

export function tCategoryDesc(locale: string, code: LeaveCategoryCode, fallback: string): string {
  return getUiText(locale).categories[code]?.desc ?? fallback;
}

export function tRole(locale: string, role: UserRole): string {
  return getUiText(locale).roles[role] ?? role;
}

export function tStatus(locale: string, status: string): string {
  return getUiText(locale).statuses[status] ?? status.replace(/_/g, ' ');
}

export function tDept(locale: string, name?: string): string {
  if (!name) return '';
  return getUiText(locale).departments[name] ?? name;
}

export function tWorkflowName(locale: string, name: string): string {
  return getUiText(locale).workflowNames[name] ?? name;
}

export function tStepLabel(locale: string, label: string): string {
  return getUiText(locale).workflowStepLabels[label] ?? label;
}

export function tHoliday(locale: string, name: string): string {
  return getUiText(locale).holidays[name] ?? name;
}

export function buildLocalizedLetterHtml(params: {
  locale: string;
  orgTitle: string;
  address: string;
  contactEmail: string;
  ref: string;
  issuedAt: string;
  type: 'APPROVAL' | 'REJECTION';
  recipientName: string;
  employeeNumber: string;
  departmentName: string;
  categoryCode: LeaveCategoryCode;
  startDate: string;
  endDate: string;
  workingDays: number;
  expectedReturnDate: string;
  reasonOrNotes: string;
  signatoryName: string;
  signatoryTitle: string;
  accentColor: string;
}): string {
  const t = getUiText(params.locale);
  const dir = params.locale === 'ar' ? 'rtl' : 'ltr';
  const isApproval = params.type === 'APPROVAL';
  const accent = isApproval ? params.accentColor : '#B91C1C';
  return `<!DOCTYPE html>
<html lang="${params.locale}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: Arial, "Segoe UI", sans-serif; padding: 30px; color: #1f2937; line-height: 1.6; direction: ${dir}; }
    h2 { color: ${accent}; margin: 0; font-size: 16px; }
    .meta { font-size: 12px; color: #4b5563; margin-top: 4px; }
    hr { border: none; border-top: 3px solid ${accent}; margin: 14px 0 18px; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 4px; background: ${accent}; color: #fff; font-size: 11px; font-weight: 700; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 13px; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: ${dir === 'rtl' ? 'right' : 'left'}; }
    th { background: #f3f4f6; width: 36%; }
  </style>
</head>
<body>
  <h2>${params.orgTitle}</h2>
  <p class="meta">${params.address} • ${params.contactEmail}</p>
  <hr />
  <p style="font-size:12px;"><strong>${t.cases.letterRef}:</strong> ${params.ref} &nbsp;|&nbsp; <strong>${t.cases.letterDate}:</strong> ${params.issuedAt.slice(0, 10)}</p>
  <p><span class="badge">${isApproval ? t.cases.letterHeadingApproval : t.cases.letterHeadingRejection}</span></p>
  <p>${t.cases.letterDear} ${params.recipientName},</p>
  <p>${isApproval ? t.cases.letterBodyApproval : t.cases.letterBodyRejection}</p>
  <table>
    <tr><th>${t.cases.letterEmpName}</th><td>${params.recipientName} (${params.employeeNumber})</td></tr>
    <tr><th>${t.cases.letterDept}</th><td>${tDept(params.locale, params.departmentName)}</td></tr>
    <tr><th>${t.cases.letterCategory}</th><td>${tCategoryName(params.locale, params.categoryCode)}</td></tr>
    <tr><th>${t.cases.letterPeriod}</th><td>${params.startDate} → ${params.endDate}</td></tr>
    <tr><th>${t.cases.letterDays}</th><td>${params.workingDays} ${t.common.days}</td></tr>
    ${isApproval ? `<tr><th>${t.cases.letterReturn}</th><td><strong>${params.expectedReturnDate}</strong></td></tr>` : ''}
    <tr><th>${t.cases.letterNotes}</th><td>${params.reasonOrNotes || '-'}</td></tr>
  </table>
  <p>${isApproval ? t.cases.letterClosingApproval : t.cases.letterClosingRejection}</p>
  <p style="margin-top:26px;">${t.cases.letterSincerely}<br/><strong>${params.signatoryName}</strong><br/>${params.signatoryTitle}</p>
</body>
</html>`;
}
