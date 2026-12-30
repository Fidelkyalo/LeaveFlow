# LeaveFlow - Technical Architecture

## Design Principles

1. **Deterministic Policy Authority:** All leave eligibility checks, working-day counts, balance reservations, and approval routing live in `@leaveflow/shared` and are enforced server-side in NestJS (`apps/api`). AI is strictly an assistive explanation & intelligence layer.
2. **Defense-in-Depth Multi-Tenancy:** Every tenant-scoped record carries `organizationId`. Isolation is enforced at:
   - API request context resolution (`x-org-id` in local dev; verified Supabase JWT claims in production).
   - PostgreSQL Row Level Security (`supabase/migrations/0001_rls_and_storage.sql`).
   - Private Supabase Storage bucket paths (`<organizationId>/<applicationId>/<filename>`).
3. **Dual Deployment Modes:** A single codebase powers both:
   - **Multi-Tenant SaaS Edition** (`DEPLOYMENT_MODE=saas`)
   - **Dedicated Company Edition** (`DEPLOYMENT_MODE=dedicated`)
4. **Permanent Case File Immutability:** Every leave application appends structured `CaseTimelineEvent` entries and corresponding `AuditLog` entries for compliance and HR audits.

## Layer Overview

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend & PWA | Next.js 15, React 19, TypeScript, Tailwind CSS | Responsive UI, RTL switching, dashboards, eligibility UX, letter preview, offline manifest |
| Core API | NestJS 10, Express, TypeScript | Business logic, RBAC enforcement, workflows, official letter generation, AI boundary |
| Domain Engine | `@leaveflow/shared` | Working-day calculator, eligibility engine, 12 policies, 9 RBAC roles, 21 languages metadata |
| Database | Supabase PostgreSQL + Prisma | Relational persistence, constraints, RLS tenant isolation |
| Storage | Supabase Storage (private bucket) | Medical certificates, supporting documents, generated PDFs |
| Async Jobs (Prod) | Redis + BullMQ | Notification dispatch, SLA escalations, accrual jobs, PDF rendering |
| PDF Export (Prod) | Playwright | Renders `OfficialLetter.htmlContent` to signed A4 PDF archives |
| AI Layer (Prod) | OpenAI API | Explains policy engine results & summarizes authorized HR analytics |

## Kenya Compliance Considerations

- Baseline statutory policies modeled around the **Kenya Employment Act** (21 working days annual leave, 90 calendar days maternity leave, 14 calendar days paternity leave, national public holidays calendar).
- Architecture aligns with **Kenya Data Protection Act, 2019** principles: least-privilege RBAC, private document storage, audit trails, and explicit access restriction on sensitive employee records.
