-- =============================================================================
-- LeaveFlow - Supabase PostgreSQL Row Level Security (RLS) & Privacy Policies
-- Aligned with multi-tenant isolation & Kenya Data Protection Act, 2019
-- =============================================================================

-- Helper functions reading authenticated JWT claims set by Supabase Auth / API gateway
create or replace function public.current_org_id()
returns text
language sql
stable
as $$
  select coalesce(
    current_setting('request.jwt.claims', true)::jsonb ->> 'organization_id',
    current_setting('app.current_organization_id', true)
  );
$$;

create or replace function public.current_employee_id()
returns text
language sql
stable
as $$
  select coalesce(
    current_setting('request.jwt.claims', true)::jsonb ->> 'employee_id',
    current_setting('app.current_employee_id', true)
  );
$$;

create or replace function public.current_user_role()
returns text
language sql
stable
as $$
  select coalesce(
    current_setting('request.jwt.claims', true)::jsonb ->> 'user_role',
    current_setting('app.current_user_role', true)
  );
$$;

-- Enable Row Level Security on every tenant-scoped table
alter table if exists "Organization" enable row level security;
alter table if exists "Department" enable row level security;
alter table if exists "Employee" enable row level security;
alter table if exists "LeavePolicy" enable row level security;
alter table if exists "LeaveBalance" enable row level security;
alter table if exists "ApprovalWorkflow" enable row level security;
alter table if exists "LeaveApplication" enable row level security;
alter table if exists "ApprovalStep" enable row level security;
alter table if exists "SupportingDocument" enable row level security;
alter table if exists "OfficialLetter" enable row level security;
alter table if exists "ReturnToWorkRecord" enable row level security;
alter table if exists "CaseTimelineEvent" enable row level security;
alter table if exists "Notification" enable row level security;
alter table if exists "AuditLog" enable row level security;

-- Tenant Isolation Policies
drop policy if exists org_isolation_select on "Organization";
create policy org_isolation_select on "Organization"
  for select using (id = public.current_org_id() or public.current_user_role() = 'PLATFORM_SUPER_ADMIN');

drop policy if exists dept_tenant_isolation on "Department";
create policy dept_tenant_isolation on "Department"
  for all using ("organizationId" = public.current_org_id());

drop policy if exists employee_tenant_isolation on "Employee";
create policy employee_tenant_isolation on "Employee"
  for select using ("organizationId" = public.current_org_id());

drop policy if exists policy_tenant_isolation on "LeavePolicy";
create policy policy_tenant_isolation on "LeavePolicy"
  for select using ("organizationId" = public.current_org_id());

drop policy if exists balance_access_policy on "LeaveBalance";
create policy balance_access_policy on "LeaveBalance"
  for select using (
    "organizationId" = public.current_org_id()
    and (
      "employeeId" = public.current_employee_id()
      or public.current_user_role() in ('ORGANIZATION_OWNER', 'HR_ADMIN', 'HR_MANAGER', 'DIRECTOR', 'AUDITOR')
    )
  );

drop policy if exists application_access_policy on "LeaveApplication";
create policy application_access_policy on "LeaveApplication"
  for select using (
    "organizationId" = public.current_org_id()
    and (
      "employeeId" = public.current_employee_id()
      or public.current_user_role() in ('ORGANIZATION_OWNER', 'HR_ADMIN', 'HR_MANAGER', 'DIRECTOR', 'DEPARTMENT_HEAD', 'LINE_MANAGER', 'AUDITOR')
    )
  );

drop policy if exists notification_own_policy on "Notification";
create policy notification_own_policy on "Notification"
  for all using (
    "organizationId" = public.current_org_id()
    and "recipientEmployeeId" = public.current_employee_id()
  );

drop policy if exists audit_read_policy on "AuditLog";
create policy audit_read_policy on "AuditLog"
  for select using (
    "organizationId" = public.current_org_id()
    and public.current_user_role() in ('ORGANIZATION_OWNER', 'HR_ADMIN', 'HR_MANAGER', 'AUDITOR', 'PLATFORM_SUPER_ADMIN')
  );

-- Private Storage Bucket Setup (executed in Supabase SQL editor)
insert into storage.buckets (id, name, public)
values ('leaveflow-documents', 'leaveflow-documents', false)
on conflict (id) do nothing;

-- Restrict document downloads to the owning tenant folder prefix: <organizationId>/<applicationId>/<filename>
drop policy if exists "leaveflow_private_docs_select" on storage.objects;
create policy "leaveflow_private_docs_select" on storage.objects
  for select using (
    bucket_id = 'leaveflow-documents'
    and (storage.foldername(name))[1] = public.current_org_id()
  );

drop policy if exists "leaveflow_private_docs_insert" on storage.objects;
create policy "leaveflow_private_docs_insert" on storage.objects
  for insert with check (
    bucket_id = 'leaveflow-documents'
    and (storage.foldername(name))[1] = public.current_org_id()
  );
