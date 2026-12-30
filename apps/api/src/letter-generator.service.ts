import { Injectable } from '@nestjs/common';
import {
  Department,
  Employee,
  LEAVE_CATEGORY_LABELS,
  LeaveApplication,
  OfficialLetter,
  Organization,
} from '@leaveflow/shared';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class LetterGeneratorService {
  /**
   * Generates an official HTML approval or rejection letter using tenant branding.
   * This exact HTML payload is designed to be rendered to PDF via Playwright in production.
   */
  generateLetter(params: {
    organization: Organization;
    employee: Employee;
    department?: Department;
    application: LeaveApplication;
    type: 'APPROVAL' | 'REJECTION';
    reasonOrNotes: string;
  }): OfficialLetter {
    const { organization, employee, department, application, type, reasonOrNotes } = params;
    const categoryName = LEAVE_CATEGORY_LABELS[application.categoryCode] ?? application.categoryCode;
    const fullName = `${employee.firstName} ${employee.lastName}`;
    const issuedAt = new Date().toISOString();
    const formattedDate = issuedAt.slice(0, 10);
    const deptName = department?.name ?? 'General';
    const isApproval = type === 'APPROVAL';
    const heading = isApproval ? 'OFFICIAL LEAVE APPROVAL LETTER' : 'OFFICIAL LEAVE DECISION NOTICE';
    const accent = isApproval ? organization.branding.primaryColor : '#B91C1C';

    const bodyParagraph = isApproval
      ? `We are pleased to formally confirm that your application for <strong>${escapeHtml(categoryName)}</strong> has been <strong>approved</strong>. We encourage you to fully disconnect and rest during this period.`
      : `Following careful review under organizational leave policy, we regret to inform you that your application for <strong>${escapeHtml(categoryName)}</strong> could not be approved at this time.`;

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(application.referenceNumber)} — ${escapeHtml(heading)}</title>
  <style>
    body { font-family: Georgia, "Times New Roman", serif; color: #1f2937; margin: 0; padding: 36px; background: #fff; line-height: 1.6; }
    .letterhead { border-bottom: 3px solid ${escapeHtml(accent)}; padding-bottom: 16px; margin-bottom: 24px; }
    .org-title { font-family: Arial, sans-serif; font-size: 16px; letter-spacing: 0.08em; font-weight: 700; color: ${escapeHtml(accent)}; margin: 0; }
    .org-meta { font-family: Arial, sans-serif; font-size: 12px; color: #4b5563; margin-top: 4px; }
    .ref-row { display: flex; justify-content: space-between; font-family: Arial, sans-serif; font-size: 12px; margin-bottom: 20px; color: #374151; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 4px; background: ${escapeHtml(accent)}; color: #fff; font-family: Arial, sans-serif; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; }
    table.details { width: 100%; border-collapse: collapse; margin: 18px 0; font-family: Arial, sans-serif; font-size: 13px; }
    table.details th { text-align: left; background: #f3f4f6; padding: 9px 12px; border: 1px solid #e5e7eb; width: 35%; color: #374151; }
    table.details td { padding: 9px 12px; border: 1px solid #e5e7eb; color: #111827; }
    .signoff { margin-top: 32px; font-family: Arial, sans-serif; font-size: 13px; }
    .sig-line { margin-top: 24px; border-top: 1px solid #9ca3af; width: 220px; padding-top: 6px; font-weight: 700; }
    .footer { margin-top: 36px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-family: Arial, sans-serif; font-size: 11px; color: #6b7280; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="letterhead">
    <p class="org-title">${escapeHtml(organization.branding.letterheadTitle)}</p>
    <p class="org-meta">${escapeHtml(organization.branding.address)} &bull; ${escapeHtml(organization.branding.contactEmail)}</p>
  </div>
  <div class="ref-row">
    <div><strong>Reference:</strong> ${escapeHtml(application.referenceNumber)}</div>
    <div><strong>Date Issued:</strong> ${escapeHtml(formattedDate)}</div>
  </div>
  <p><span class="badge">${escapeHtml(heading)}</span></p>
  <p>Dear ${escapeHtml(fullName)},</p>
  <p>${bodyParagraph}</p>
  <table class="details">
    <tr><th>Employee Name &amp; ID</th><td>${escapeHtml(fullName)} (${escapeHtml(employee.employeeNumber)})</td></tr>
    <tr><th>Department</th><td>${escapeHtml(deptName)}</td></tr>
    <tr><th>Leave Category</th><td>${escapeHtml(categoryName)}</td></tr>
    <tr><th>Requested Period</th><td>${escapeHtml(application.startDate)} to ${escapeHtml(application.endDate)}</td></tr>
    <tr><th>Working Days Charged</th><td>${application.workingDays} working day(s) (${application.calendarDays} calendar days)</td></tr>
    ${isApproval ? `<tr><th>Expected Return Date</th><td><strong>${escapeHtml(application.expectedReturnDate)}</strong></td></tr>` : ''}
    <tr><th>${isApproval ? 'Approval Notes' : 'Recorded Reason'}</th><td>${escapeHtml(reasonOrNotes || 'None recorded.')}</td></tr>
  </table>
  ${isApproval ? '<p>Upon completion of your leave, please submit your Return-to-Work confirmation inside LeaveFlow on your expected return date so HR can verify and close your permanent leave case file.</p>' : '<p>You may review alternative dates using the LeaveFlow Eligibility Checker or contact People &amp; Culture for policy clarification.</p>'}
  <div class="signoff">
    <p>Sincerely,</p>
    <div class="sig-line">${escapeHtml(organization.branding.signatoryName)}</div>
    <div>${escapeHtml(organization.branding.signatoryTitle)}</div>
    <div>${escapeHtml(organization.name)}</div>
  </div>
  <div class="footer">
    <span>LeaveFlow Permanent Case File &bull; ${escapeHtml(application.referenceNumber)}</span>
    <span>You've got to rest, ${escapeHtml(employee.firstName)}.</span>
  </div>
</body>
</html>`;

    return {
      id: `ltr-${Date.now()}`,
      applicationId: application.id,
      referenceNumber: application.referenceNumber,
      type,
      issuedAt,
      signatoryName: organization.branding.signatoryName,
      signatoryTitle: organization.branding.signatoryTitle,
      recipientName: fullName,
      employeeNumber: employee.employeeNumber,
      departmentName: deptName,
      leaveCategoryName: categoryName,
      startDate: application.startDate,
      endDate: application.endDate,
      workingDays: application.workingDays,
      expectedReturnDate: application.expectedReturnDate,
      reasonOrNotes,
      htmlContent,
    };
  }
}
