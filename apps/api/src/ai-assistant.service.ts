import { Injectable } from '@nestjs/common';
import { hasPermission, LEAVE_CATEGORY_LABELS, LeaveCategoryCode } from '@leaveflow/shared';
import { LeaveFlowStoreService, RequestActor } from './store.service';

export type AiAssistantMode =
  | 'POLICY'
  | 'SIMULATOR'
  | 'HR_INTELLIGENCE'
  | 'FORECASTING'
  | 'DOCUMENT_ASSISTANT';

@Injectable()
export class AiAssistantService {
  constructor(private readonly store: LeaveFlowStoreService) {}

  private async tryOpenAiPolish(params: {
    systemContext: string;
    userPrompt: string;
    fallbackAnswer: string;
  }): Promise<{ answer: string; provider: string }> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return { answer: params.fallbackAnswer, provider: 'deterministic-grounded' };
    }
    try {
      const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You are LeaveFlow AI, a strictly assistive HR & Leave Management layer. NEVER invent policy rules, approve/reject leave, or alter balances. Rephrase and synthesize ONLY the grounded facts supplied below.\n\n' +
                params.systemContext,
            },
            { role: 'user', content: params.userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        return { answer: params.fallbackAnswer, provider: 'openai-fallback' };
      }
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = json.choices?.[0]?.message?.content?.trim();
      if (!text) {
        return { answer: params.fallbackAnswer, provider: 'openai-fallback' };
      }
      return { answer: text, provider: `openai:${model}` };
    } catch {
      return { answer: params.fallbackAnswer, provider: 'openai-fallback' };
    }
  }

  /**
   * Assistive AI Layer grounded strictly in authoritative policy engine results
   * and role-scoped organizational data. Never overrides policy or human approvers.
   */
  async ask(
    actor: RequestActor,
    payload: {
      mode: AiAssistantMode;
      prompt: string;
      categoryCode?: LeaveCategoryCode;
      startDate?: string;
      endDate?: string;
      documentType?: 'POLICY_SUMMARY' | 'MEMO' | 'EXEC_REPORT';
    },
  ) {
    const policies = this.store.getPolicies(actor.organizationId);
    const balances = this.store.getBalancesForEmployee(actor.organizationId, actor.employeeId);
    const org = this.store.getOrganization(actor.organizationId);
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
      const fallback = [
        `Across ${summary.totalEmployees} active employees, ${summary.activeOnLeaveToday} team member(s) are currently on leave today and ${summary.pendingApplications} application(s) await approval.`,
        `Average approval turnaround is ${summary.avgApprovalTurnaroundHours} hours, with ${summary.totalApprovedDaysYtd} approved leave days recorded year-to-date.`,
        summary.overdueRtwCount > 0
          ? `Action recommended: ${summary.overdueRtwCount} return-to-work confirmation(s) remain pending submission.`
          : 'All completed leaves have up-to-date return-to-work records.',
      ].join(' ');
      const polished = await this.tryOpenAiPolish({
        systemContext: JSON.stringify(summary),
        userPrompt: payload.prompt,
        fallbackAnswer: fallback,
      });
      return {
        mode: payload.mode,
        provider: polished.provider,
        disclaimer: 'Evidence-based summary derived from authorized LeaveFlow records. Human HR review remains authoritative.',
        answer: polished.answer,
        citations: ['ReportsSummary (Organization Scoped)', 'ReturnToWork Ledger'],
      };
    }

    if (payload.mode === 'FORECASTING') {
      if (!hasPermission(actor.role, 'ai:hr_intelligence')) {
        return {
          mode: payload.mode,
          provider: 'deterministic-grounded',
          disclaimer: 'Access restricted to HR, Director, and Organization Owner roles.',
          answer: 'You do not have permission to view organization-wide workforce forecasting.',
          citations: [],
        };
      }
      const forecast = this.store.getWorkforceForecast(actor);
      const lines = [
        `Overall Staffing Risk Level: ${forecast.riskLevel}.`,
        forecast.summary,
        ...forecast.peakOverlapAlerts.map(
          (a) => `• ${a.departmentName}: ${a.upcomingAbsentCount}/${a.headcount} (${a.projectedAbsencePct}%) — ${a.recommendation}`,
        ),
        ...forecast.approvalBottlenecks.map(
          (b) => `• Bottleneck: ${b.approverName} has ${b.pendingCount} pending review(s) (oldest: ${b.oldestPendingHours}h).`,
        ),
      ];
      const polished = await this.tryOpenAiPolish({
        systemContext: JSON.stringify(forecast),
        userPrompt: payload.prompt || 'Summarize upcoming leave demand and bottlenecks.',
        fallbackAnswer: lines.join('\n\n'),
      });
      return {
        mode: payload.mode,
        provider: polished.provider,
        disclaimer: 'Forecast derived deterministically from approved/pending LeaveFlow schedules and SLA queues.',
        answer: polished.answer,
        citations: ['WorkforceForecast Engine', 'Approval SLA Queue'],
        forecast,
      };
    }

    if (payload.mode === 'DOCUMENT_ASSISTANT') {
      const cat = payload.categoryCode || 'ANNUAL';
      const policy = policies.find((p) => p.categoryCode === cat) ?? policies[0];
      const summary = hasPermission(actor.role, 'ai:hr_intelligence') ? this.store.getReportsSummary(actor) : null;
      const docType = payload.documentType || (lower.includes('memo') ? 'MEMO' : lower.includes('report') ? 'EXEC_REPORT' : 'POLICY_SUMMARY');
      const orgName = org?.name ?? 'Organization';
      const draft =
        docType === 'EXEC_REPORT' && summary
          ? `EXECUTIVE LEAVE BRIEF — ${orgName}\nPrepared on: ${new Date().toISOString().slice(0, 10)}\n\n• Active Workforce: ${summary.totalEmployees} employees (${summary.activeOnLeaveToday} on leave today)\n• Pending Approvals: ${summary.pendingApplications} request(s)\n• Avg Approval Turnaround: ${summary.avgApprovalTurnaroundHours} hour(s)\n• Approved Leave Days YTD: ${summary.totalApprovedDaysYtd} day(s)\n• Outstanding RTW Confirmations: ${summary.overdueRtwCount}\n\nNote: You've got to rest — consistent rest scheduling reduces burnout and unplanned absenteeism.`
          : docType === 'MEMO'
            ? `MEMORANDUM — ${orgName}\nSubject: Reminder — ${LEAVE_CATEGORY_LABELS[policy.categoryCode]} Planning & Notice\nDate: ${new Date().toISOString().slice(0, 10)}\n\nDear Team,\n\nPlease plan your upcoming ${policy.name} applications in LeaveFlow at least ${policy.minNoticeDays} day(s) in advance. Up to ${policy.maxCarryForwardDays} unused day(s) may carry forward per policy.\n\nRemember: You've got to rest!\n\nPeople & Culture`
            : `POLICY DRAFT — ${policy.name} (${orgName})\nStatus: DRAFT (Requires authorized HR review before publication)\n\n1. Overview: ${policy.description}\n2. Entitlement: ${policy.annualEntitlementDays} day(s) (${policy.accrualMethod.toLowerCase()} accrual).\n3. Probation: ${policy.allowedDuringProbation ? 'Eligible during probation' : 'Not eligible during probation'}.\n4. Notice & Carry-Forward: ${policy.minNoticeDays} day(s) minimum notice; max carry-forward ${policy.maxCarryForwardDays} day(s).\n5. Documentation: ${policy.requiresSupportingDocument ? policy.documentDescription || 'Supporting document required.' : policy.documentRequiredAfterDays ? `Required after ${policy.documentRequiredAfterDays} consecutive day(s).` : 'Optional unless requested.'}\n6. Return-to-Work: ${policy.rtwRequired ? 'Mandatory confirmation and HR verification.' : 'Not mandatory.'}`;

      const polished = await this.tryOpenAiPolish({
        systemContext: draft,
        userPrompt: payload.prompt || `Draft a clean ${docType} for ${policy.name}.`,
        fallbackAnswer: draft,
      });
      return {
        mode: payload.mode,
        provider: polished.provider,
        disclaimer: 'DRAFT ONLY — Official organizational policies and correspondence require authorized human review before becoming authoritative.',
        answer: polished.answer,
        citations: [`Policy: ${policy.name}`, 'Drafting Template Engine'],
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
      const fallback = [
        `Outcome: ${check.overallStatus.replace(/_/g, ' ')}.`,
        `Requested ${check.categoryName} from ${payload.startDate} to ${payload.endDate} counts as ${check.workingDayBreakdown.workingDays} working day(s) (expected return: ${check.workingDayBreakdown.expectedReturnDate}). ${holidaysNote}`,
        check.eligibility.passed ? 'Eligibility checks passed.' : `Eligibility blocker(s): ${check.eligibility.reasons.join(' ')}`,
        check.balance.isUnlimitedOrPerEvent
          ? 'This category is event-based or unpaid and does not deduct from a capped annual pool.'
          : `Balance impact: ${check.balance.availableDays} available → ${check.balance.projectedRemainingDays} projected remaining.`,
        check.scheduling.warnings.length
          ? `Scheduling notes: ${check.scheduling.warnings.join(' ')}`
          : 'No team capacity or notice conflicts detected.',
      ].join('\n\n');
      const polished = await this.tryOpenAiPolish({
        systemContext: JSON.stringify(check),
        userPrompt: payload.prompt,
        fallbackAnswer: fallback,
      });
      return {
        mode: payload.mode,
        provider: polished.provider,
        disclaimer: 'Simulation explains authoritative LeaveFlow policy engine output; final approval remains with authorized managers/HR.',
        answer: polished.answer,
        citations: [`${check.categoryName} Policy`, `Workflow: ${check.approvalRequirement.workflowName}`],
        simulation: check,
      };
    }

    // Policy Assistant
    const matchedPolicy =
      policies.find((p) => lower.includes(p.name.toLowerCase()) || lower.includes(p.categoryCode.toLowerCase())) ??
      policies.find((p) => (lower.includes('rest') || lower.includes('carry') || lower.includes('balance') ? p.categoryCode === 'ANNUAL' : false));

    if (matchedPolicy) {
      const bal = balances.find((b) => b.categoryCode === matchedPolicy.categoryCode);
      const fallback = [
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
        .join('\n\n');
      const polished = await this.tryOpenAiPolish({
        systemContext: fallback,
        userPrompt: payload.prompt,
        fallbackAnswer: fallback,
      });
      return {
        mode: 'POLICY',
        provider: polished.provider,
        disclaimer: 'Grounded in approved organizational policy. Official decisions remain subject to policy rules and human review.',
        answer: polished.answer,
        citations: [`Policy: ${matchedPolicy.name}`, 'Kenya Employment Act Baseline'],
      };
    }

    const annual = balances.find((b) => b.categoryCode === 'ANNUAL');
    const defaultAnswer = `I can help interpret any of your organization's 12 leave categories (Annual, Sick, Maternity, Paternity, Compassionate, Bereavement, Unpaid, Study, Emergency, Marriage, Adoption, TOIL). As a quick note, you currently have ${annual?.availableDays ?? 0} available Annual Leave day(s) remaining—remember, you've got to rest! Try asking about carry-forward rules, sick leave medical certificates, or probation eligibility.`;
    const polished = await this.tryOpenAiPolish({
      systemContext: JSON.stringify({ availableAnnualDays: annual?.availableDays ?? 0, policyCount: policies.length }),
      userPrompt: payload.prompt,
      fallbackAnswer: defaultAnswer,
    });
    return {
      mode: 'POLICY',
      provider: polished.provider,
      disclaimer: 'Grounded in approved organizational policy. AI never alters balances or approves requests.',
      answer: polished.answer,
      citations: ['Organizational Leave Policy Handbook'],
    };
  }
}
