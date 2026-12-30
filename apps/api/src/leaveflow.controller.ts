import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, Res, UnauthorizedException } from '@nestjs/common';
import type { Response } from 'express';
import {
  DeploymentMode,
  Employee,
  LeaveCategoryCode,
  LeavePolicy,
  Organization,
  TranslationReviewStatus,
  UserRole,
  WorkflowMode,
  WorkflowStepDefinition,
} from '@leaveflow/shared';
import { LeaveFlowStoreService, RequestActor } from './store.service';
import { AiAssistantMode, AiAssistantService } from './ai-assistant.service';
import { AuthService } from './auth.service';
import { extractBearerClaims } from './security';

@Controller('api/v1')
export class LeaveFlowController {
  constructor(
    private readonly store: LeaveFlowStoreService,
    private readonly ai: AiAssistantService,
    private readonly auth: AuthService,
  ) {}

  /**
   * Resolve the calling actor from either a verified JWT (Authorization: Bearer ...)
   * or legacy dev headers (x-org-id / x-employee-id).
   */
  private actor(orgId?: string, empId?: string, authHeader?: string): RequestActor {
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const claims = this.auth.verifyToken(authHeader.slice(7).trim());
        return this.store.resolveActor(claims.organization_id, claims.employee_id);
      } catch {
        throw new UnauthorizedException('Invalid or expired token.');
      }
    }
    const claims = extractBearerClaims(authHeader);
    return this.store.resolveActor(claims?.organization_id || orgId, claims?.employee_id || empId);
  }

  // ---------------------------------------------------------------------------
  // Public - no auth required
  // ---------------------------------------------------------------------------

  @Get('health')
  health() {
    return { status: 'ok', service: 'leaveflow-api', timestamp: new Date().toISOString() };
  }

  // ---------------------------------------------------------------------------
  // Authentication
  // ---------------------------------------------------------------------------

  @Post('auth/login')
  login(@Body() body: { email: string; password: string }) {
    return this.auth.login(body.email, body.password);
  }

  @Post('auth/set-password')
  setPassword(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { targetEmployeeId: string; newPassword: string },
  ) {
    const actor = this.actor(orgId, empId, authHeader);
    return this.auth.setPassword(actor.employeeId, actor.organizationId, body.targetEmployeeId, body.newPassword);
  }

  // ---------------------------------------------------------------------------
  // Bootstrap
  // ---------------------------------------------------------------------------

  @Get('bootstrap')
  bootstrap(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getBootstrap(this.actor(orgId, empId, authHeader));
  }

  // ---------------------------------------------------------------------------
  // Organization
  // ---------------------------------------------------------------------------

  @Patch('organization/branding')
  updateBranding(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: Partial<Organization['branding']>,
  ) {
    return this.store.updateOrganizationBranding(this.actor(orgId, empId, authHeader), body);
  }

  // ---------------------------------------------------------------------------
  // Departments
  // ---------------------------------------------------------------------------

  @Get('departments')
  departments(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getDepartments(this.actor(orgId, empId, authHeader).organizationId);
  }

  // ---------------------------------------------------------------------------
  // Employees
  // ---------------------------------------------------------------------------

  @Get('employees')
  employees(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getEmployees(this.actor(orgId, empId, authHeader).organizationId);
  }

  @Post('employees')
  async createEmployee(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: Partial<Employee> & { initialPassword?: string },
  ) {
    const actor = this.actor(orgId, empId, authHeader);
    const { initialPassword, ...employeePayload } = body;
    const created = this.store.createEmployee(actor, employeePayload);
    // Default password: firstName (lowercase) + "123" unless admin supplies one
    const plain = initialPassword?.trim() || `${created.firstName.toLowerCase()}123`;
    await this.auth.setPassword(actor.employeeId, actor.organizationId, created.id, plain);
    return { ...created, initialPassword: plain };
  }

  @Patch('employees/:id')
  updateEmployee(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: Partial<Employee>,
  ) {
    return this.store.updateEmployee(this.actor(orgId, empId, authHeader), id, body);
  }

  @Post('employees/bulk')
  bulkImportEmployees(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { rows: Array<{ firstName: string; lastName: string; email: string; departmentCode?: string; positionTitle?: string; role?: UserRole }> },
  ) {
    return this.store.bulkImportEmployees(this.actor(orgId, empId, authHeader), body.rows || []);
  }

  // ---------------------------------------------------------------------------
  // Holidays
  // ---------------------------------------------------------------------------

  @Get('holidays')
  holidays(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getHolidays(this.actor(orgId, empId, authHeader).organizationId);
  }

  @Post('holidays')
  addHoliday(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { name: string; date: string; isRecurringAnnual?: boolean },
  ) {
    return this.store.addHoliday(this.actor(orgId, empId, authHeader), body);
  }

  @Delete('holidays/:id')
  deleteHoliday(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.deleteHoliday(this.actor(orgId, empId, authHeader), id);
  }

  // ---------------------------------------------------------------------------
  // Policies
  // ---------------------------------------------------------------------------

  @Get('policies')
  policies(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getPolicies(this.actor(orgId, empId, authHeader).organizationId);
  }

  @Patch('policies/:categoryCode')
  updatePolicy(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('categoryCode') categoryCode: LeaveCategoryCode,
    @Body() body: Partial<LeavePolicy>,
  ) {
    return this.store.updatePolicy(this.actor(orgId, empId, authHeader), categoryCode, body);
  }

  @Get('policies/translations')
  policyTranslations(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
    @Query('categoryCode') categoryCode?: LeaveCategoryCode,
  ) {
    return this.store.getPolicyTranslations(this.actor(orgId, empId, authHeader).organizationId, categoryCode || 'ANNUAL');
  }

  @Patch('policies/translations/:categoryCode/:locale')
  updatePolicyTranslation(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('categoryCode') categoryCode: LeaveCategoryCode,
    @Param('locale') locale: string,
    @Body() body: { status: TranslationReviewStatus },
  ) {
    return this.store.updatePolicyTranslationStatus(this.actor(orgId, empId, authHeader), categoryCode, locale, body.status);
  }

  // ---------------------------------------------------------------------------
  // Workflows
  // ---------------------------------------------------------------------------

  @Get('workflows')
  workflows(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getWorkflows(this.actor(orgId, empId, authHeader).organizationId);
  }

  @Post('workflows')
  createWorkflow(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { name: string; mode: WorkflowMode; departmentId?: string; categoryCode?: LeaveCategoryCode; isDefault?: boolean; steps: WorkflowStepDefinition[] },
  ) {
    return this.store.createWorkflow(this.actor(orgId, empId, authHeader), body);
  }

  @Delete('workflows/:id')
  deleteWorkflow(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.deleteWorkflow(this.actor(orgId, empId, authHeader), id);
  }

  // ---------------------------------------------------------------------------
  // Balances
  // ---------------------------------------------------------------------------

  @Get('balances')
  balances(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
    @Query('employeeId') queryEmpId?: string,
  ) {
    const actor = this.actor(orgId, empId, authHeader);
    return this.store.getBalancesForEmployee(actor.organizationId, queryEmpId || actor.employeeId);
  }

  @Post('balances/adjust')
  adjustBalance(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { employeeId: string; categoryCode: LeaveCategoryCode; adjustmentDays: number; reason: string },
  ) {
    return this.store.adjustBalance(this.actor(orgId, empId, authHeader), body);
  }

  // ---------------------------------------------------------------------------
  // Eligibility
  // ---------------------------------------------------------------------------

  @Post('eligibility/check')
  checkEligibility(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: { employeeId?: string; categoryCode: LeaveCategoryCode; startDate: string; endDate: string },
  ) {
    return this.store.checkEligibility(this.actor(orgId, empId, authHeader), body);
  }

  // ---------------------------------------------------------------------------
  // Applications
  // ---------------------------------------------------------------------------

  @Get('applications')
  listApplications(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.listApplications(this.actor(orgId, empId, authHeader));
  }

  @Get('applications/:id')
  getApplication(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.getApplicationById(this.actor(orgId, empId, authHeader), id);
  }

  @Get('applications/:id/export')
  exportCaseFile(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    const app = this.store.getApplicationById(this.actor(orgId, empId, authHeader), id);
    return { exportedAt: new Date().toISOString(), caseFile: app };
  }

  @Post('applications')
  submitApplication(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: {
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
    return this.store.submitApplication(this.actor(orgId, empId, authHeader), body);
  }

  @Post('applications/:id/decision')
  decideApplication(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { action: 'APPROVE' | 'REJECT' | 'REQUEST_INFO' | 'DELEGATE'; comment?: string; delegateToEmployeeId?: string },
  ) {
    return this.store.decideApplication(this.actor(orgId, empId, authHeader), id, body);
  }

  @Post('applications/:id/reply-info')
  replyInfo(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { message: string; documentFileName?: string },
  ) {
    return this.store.replyToInfoRequest(this.actor(orgId, empId, authHeader), id, body);
  }

  // ---------------------------------------------------------------------------
  // Documents
  // ---------------------------------------------------------------------------

  @Post('applications/:id/documents')
  uploadDocument(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { fileName: string; mimeType: string; contentBase64: string; documentKind?: 'MEDICAL_CERT' | 'SUPPORTING_DOC' | 'HANDOVER_NOTE' | 'RTW_ATTACHMENT' },
  ) {
    return this.store.uploadApplicationDocument(this.actor(orgId, empId, authHeader), id, body);
  }

  @Get('applications/:id/documents/:docId/signed-url')
  getSignedUrl(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Param('docId') docId: string,
  ) {
    return this.store.getSignedDocumentUrl(this.actor(orgId, empId, authHeader), id, docId);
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

  // ---------------------------------------------------------------------------
  // Return to Work
  // ---------------------------------------------------------------------------

  @Post('applications/:id/rtw/submit')
  submitRtw(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { actualReturnDate: string; fitToWorkConfirmed: boolean; handoverReclaimed: boolean; employeeNotes?: string },
  ) {
    return this.store.submitReturnToWork(this.actor(orgId, empId, authHeader), id, body);
  }

  @Post('applications/:id/rtw/verify')
  verifyRtw(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
    @Body() body: { hrNotes?: string; adjustmentDays?: number },
  ) {
    return this.store.verifyReturnToWork(this.actor(orgId, empId, authHeader), id, body);
  }

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------

  @Get('notifications')
  notifications(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getNotifications(this.actor(orgId, empId, authHeader));
  }

  @Post('notifications/read-all')
  markAllRead(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.markAllNotificationsRead(this.actor(orgId, empId, authHeader));
  }

  @Post('notifications/:id/read')
  markRead(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Param('id') id: string,
  ) {
    return this.store.markNotificationRead(this.actor(orgId, empId, authHeader), id);
  }

  // ---------------------------------------------------------------------------
  // Reports & Analytics
  // ---------------------------------------------------------------------------

  @Get('reports/summary')
  reports(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.store.getReportsSummary(this.actor(orgId, empId, authHeader), { departmentId, startDate, endDate });
  }

  @Get('ai/forecast')
  forecast(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getWorkforceForecast(this.actor(orgId, empId, authHeader));
  }

  // ---------------------------------------------------------------------------
  // Platform / Super Admin
  // ---------------------------------------------------------------------------

  @Get('platform/tenants')
  listTenants() {
    return this.store.listTenants();
  }

  @Post('platform/organizations')
  onboardOrg(
    @Body() body: {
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

  // ---------------------------------------------------------------------------
  // Audit & Jobs
  // ---------------------------------------------------------------------------

  @Get('audit-logs')
  auditLogs(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.getAuditLogs(this.actor(orgId, empId, authHeader));
  }

  @Get('system/jobs')
  recentJobs(
    @Headers('authorization') authHeader?: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-employee-id') empId?: string,
  ) {
    return this.store.listRecentJobs(this.actor(orgId, empId, authHeader));
  }

  // ---------------------------------------------------------------------------
  // AI Assistant
  // ---------------------------------------------------------------------------

  @Post('ai/assistant')
  aiAssistant(
    @Headers('authorization') authHeader: string | undefined,
    @Headers('x-org-id') orgId: string | undefined,
    @Headers('x-employee-id') empId: string | undefined,
    @Body() body: {
      mode: AiAssistantMode;
      prompt: string;
      categoryCode?: LeaveCategoryCode;
      startDate?: string;
      endDate?: string;
      documentType?: 'POLICY_SUMMARY' | 'MEMO' | 'EXEC_REPORT';
    },
  ) {
    return this.ai.ask(this.actor(orgId, empId, authHeader), body);
  }
}
