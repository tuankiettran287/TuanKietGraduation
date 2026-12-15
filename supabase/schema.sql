-- Idempotent Supabase Postgres schema for Graduation Invitation RSVP submissions.
-- Run this script once in Supabase Dashboard -> SQL Editor (safe to re-run).
-- Guest responses remain private: RLS is enabled and anonymous/authenticated client access is revoked.
-- Only the server-side Vercel Function using SUPABASE_SERVICE_ROLE_KEY (service_role) may read/write.

create table if not exists public.rsvp_submissions (
  id uuid constraint rsvp_submissions_pkey primary key,
  guest_name text not null check (char_length(guest_name) between 1 and 100),
  attendance text not null check (attendance in ('attending', 'wishes', 'tentative')),
  guests_count integer not null check (
    (attendance = 'attending' and guests_count between 1 and 10)
    or (attendance in ('wishes', 'tentative') and guests_count = 0)
  ),
  message text not null default '' check (char_length(message) <= 2000),
  invitation_to text not null default '' check (char_length(invitation_to) <= 120),
  template_id text not null default '' check (template_id in ('', 'formal', 'friends', 'family')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rsvp_submissions_updated_at_idx
  on public.rsvp_submissions (updated_at desc);

-- Lock down direct client access: no anon/authenticated policies and explicit privilege revocations.
alter table public.rsvp_submissions enable row level security;

revoke all on table public.rsvp_submissions from public, anon, authenticated;
grant select, insert, update, delete on table public.rsvp_submissions to service_role;

-- Atomic upsert by submission UUID: preserves original created_at and reports created=true/false.
create or replace function public.upsert_rsvp_submission(
  p_id uuid,
  p_guest_name text,
  p_attendance text,
  p_guests_count integer,
  p_message text default '',
  p_invitation_to text default '',
  p_template_id text default ''
)
returns table (
  id uuid,
  guest_name text,
  attendance text,
  guests_count integer,
  message text,
  invitation_to text,
  template_id text,
  created_at timestamptz,
  updated_at timestamptz,
  created boolean
)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_now timestamptz := now();
begin
  return query
  insert into public.rsvp_submissions as r (
    id,
    guest_name,
    attendance,
    guests_count,
    message,
    invitation_to,
    template_id,
    created_at,
    updated_at
  )
  values (
    p_id,
    p_guest_name,
    p_attendance,
    p_guests_count,
    coalesce(p_message, ''),
    coalesce(p_invitation_to, ''),
    coalesce(p_template_id, ''),
    v_now,
    v_now
  )
  on conflict on constraint rsvp_submissions_pkey do update
  set
    guest_name = excluded.guest_name,
    attendance = excluded.attendance,
    guests_count = excluded.guests_count,
    message = excluded.message,
    invitation_to = excluded.invitation_to,
    template_id = excluded.template_id,
    updated_at = v_now
  returning
    r.id,
    r.guest_name,
    r.attendance,
    r.guests_count,
    r.message,
    r.invitation_to,
    r.template_id,
    r.created_at,
    r.updated_at,
    (xmax = 0) as created;
end;
$$;

revoke all on function public.upsert_rsvp_submission(
  uuid, text, text, integer, text, text, text
) from public, anon, authenticated;

grant execute on function public.upsert_rsvp_submission(
  uuid, text, text, integer, text, text, text
) to service_role;
