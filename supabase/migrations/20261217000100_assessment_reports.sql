create table public.assessment_reports (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null references auth.users(id) on delete cascade,
    idempotency_key uuid not null,
    kind text not null check (kind in ('quick', 'advanced')),
    created_at timestamptz not null default now(),
    schema_version smallint not null default 1 check (schema_version > 0),
    inputs jsonb not null check (jsonb_typeof(inputs) = 'object'),
    result jsonb not null check (jsonb_typeof(result) = 'object'),
    soh_percent double precision generated always as (
        case kind
            when 'quick' then (result ->> 'soh_percent')::double precision
            when 'advanced' then (result ->> 'predicted_soh_percent')::double precision
        end
    ) stored not null,
    unique (owner_id, idempotency_key)
);

create index assessment_reports_history_idx
    on public.assessment_reports (owner_id, created_at desc, id desc);

alter table public.assessment_reports enable row level security;
revoke all on public.assessment_reports from public, anon, authenticated;
grant select, delete on public.assessment_reports to authenticated;
grant select, insert on public.assessment_reports to service_role;

create policy read_own_assessment_reports on public.assessment_reports
    for select to authenticated using ((select auth.uid()) = owner_id);

create policy delete_own_assessment_reports on public.assessment_reports
    for delete to authenticated using ((select auth.uid()) = owner_id);
