# LeaveFlow - REST API Reference (`/api/v1`)

Base URL (local dev): `http://localhost:4000/api/v1`

## Authentication & Tenant Context

- **Production:** Pass `Authorization: Bearer <supabase-jwt>` containing `organization_id`, `employee_id`, and `user_role` claims.
- **Local Demo Mode:** Pass headers `x-org-id` (e.g. `org-savannah-tech`) and `x-employee-id` (e.g. `emp-amara`).
- **Security Headers & Rate Limiting:** All responses include OWASP security headers and a sliding-window per-IP rate limiter (`RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`).

## Endpoints

| Method | Endpoint | Purpose | Required Role / Permission |
| --- | --- | --- | --- |
| `GET` | `/health` | Service health check | Public |
| `GET` | `/bootstrap` | Load org, active user, employees, departments, policies, workflows, holidays & balances | Authenticated |
| `PATCH` | `/organization/branding` | Update letterhead title, colors, reference prefix & signatory | `org:manage` / `documents:configure` |
| `GET` | `/departments` | List organization departments | Authenticated |
| `GET` | `/employees` | List organization employees | Authenticated |
| `POST` | `/employees` | Create employee and seed baseline Annual & Sick balances | `employees:manage` |
| `PATCH` | `/employees/:id` | Update employee role, department, manager or employment status | `employees:manage` |
| `POST` | `/employees/bulk` | Bulk import employees from structured CSV rows | `employees:manage` |
| `GET` | `/holidays` | List national + custom organization holidays | Authenticated |
| `POST` | `/holidays` | Add custom organization holiday | `policies:manage` |
| `DELETE` | `/holidays/:id` | Delete custom organization holiday | `policies:manage` |
| `GET` | `/policies` | List all 12 leave policies | Authenticated |
| `PATCH` | `/policies/:categoryCode` | Edit policy rules (entitlement, carry-forward, notice, probation, HR review) | `policies:manage` |
| `GET` | `/workflows` | List approval workflows | Authenticated |
| `POST` | `/workflows` | Create sequential, parallel or conditional workflow | `workflows:manage` |
| `DELETE` | `/workflows/:id` | Delete non-default workflow | `workflows:manage` |
| `GET` | `/balances?employeeId=` | Retrieve computed available/used/pending/adjusted leave balances | Authenticated |
| `POST` | `/balances/adjust` | Apply audited HR balance adjustment with mandatory reason | `policies:manage` |
| `POST` | `/eligibility/check` | Authoritative 4-part eligibility evaluation | Authenticated |
| `GET` | `/applications` | List scoped leave applications | Role-scoped (`own` / `team` / `all`) |
| `GET` | `/applications/:id` | Retrieve single permanent case file | Role-scoped |
| `GET` | `/applications/:id/export` | Export permanent case file archive JSON | Role-scoped |
| `POST` | `/applications` | Submit leave application (validates against policy engine) | `leave:apply` |
| `POST` | `/applications/:id/decision` | `APPROVE`, `REJECT`, `REQUEST_INFO`, or `DELEGATE` | `leave:approve` |
| `POST` | `/applications/:id/reply-info` | Reply to an approver information request | Applicant / Approver |
| `POST` | `/applications/:id/documents` | Upload private document to Supabase Storage or local signed vault | Applicant / HR |
| `GET` | `/applications/:id/documents/:docId/signed-url` | Generate time-limited HMAC signed download URL | Role-scoped |
| `GET` | `/documents/download?key=&exp=&sig=` | Serve verified private document within expiry window | Signed URL |
| `POST` | `/applications/:id/rtw/submit` | Submit employee Return-to-Work confirmation | Applicant / HR |
| `POST` | `/applications/:id/rtw/verify` | Verify RTW, apply optional adjustment & close case file | `rtw:verify` |
| `GET` | `/notifications` | Fetch recipient notifications | Authenticated |
| `POST` | `/notifications/read-all` | Mark all notifications read | Authenticated |
| `POST` | `/notifications/:id/read` | Mark notification read | Authenticated |
| `GET` | `/reports/summary?departmentId=&startDate=&endDate=` | Filtered organization leave analytics & trend data | Authenticated |
| `GET` | `/ai/forecast` | Workforce staffing overlap alerts, SLA bottlenecks & seasonal demand | `ai:hr_intelligence` |
| `GET` | `/policies/translations?categoryCode=` | List policy translation review records (`DRAFT` / `REVIEWED` / `AUTHORITATIVE`) | Authenticated |
| `PATCH` | `/policies/translations/:categoryCode/:locale` | Promote policy translation review status | `policies:manage` |
| `GET` | `/platform/tenants` | List all provisioned SaaS & Dedicated tenant organizations | Platform Admin |
| `POST` | `/platform/organizations` | Onboard a new isolated organization with owner & 12 baseline policies | Platform Admin / Onboarding |
| `GET` | `/audit-logs` | Immutable audit log entries | `audit:read` |
| `GET` | `/system/jobs` | Inspect BullMQ/in-process background job queue | `audit:read` / `org:manage` |
| `POST` | `/ai/assistant` | Assistive AI (`POLICY`, `SIMULATOR`, `HR_INTELLIGENCE`, `FORECASTING`, `DOCUMENT_ASSISTANT`; live OpenAI when `OPENAI_API_KEY` is set) | Role-scoped |
