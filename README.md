# LeaveFlow

> **You've got to rest, {Employee's Name}.**

LeaveFlow is a cloud-based, multi-tenant Human Resource and Leave Management SaaS platform built with a modular TypeScript monorepo. Initial market focus: **Kenya** (Employment Act baseline + Kenya Data Protection Act, 2019 alignment). Designed globally with **21-language metadata & RTL architecture**.

---

## Monorepo Structure

```text
LeaveFlow/
├── apps/
│   ├── web/              # Next.js 15 + React 19 + Tailwind CSS responsive web app & PWA
│   └── api/              # NestJS modular REST API (business logic, workflows, letters, AI layer)
├── packages/
│   └── shared/           # Authoritative policy engine, working-day calculator, RBAC, types & seed data
├── prisma/
│   └── schema.prisma     # Full multi-tenant PostgreSQL schema
├── supabase/
│   └── migrations/
│       └── 0001_rls_and_storage.sql  # Row Level Security (RLS) & private storage bucket policies
└── docs/
    ├── ARCHITECTURE.md   # Technical & security architecture
    └── DEPLOYMENT.md     # Multi-tenant SaaS vs Dedicated Company deployment guide
```

---

## Quick Start (Local Development)

Requires **Node.js 20+** and **npm 10+**.

```bash
# 1. Install workspace dependencies
npm install

# 2. Build shared package, API, and web app
npm run build

# 3. Run unit tests (shared policy engine + NestJS workflow tests)
npm test

# 4. Run NestJS API (http://localhost:4000/api/v1)
npm run dev:api

# 5. In a second terminal, run Next.js Web App (http://localhost:3000)
npm run dev:web
```

> **Note:** LeaveFlow runs cleanly in **zero-dependency dev mode** without requiring live Supabase, Redis, or OpenAI credentials first. Configure `.env` (from [.env.example](.env.example)) when connecting PostgreSQL/Prisma, Supabase Auth/Storage/Realtime, Redis/BullMQ, or OpenAI API.

---

## Key Capabilities Implemented in This Milestone

- **Authoritative Eligibility Checker (`@leaveflow/shared`):** Explicitly separates (1) Policy Eligibility, (2) Available Balance, (3) Scheduling Availability, and (4) Approval Requirements.
- **Working-Day Calculator:** Excludes weekends and configured **Kenyan public holidays (2026)** and accurately shifts the expected return-to-work date (e.g., Mashujaa Day on Oct 20).
- **12 Configurable Leave Categories:** Annual, Sick, Maternity, Paternity, Compassionate, Bereavement, Unpaid, Study, Emergency, Marriage, Adoption, and Time Off in Lieu (TOIL).
- **9 RBAC Roles & Permission Matrix:** Platform Super Admin, Organization Owner, HR Admin, HR Manager, Director, Department Head, Line Manager, Employee, and Auditor.
- **Configurable Approval Workflows:** Sequential/conditional routing, approve/reject/request-info/delegate actions, escalation SLAs.
- **Automated Official Letters:** Branded HTML approval & rejection letters (print/PDF-ready, designed for Playwright PDF export).
- **Permanent Digital Case Files:** Full chronological audit timeline linking applications, decisions, official letters, and RTW records.
- **Return-to-Work (RTW) & HR Verification:** Tracks early/late returns before closing cases or adjusting balances.
- **Multilingual & RTL Ready (All 21 Global Languages):** Active UI language selector across all 21 proposal languages (`en`, `sw`, `fr`, `ar`, `zh`, `hi`, `es`, `bn`, `pt`, `ru`, `id`, `ur`, `de`, `ja`, `pcm`, `ar-EG`, `mr`, `vi`, `te`, `ha`, `tr`), live RTL layout flipping (`ar`, `ur`, `ar-EG`), localized Official Letters, and a **Policy Translation Human-Review Workflow** (`DRAFT` → `REVIEWED` → `AUTHORITATIVE`).
- **Assistive AI Layer (OpenAI-Ready):** Policy Assistant, Application Simulator, HR Intelligence, **Workforce Forecasting** (overlap risk + SLA bottlenecks), and **Document Assistant** (policy drafts, memos, executive reports). Uses live OpenAI API when `OPENAI_API_KEY` is set, grounded strictly in deterministic policy engine output.
- **Commercial SaaS & Dedicated Packaging:** **Platform Super Admin Console** with live **Organization Onboarding Wizard**, multi-stage production Dockerfiles (`apps/api/Dockerfile`, `apps/web/Dockerfile`), `vercel.json`, `docker-compose.yml`, and **GitHub Actions CI** (`.github/workflows/ci.yml`).
- **Analytics & Governance:** Department/date-range filtered reports with visual trend & category charts, CSV & print/PDF export, Workflow Builder, Bulk Employee CSV Import, private HMAC-signed document vault, OWASP headers & rate limiting, and immutable Compliance Audit Trail.
- **Database & Security Foundation:** Complete Prisma PostgreSQL schema, `prisma/seed.ts`, and Supabase Row Level Security + private storage bucket migration.
