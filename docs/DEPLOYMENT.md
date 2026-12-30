# LeaveFlow — Deployment Guide

## 1. Multi-Tenant SaaS Edition

Recommended production topology:
- **Frontend (`apps/web`):** Deploy to **Vercel** with `NEXT_PUBLIC_API_URL` pointing to your managed NestJS API.
- **Backend (`apps/api`):** Deploy to managed container infrastructure (Railway, Render, Fly.io, AWS ECS, or GCP Cloud Run).
- **Database & Services:** Provision a **Supabase** project:
  1. Push Prisma schema: `npx prisma db push`
  2. Apply RLS & private storage policies: run `supabase/migrations/0001_rls_and_storage.sql`
  3. Enable Supabase Auth (email verification + optional MFA for privileged roles).
- **Environment variables:**
  - `DEPLOYMENT_MODE=saas`
  - `DEMO_IN_MEMORY_MODE=false`
  - `DATABASE_URL` and `DIRECT_URL`
  - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `REDIS_URL` (for BullMQ notifications and SLA escalation queues)
  - `OPENAI_API_KEY` (optional — activates live LLM phrasing on top of grounded policy output)

## 2. Dedicated Company Edition

For organizations requiring independently hosted environments:
1. Provision a dedicated database and Supabase project (or self-hosted PostgreSQL with RLS enabled).
2. Set `DEPLOYMENT_MODE=dedicated` and `DEDICATED_ORG_ID=<org-slug>`.
3. Deploy the exact same container image and Next.js build with organization-specific branding, SMTP/email settings, and public holiday calendar.

## 3. Production Readiness Checklist

- [ ] Switch `DEMO_IN_MEMORY_MODE=false` and connect Prisma PostgreSQL repository.
- [ ] Verify JWT signature validation against Supabase JWKS in NestJS guard.
- [ ] Confirm PostgreSQL RLS policies with cross-tenant negative integration tests.
- [ ] Configure Playwright PDF worker to store immutable PDFs in `leaveflow-documents` private bucket and serve time-limited signed URLs.
- [ ] Configure automated encrypted backups and retention policies per applicable privacy laws.
