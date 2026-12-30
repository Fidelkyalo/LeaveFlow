import test from 'node:test';
import assert from 'node:assert/strict';
import { LetterGeneratorService } from './letter-generator.service';
import { LeaveFlowStoreService } from './store.service';
import { AiAssistantService } from './ai-assistant.service';

test('submits leave application, executes sequential approvals, generates official letter, and closes RTW case', () => {
  const letterGen = new LetterGeneratorService();
  const store = new LeaveFlowStoreService(letterGen);

  const amara = store.resolveActor('org-savannah-tech', 'emp-amara');
  const david = store.resolveActor('org-savannah-tech', 'emp-david');
  const grace = store.resolveActor('org-savannah-tech', 'emp-grace');

  const app = store.submitApplication(amara, {
    categoryCode: 'ANNUAL',
    startDate: '2027-03-01',
    endDate: '2027-03-05',
    reason: 'Mid-year family rest.',
    handoverEmployeeId: 'emp-kevin',
    handoverNotes: 'All PRs reviewed and runbook updated.',
  });

  assert.equal(app.workingDays, 5);
  assert.equal(app.status, 'IN_REVIEW');
  assert.equal(app.approvalSteps.length, 2);

  // Step 1: Line manager approves
  const afterMgr = store.decideApplication(david, app.id, { action: 'APPROVE', comment: 'Looks good, rest well!' });
  assert.equal(afterMgr.status, 'IN_REVIEW');
  assert.equal(afterMgr.officialLetter, undefined);

  // Step 2: HR manager approves -> triggers official letter and RTW record
  const afterHr = store.decideApplication(grace, app.id, { action: 'APPROVE', comment: 'Verified balance.' });
  assert.equal(afterHr.status, 'APPROVED');
  assert.ok(afterHr.officialLetter);
  assert.equal(afterHr.officialLetter.type, 'APPROVAL');
  assert.match(afterHr.officialLetter.htmlContent, /Amara Ochieng/);
  assert.ok(afterHr.returnToWork);

  // Employee submits RTW on time
  const afterRtw = store.submitReturnToWork(amara, app.id, {
    actualReturnDate: afterHr.expectedReturnDate,
    fitToWorkConfirmed: true,
    handoverReclaimed: true,
    employeeNotes: 'Glad to be back.',
  });
  assert.equal(afterRtw.status, 'RTW_PENDING');
  assert.equal(afterRtw.returnToWork?.exceptionType, 'ON_TIME');

  // HR verifies RTW -> permanently closed
  const closed = store.verifyReturnToWork(grace, app.id, { hrNotes: 'All confirmed.' });
  assert.equal(closed.status, 'COMPLETED');
  assert.equal(closed.returnToWork?.verificationStatus, 'VERIFIED');
});

test('supports delegation, info-request replies, branding updates, custom holidays, and HR balance adjustments', () => {
  const store = new LeaveFlowStoreService(new LetterGeneratorService());
  const amara = store.resolveActor('org-savannah-tech', 'emp-amara');
  const david = store.resolveActor('org-savannah-tech', 'emp-david');
  const grace = store.resolveActor('org-savannah-tech', 'emp-grace');
  const owner = store.resolveActor('org-savannah-tech', 'emp-nairobi-dir');

  // Branding update requires Organization Owner / HR Admin (HR Manager is blocked)
  assert.throws(() => store.updateOrganizationBranding(grace, { letterheadTitle: 'BLOCKED' }));
  const updatedOrg = store.updateOrganizationBranding(owner, {
    letterheadTitle: 'SAVANNAH GLOBAL LIMITED',
    referencePrefix: 'SGL-LV',
  });
  assert.equal(updatedOrg.branding.referencePrefix, 'SGL-LV');

  // Custom holiday CRUD
  const hol = store.addHoliday(grace, { name: 'Company Wellness Day', date: '2027-06-15' });
  assert.ok(store.getHolidays('org-savannah-tech').some((h) => h.id === hol.id));
  store.deleteHoliday(grace, hol.id);
  assert.ok(!store.getHolidays('org-savannah-tech').some((h) => h.id === hol.id));

  // Balance adjustment
  const balsBefore = store.getBalancesForEmployee('org-savannah-tech', 'emp-amara').find((b) => b.categoryCode === 'ANNUAL')!;
  store.adjustBalance(grace, { employeeId: 'emp-amara', categoryCode: 'ANNUAL', adjustmentDays: 2, reason: 'Compensatory Q4 bonus' });
  const balsAfter = store.getBalancesForEmployee('org-savannah-tech', 'emp-amara').find((b) => b.categoryCode === 'ANNUAL')!;
  assert.equal(balsAfter.availableDays, balsBefore.availableDays + 2);

  // Add employee seeds baseline balances
  const newEmp = store.createEmployee(grace, {
    firstName: 'Zainab',
    lastName: 'Odhiambo',
    email: 'zainab@savannahdigital.co.ke',
    departmentId: 'dept-eng',
    positionTitle: 'Product Designer',
    role: 'EMPLOYEE',
    employmentStatus: 'ACTIVE',
  });
  assert.equal(store.getBalancesForEmployee('org-savannah-tech', newEmp.id).find((b) => b.categoryCode === 'ANNUAL')?.availableDays, 21);

  // Info request & reply + delegation
  const app = store.submitApplication(amara, {
    categoryCode: 'ANNUAL',
    startDate: '2027-04-05',
    endDate: '2027-04-07',
    reason: 'Spring break.',
  });
  const infoApp = store.decideApplication(david, app.id, { action: 'REQUEST_INFO', comment: 'Please share handover link.' });
  assert.equal(infoApp.status, 'INFO_REQUESTED');

  const replied = store.replyToInfoRequest(amara, app.id, { message: 'Handover doc attached.', documentFileName: 'handover.pdf' });
  assert.equal(replied.status, 'IN_REVIEW');
  assert.equal(replied.documents.length, 1);

  const delegated = store.decideApplication(david, app.id, { action: 'DELEGATE', delegateToEmployeeId: 'emp-grace' });
  assert.equal(delegated.approvalSteps[0].assignedApproverId, 'emp-grace');
});

test('AI assistant enforces role scope for HR Intelligence', async () => {
  const store = new LeaveFlowStoreService(new LetterGeneratorService());
  const ai = new AiAssistantService(store);

  const employeeRes = await ai.ask(store.resolveActor('org-savannah-tech', 'emp-amara'), {
    mode: 'HR_INTELLIGENCE',
    prompt: 'How many people are on leave today?',
  });
  assert.match(employeeRes.answer, /do not have permission/i);

  const hrRes = await ai.ask(store.resolveActor('org-savannah-tech', 'emp-grace'), {
    mode: 'HR_INTELLIGENCE',
    prompt: 'Give me an absence summary',
  });
  assert.match(hrRes.answer, /active employees/i);
});

test('supports workflow CRUD, bulk employee import, private signed document upload, and job queue observability', async () => {
  const store = new LeaveFlowStoreService(new LetterGeneratorService());
  const grace = store.resolveActor('org-savannah-tech', 'emp-grace');
  const amara = store.resolveActor('org-savannah-tech', 'emp-amara');

  // Workflow create & delete
  const wf = store.createWorkflow(grace, {
    name: 'Engineering Fast-Track',
    mode: 'SEQUENTIAL',
    steps: [
      { order: 1, label: 'Line Manager Review', approverRole: 'LINE_MANAGER', mode: 'SINGLE', escalationHours: 12 },
    ],
  });
  assert.ok(store.getWorkflows('org-savannah-tech').some((w) => w.id === wf.id));
  store.deleteWorkflow(grace, wf.id);
  assert.ok(!store.getWorkflows('org-savannah-tech').some((w) => w.id === wf.id));

  // Bulk employee import skips duplicates
  const bulk = store.bulkImportEmployees(grace, [
    { firstName: 'Peter', lastName: 'Otieno', email: 'peter.otieno@savannahdigital.co.ke', departmentCode: 'ENG', positionTitle: 'Backend Engineer' },
    { firstName: 'Amara', lastName: 'Ochieng', email: 'amara.ochieng@savannahdigital.co.ke', departmentCode: 'ENG' },
  ]);
  assert.equal(bulk.imported.length, 1);
  assert.equal(bulk.skipped, 1);

  // Private document upload & signed download verification
  const payloadText = 'LeaveFlow medical certificate test content';
  const uploaded = await store.uploadApplicationDocument(amara, 'app-1003', {
    fileName: 'med_cert_test.txt',
    mimeType: 'text/plain',
    contentBase64: Buffer.from(payloadText, 'utf8').toString('base64'),
    documentKind: 'MEDICAL_CERT',
  });
  const parsedUrl = new URL(uploaded.signedDownload.url);
  const content = store.readSignedDocument(
    parsedUrl.searchParams.get('key')!,
    parsedUrl.searchParams.get('exp')!,
    parsedUrl.searchParams.get('sig')!,
  );
  assert.equal(content.toString('utf8'), payloadText);

  // Background queue records notifications
  const jobs = store.listRecentJobs(grace);
  assert.ok(Array.isArray(jobs.jobs));
  assert.equal(jobs.mode, 'in-process-dev');
});

test('supports workforce forecasting, document assistant, policy translation review, and tenant onboarding', async () => {
  const store = new LeaveFlowStoreService(new LetterGeneratorService());
  const ai = new AiAssistantService(store);
  const grace = store.resolveActor('org-savannah-tech', 'emp-grace');

  // Forecasting
  const forecast = store.getWorkforceForecast(grace);
  assert.ok(['LOW', 'MODERATE', 'HIGH'].includes(forecast.riskLevel));
  assert.ok(forecast.peakOverlapAlerts.length > 0);
  assert.ok(forecast.seasonalOutlook.length > 0);

  // Document Assistant
  const docRes = await ai.ask(grace, {
    mode: 'DOCUMENT_ASSISTANT',
    prompt: 'Draft an annual leave policy summary',
    categoryCode: 'ANNUAL',
    documentType: 'POLICY_SUMMARY',
  });
  assert.match(docRes.answer, /POLICY DRAFT/i);

  // Policy translation governance
  const updatedTrans = store.updatePolicyTranslationStatus(grace, 'ANNUAL', 'fr', 'REVIEWED');
  assert.equal(updatedTrans.find((x) => x.locale === 'fr')?.status, 'REVIEWED');

  // Multi-tenant onboarding creates isolated org + owner + 12 policies
  const onboarded = store.onboardOrganization({
    name: 'Rift Valley Logistics',
    countryCode: 'KE',
    defaultLanguage: 'sw',
    deploymentMode: 'DEDICATED',
    subscriptionPlan: 'DEDICATED',
    ownerFirstName: 'Amina',
    ownerLastName: 'Mohamed',
    ownerEmail: 'amina@rvlogistics.co.ke',
  });
  assert.equal(store.getPolicies(onboarded.organization.id).length, 12);
  assert.ok(store.listTenants().some((t) => t.id === onboarded.organization.id));

  // Filtered reports
  const engReport = store.getReportsSummary(grace, { departmentId: 'dept-eng' });
  assert.ok(engReport.totalEmployees > 0);
  assert.equal(engReport.departmentUtilization.length, 1);
});
