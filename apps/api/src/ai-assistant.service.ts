import { Injectable } from '@nestjs/common';
import { hasPermission, LeaveCategoryCode } from '@leaveflow/shared';
import { LeaveFlowStoreService, RequestActor } from './store.service';

@Injectable()
export class AiAssistantService {
  constructor(private readonly store: LeaveFlowStoreService) {}

  /**
   * Assistive AI Layer grounded strictly in authoritative policy engine results
   * and role-scoped organizational data. Never overrides policy or human approvers.
   */
  ask(
    actor: RequestActor,
    payload: { mode: 'POLICY' | 'SIMULATOR' | 'HR_INTELLIGENCE'; prompt: string; categoryCode?: LeaveCategoryCode; startDate?: string; endDate?: string },
  ) {
    const policies = this.store.getPolicies(actor.organizationId);
    const balances = this.store.getBalancesForEmployee(actor.organizationId, actor.employeeId);
    const lower = payload.prompt.toLowerCase();

    if (payload.mode === 'HR_INTELLIGENCE') {
      if (!hasPermission(actor.role, 'ai:hr_intelligence')) {
        return {
          mode: payload.mode,
          provider: 'deterministic-grounded',
          disclaimer: 'Access restricted: HR Intelligence insights require HR, Director, or Organization Owner permissions.',
          answer: 'You do not have permission to query organization-wide workforce analytics. Switch to Policy Assistant for personal policy guidance.',
          citations: [],
        };
      }
      const summary = this.store.getReportsSummary(actor);
      return {
        mode: payload.mode,
        provider: process.env.OPENAI_API_KEY ? 'openai-ready-fallback' : 'deterministic-grounded',
        disclaimer: 'Evidence-based summary derived from authorized LeaveFlow records. Human HR review remains authoritative.',
        answer: [
          `Across ${summary.totalEmployees} active employees, ${summary.activeOnLeaveToday} team member(s) are currently on leave today and ${summary.pendingApplications} application(s) await approval.`,
          `Average approval turnaround is ${summary.avgApprovalTurnaroundHours} hours, with ${summary.totalApprovedDaysYtd} approved leave days recorded year-to-date.`,
          summary.overdueRtwCount > 0
            ? `Action recommended: ${summary.overdueRtwCount} return-to-work confirmation(s) remain pending submission.`
            : 'All completed leaves have up-to-date return-to-work records.',
        ].join(' '),
        citations: ['ReportsSummary (Organization Scoped)', 'ReturnToWork Ledger'],
      };
    }

    if (payload.mode === 'SIMULATOR' && payload.categoryCode && payload.startDate && payload.endDate) {
      const check = this.store.checkEligibility(actor, {
        categoryCode: payload.categoryCode,
        startDate: payload.startDate,
        endDate: payload.endDate,
      });
      const holidaysNote = check.workingDayBreakdown.holidayDaysExcluded.length
        ? `Public holiday(s) automatically excluded: ${check.workingDayBreakdown.holidayDaysExcluded.map((h) => `${h.name} (${h.date})`).join(', ')}.`
        : 'No public holidays fall inside the requested window.';
      return {
        mode: payload.mode,
        provider: 'deterministic-grounded',
        disclaimer: 'Simulation explains authoritative LeaveFlow policy engine output; final approval remains with authorized managers/HR.',
        answer: [
          `Outcome: ${check.overallStatus.replace(/_/g, ' ')}.`,
          `Requested ${check.categoryName} from ${payload.startDate} to ${payload.endDate} counts as ${check.workingDayBreakdown.workingDays} working day(s) (expected return: ${check.workingDayBreakdown.expectedReturnDate}). ${holidaysNote}`,
          check.eligibility.passed ? 'Eligibility checks passed.' : `Eligibility blocker(s): ${check.eligibility.reasons.join(' ')}`,
          check.balance.isUnlimitedOrPerEvent
            ? 'This category is event-based or unpaid and does not deduct from a capped annual pool.'
            : `Balance impact: ${check.balance.availableDays} available → ${check.balance.projectedRemainingDays} projected remaining.`,
          check.scheduling.warnings.length
            ? `Scheduling notes: ${check.scheduling.warnings.join(' ')}`
            : 'No team capacity or notice conflicts detected.',
        ].join('\n\n'),
        citations: [`${check.categoryName} Policy`, `Workflow: ${check.approvalRequirement.workflowName}`],
        simulation: check,
      };
    }

    // Policy Assistant
    const matchedPolicy =
      policies.find((p) => lower.includes(p.name.toLowerCase()) || lower.includes(p.categoryCode.toLowerCase())) ??
      policies.find((p) => lower.includes('rest') || lower.includes('carry') || lower.includes('balance') ? p.categoryCode === 'ANNUAL' : false);

    if (matchedPolicy) {
      const bal = balances.find((b) => b.categoryCode === matchedPolicy.categoryCode);
      return {
        mode: 'POLICY',
        provider: 'deterministic-grounded',
        disclaimer: 'Grounded in approved organizational policy. Official decisions remain subject to policy rules and human review.',
        answer: [
          `**${matchedPolicy.name}**: ${matchedPolicy.description}`,
          `Entitlement: ${matchedPolicy.annualEntitlementDays} day(s) (${matchedPolicy.accrualMethod.toLowerCase()} accrual). Carry-forward limit: ${matchedPolicy.maxCarryForwardDays} day(s). Minimum advance notice: ${matchedPolicy.minNoticeDays} day(s).`,
          matchedPolicy.allowedDuringProbation
            ? 'Available during probation' + (matchedPolicy.probationMaxDays ? ` (capped at ${matchedPolicy.probationMaxDays} days).` : '.')
            : 'Not permitted during probation.',
          matchedPolicy.requiresSupportingDocument
            ? `Supporting document required: ${matchedPolicy.documentDescription || 'Yes.'}`
            : matchedPolicy.documentRequiredAfterDays
              ? `Supporting document required after ${matchedPolicy.documentRequiredAfterDays} consecutive day(s).`
              : 'No supporting document required by default.',
          bal && matchedPolicy.accrualMethod !== 'PER_EVENT'
            ? `Your current available balance: ${bal.availableDays} day(s) (${bal.usedDays} used, ${bal.pendingDays} pending).`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n'),
        citations: [`Policy: ${matchedPolicy.name}`, 'Kenya Employment Act Baseline'],
      };
    }

    const annual = balances.find((b) => b.categoryCode === 'ANNUAL');
    return {
      mode: 'POLICY',
      provider: 'deterministic-grounded',
      disclaimer: 'Grounded in approved organizational policy. AI never alters balances or approves requests.',
      answer: `I can help interpret any of your organization's 12 leave categories (Annual, Sick, Maternity, Paternity, Compassionate, Bereavement, Unpaid, Study, Emergency, Marriage, Adoption, TOIL). As a quick note, you currently have ${annual?.availableDays ?? 0} available Annual Leave day(s) remaining—remember, you've got to rest! Try asking about carry-forward rules, sick leave medical certificates, or probation eligibility.`,
      citations: ['Organizational Leave Policy Handbook'],
    };
  }
}
