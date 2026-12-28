create type public.portal_role as enum ('owner', 'board', 'staff');

-- Who may have an account. Managed by the project administrator only.
create table public.invitations (
  email text primary key check (email = lower(btrim(email)) and position('@' in email) > 1),
  display_name text not null,
  role public.portal_role not null default 'owner',
  unit text,
  staff_title text,
  created_at timestamptz not null default now(),
  check (role = 'staff' or unit is not null)
);
comment on table public.invitations is 'Only these email addresses can create a portal account. No client access.';

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  role public.portal_role not null,
  unit text,
  staff_title text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'One row per portal account. Role and unit come from the invitation; people cannot change their own.';

alter table public.invitations enable row level security;
alter table public.profiles enable row level security;

revoke all on public.invitations from anon, authenticated;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;

create policy "People can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "No client access to invitations"
  on public.invitations for all to anon, authenticated
  using (false) with check (false);

-- Refuse any new account whose email has not been invited, however it is created.
create function public.require_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.invitations i where i.email = lower(btrim(new.email))) then
    raise exception 'This email address has not been invited to the portal.';
  end if;
  return new;
end $$;

create function public.create_profile_from_invitation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, role, unit, staff_title)
  select new.id, i.display_name, i.role, i.unit, i.staff_title
  from public.invitations i where i.email = lower(btrim(new.email));
  return new;
end $$;

revoke all on function public.require_invitation() from public, anon, authenticated;
revoke all on function public.create_profile_from_invitation() from public, anon, authenticated;

create trigger require_invitation before insert on auth.users
  for each row execute function public.require_invitation();
create trigger create_profile_from_invitation after insert on auth.users
  for each row execute function public.create_profile_from_invitation();
