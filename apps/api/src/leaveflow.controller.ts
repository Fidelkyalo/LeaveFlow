import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { DeploymentMode, Employee, LeaveCategoryCode, LeavePolicy, Organization, TranslationReviewStatus, UserRole, WorkflowMode, WorkflowStepDefinition } from '@leaveflow/shared';
import { LeaveFlowStoreService, RequestActor } from './store.service';
import { AiAssistantMode, AiAssistantService } from './ai-assistant.service';
import { extractBearerClaims } from './security';

@Controller('api/v1')
export class LeaveFlowController {
  constructor(
    private readonly store: LeaveFlowStoreService,
    private readonly ai: AiAssistantService,
  ) {}

  private actor(orgId?: string, empId?: string, authHeader?: string): RequestActor {
    const claims = extractBearerClaims(authHeader);
    return this.store.resolveActor(claims?.organization_id || orgId, claims?.employee_id || empId);
  }

  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'leaveflow-api',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('bootstrap')
  bootstrap(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getBootstrap(this.actor(orgId, empId));
  }

  @Patch('organization/branding')
  updateBranding(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: Partial<Organization['branding']>,
  ) {
    return this.store.updateOrganizationBranding(this.actor(orgId, empId), body);
  }

  @Get('departments')
  departments(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getDepartments(this.actor(orgId, empId).organizationId);
  }

  @Get('employees')
  employees(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getEmployees(this.actor(orgId, empId).organizationId);
  }

  @Post('employees')
  createEmployee(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: Partial<Employee>,
  ) {
    return this.store.createEmployee(this.actor(orgId, empId), body);
  }

  @Patch('employees/:id')
  updateEmployee(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: Partial<Employee>,
  ) {
    return this.store.updateEmployee(this.actor(orgId, empId), id, body);
  }

  @Get('holidays')
  holidays(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getHolidays(this.actor(orgId, empId).organizationId);
  }

  @Post('holidays')
  addHoliday(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { name: string; date: string; isRecurringAnnual?: boolean },
  ) {
    return this.store.addHoliday(this.actor(orgId, empId), body);
  }

  @Delete('holidays/:id')
  deleteHoliday(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.deleteHoliday(this.actor(orgId, empId), id);
  }

  @Get('policies')
  policies(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getPolicies(this.actor(orgId, empId).organizationId);
  }

  @Patch('policies/:categoryCode')
  updatePolicy(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('categoryCode') categoryCode: LeaveCategoryCode,
    @Body() body: Partial<LeavePolicy>,
  ) {
    return this.store.updatePolicy(this.actor(orgId, empId), categoryCode, body);
  }

  @Post('employees/bulk')
  bulkImportEmployees(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { rows: Array<{ firstName: string; lastName: string; email: string; departmentCode?: string; positionTitle?: string; role?: UserRole }> },
  ) {
    return this.store.bulkImportEmployees(this.actor(orgId, empId), body.rows || []);
  }

  @Get('workflows')
  workflows(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getWorkflows(this.actor(orgId, empId).organizationId);
  }

  @Post('workflows')
  createWorkflow(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { name: string; mode: WorkflowMode; departmentId?: string; categoryCode?: LeaveCategoryCode; isDefault?: boolean; steps: WorkflowStepDefinition[] },
  ) {
    return this.store.createWorkflow(this.actor(orgId, empId), body);
  }

  @Delete('workflows/:id')
  deleteWorkflow(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.deleteWorkflow(this.actor(orgId, empId), id);
  }

  @Post('applications/:id/documents')
  uploadDocument(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { fileName: string; mimeType: string; contentBase64: string; documentKind?: 'MEDICAL_CERT' | 'SUPPORTING_DOC' | 'HANDOVER_NOTE' | 'RTW_ATTACHMENT' },
  ) {
    return this.store.uploadApplicationDocument(this.actor(orgId, empId), id, body);
  }

  @Get('applications/:id/documents/:docId/signed-url')
  getSignedUrl(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Param('docId') docId: string,
  ) {
    return this.store.getSignedDocumentUrl(this.actor(orgId, empId), id, docId);
  }

  @Get('documents/download')
  downloadDocument(
    @Query('key') key: string,
    @Query('exp') exp: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    const buffer = this.store.readSignedDocument(key, exp, sig);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${key.split('/').pop() || 'document'}"`);
    res.send(buffer);
  }

  @Get('system/jobs')
  recentJobs(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.listRecentJobs(this.actor(orgId, empId));
  }

  @Get('balances')
  balances(
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
    @Query('employeeId') queryEmpId?: string,
  ) {
    const actor = this.actor(orgId, empId);
    return this.store.getBalancesForEmployee(actor.organizationId, queryEmpId || actor.employeeId);
  }

  @Post('balances/adjust')
  adjustBalance(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { employeeId: string; categoryCode: LeaveCategoryCode; adjustmentDays: number; reason: string },
  ) {
    return this.store.adjustBalance(this.actor(orgId, empId), body);
  }

  @Post('eligibility/check')
  checkEligibility(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { employeeId?: string; categoryCode: LeaveCategoryCode; startDate: string; endDate: string },
  ) {
    return this.store.checkEligibility(this.actor(orgId, empId), body);
  }

  @Get('applications')
  listApplications(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.listApplications(this.actor(orgId, empId));
  }

  @Get('applications/:id')
  getApplication(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.getApplicationById(this.actor(orgId, empId), id);
  }

  @Get('applications/:id/export')
  exportCaseFile(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    const app = this.store.getApplicationById(this.actor(orgId, empId), id);
    return {
      exportedAt: new Date().toISOString(),
      caseFile: app,
    };
  }

  @Post('applications')
  submitApplication(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body()
    body: {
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
  ) {
    return this.store.submitApplication(this.actor(orgId, empId), body);
  }

  @Post('applications/:id/decision')
  decideApplication(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { action: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'DELEGATE'; comment?: string; delegateToEmployeeId?: string },
  ) {
    return this.store.decideApplication(this.actor(orgId, empId), id, body);
  }

  @Post('applications/:id/reply-info')
  replyInfo(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { message: string; documentFileName?: string },
  ) {
    return this.store.replyToInfoRequest(this.actor(orgId, empId), id, body);
  }

  @Post('applications/:id/rtw/submit')
  submitRtw(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { actualReturnDate: string; fitToWorkConfirmed: boolean; handoverReclaimed: boolean; employeeNotes?: string },
  ) {
    return this.store.submitReturnToWork(this.actor(orgId, empId), id, body);
  }

  @Post('applications/:id/rtw/verify')
  verifyRtw(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { hrNotes?: string; adjustmentDays?: number },
  ) {
    return this.store.verifyReturnToWork(this.actor(orgId, empId), id, body);
  }

  @Get('notifications')
  notifications(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getNotifications(this.actor(orgId, empId));
  }

  @Post('notifications/read-all')
  markAllRead(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.markAllNotificationsRead(this.actor(orgId, empId));
  }

  @Post('notifications/:id/read')
  markRead(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.markNotificationRead(this.actor(orgId, empId), id);
  }

  @Get('reports/summary')
  reports(
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.store.getReportsSummary(this.actor(orgId, empId), { departmentId, startDate, endDate });
  }

  @Get('ai/forecast')
  forecast(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getWorkforceForecast(this.actor(orgId, empId));
  }

  @Get('policies/translations')
  policyTranslations(
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
    @Query('categoryCode') categoryCode?: LeaveCategoryCode,
  ) {
    return this.store.getPolicyTranslations(this.actor(orgId, empId).organizationId, categoryCode || 'ANNUAL');
  }

  @Patch('policies/translations/:categoryCode/:locale')
  updatePolicyTranslation(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('categoryCode') categoryCode: LeaveCategoryCode,
    @Param('locale') locale: string,
    @Body() body: { status: TranslationReviewStatus },
  ) {
    return this.store.updatePolicyTranslationStatus(this.actor(orgId, empId), categoryCode, locale, body.status);
  }

  @Get('platform/tenants')
  listTenants() {
    return this.store.listTenants();
  }

  @Post('platform/organizations')
  onboardOrg(
    @Body()
    body: {
      name: string;
      countryCode?: string;
      defaultLanguage?: string;
      deploymentMode?: DeploymentMode;
      subscriptionPlan?: Organization['subscriptionPlan'];
      ownerFirstName: string;
      ownerLastName: string;
      ownerEmail: string;
    },
  ) {
    return this.store.onboardOrganization(body);
  }

  @Get('audit-logs')
  auditLogs(@Headers('x-org-id') orgId?: string, @Headers('x-employee-id') empId?: string) {
    return this.store.getAuditLogs(this.actor(orgId, empId));
  }

  @Post('ai/assistant')
  aiAssistant(
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body()
    body: {
      mode: AiAssistantMode;
      prompt: string;
      categoryCode?: LeaveCategoryCode;
      startDate?: string;
      endDate?: string;
      documentType?: 'POLICY_SUMMARY' | 'MEMO' | 'EXEC_REPORT';
    },
  ) {
    return this.ai.ask(this.actor(orgId, empId), body);
  }
}
