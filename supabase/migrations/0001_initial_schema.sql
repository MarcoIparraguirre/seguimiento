-- ============================================================================
-- Seguimiento — Acompañamiento pastoral semanal para todas las edades
-- Schema dedicado: seguimiento (aislado dentro del proyecto VectraSystem)
-- ============================================================================

create schema if not exists seguimiento;
create schema if not exists seguimiento_private;

revoke all on schema seguimiento from public, anon;
revoke all on schema seguimiento_private from public, anon;

grant usage on schema seguimiento to authenticated, service_role;
grant usage on schema seguimiento_private to authenticated;

-- ============================================================================
-- 1. Tablas principales (todas con RLS habilitado)
-- ============================================================================

create table if not exists seguimiento.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  nickname text,
  email text not null,
  phone text,
  instagram text,
  birth_date date,
  role text not null default 'leader' check (role in ('elder', 'leader')),
  is_active boolean not null default true,
  follow_up_frequency_days integer not null default 14 check (follow_up_frequency_days > 0),
  next_follow_up_date date default (current_date + 14),
  last_contact_at timestamptz,
  pastoral_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists seguimiento.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  nickname text,
  birth_date date,
  phone text,
  instagram text,
  group_name text,
  occupation text,
  interests text[] not null default '{}',
  how_they_arrived text,
  status text not null default 'nuevo' check (status in ('nuevo', 'activo', 'intermitente', 'desconectado')),
  assigned_leader_id uuid references seguimiento.profiles(id) on delete set null,
  visibility text not null default 'all_leaders' check (visibility in ('all_leaders', 'specific_leaders', 'elders_only')),
  follow_up_frequency_days integer not null default 7 check (follow_up_frequency_days > 0),
  next_follow_up_date date default (current_date + 7),
  last_contact_at timestamptz,
  general_notes text,
  created_by uuid references seguimiento.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists seguimiento.person_visibility_grants (
  person_id uuid not null references seguimiento.people(id) on delete cascade,
  leader_id uuid not null references seguimiento.profiles(id) on delete cascade,
  granted_by uuid references seguimiento.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (person_id, leader_id)
);

create table if not exists seguimiento.person_contacts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references seguimiento.people(id) on delete cascade,
  author_id uuid not null references seguimiento.profiles(id) on delete cascade,
  contacted_at timestamptz not null default now(),
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'llamada', 'presencial', 'otro')),
  summary text not null,
  prayer_request text,
  prayer_answered boolean not null default false,
  is_confidential boolean not null default false,
  next_follow_up_date date,
  created_at timestamptz not null default now()
);

create table if not exists seguimiento.leader_contacts (
  id uuid primary key default gen_random_uuid(),
  leader_id uuid not null references seguimiento.profiles(id) on delete cascade,
  elder_id uuid not null references seguimiento.profiles(id) on delete cascade,
  contacted_at timestamptz not null default now(),
  channel text not null default 'whatsapp' check (channel in ('whatsapp', 'llamada', 'presencial', 'otro')),
  summary text not null,
  prayer_request text,
  prayer_answered boolean not null default false,
  next_follow_up_date date,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. Índices para claves foráneas y consultas frecuentes
-- ============================================================================

create index if not exists idx_seg_people_assigned_leader_id on seguimiento.people (assigned_leader_id);
create index if not exists idx_seg_people_next_follow_up_date on seguimiento.people (next_follow_up_date);
create index if not exists idx_seg_people_status on seguimiento.people (status);
create index if not exists idx_seg_people_group_name on seguimiento.people (group_name);
create index if not exists idx_seg_people_created_by on seguimiento.people (created_by);

create index if not exists idx_seg_grants_leader_id on seguimiento.person_visibility_grants (leader_id);
create index if not exists idx_seg_grants_granted_by on seguimiento.person_visibility_grants (granted_by);

create index if not exists idx_seg_person_contacts_person_id on seguimiento.person_contacts (person_id);
create index if not exists idx_seg_person_contacts_author_id on seguimiento.person_contacts (author_id);
create index if not exists idx_seg_person_contacts_contacted_at on seguimiento.person_contacts (contacted_at desc);

create index if not exists idx_seg_leader_contacts_leader_id on seguimiento.leader_contacts (leader_id);
create index if not exists idx_seg_leader_contacts_elder_id on seguimiento.leader_contacts (elder_id);
create index if not exists idx_seg_leader_contacts_contacted_at on seguimiento.leader_contacts (contacted_at desc);

-- ============================================================================
-- 3. Funciones auxiliares en seguimiento_private (sin exposición a anon/public)
-- ============================================================================

create or replace function seguimiento_private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from seguimiento.profiles
    where id = (select auth.uid())
      and is_active = true
  );
$$;

create or replace function seguimiento_private.is_elder()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from seguimiento.profiles
    where id = (select auth.uid())
      and role = 'elder'
      and is_active = true
  );
$$;

create or replace function seguimiento_private.can_view_person(p_person_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when seguimiento_private.is_elder() then true
      when not seguimiento_private.is_active_member() then false
      else exists (
        select 1
        from seguimiento.people p
        where p.id = p_person_id
          and (
            p.visibility = 'all_leaders'
            or (
              p.visibility = 'specific_leaders'
              and (
                p.assigned_leader_id = (select auth.uid())
                or exists (
                  select 1
                  from seguimiento.person_visibility_grants g
                  where g.person_id = p.id
                    and g.leader_id = (select auth.uid())
                )
              )
            )
          )
      )
    end;
$$;

revoke all on function seguimiento_private.is_active_member() from public, anon;
revoke all on function seguimiento_private.is_elder() from public, anon;
revoke all on function seguimiento_private.can_view_person(uuid) from public, anon;

grant execute on function seguimiento_private.is_active_member() to authenticated;
grant execute on function seguimiento_private.is_elder() to authenticated;
grant execute on function seguimiento_private.can_view_person(uuid) to authenticated;

-- ============================================================================
-- 4. RPC para alta perezosa de perfil (sin tocar triggers de auth.users)
-- ============================================================================

create or replace function seguimiento.ensure_my_profile(p_full_name text default null)
returns seguimiento.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile seguimiento.profiles;
  v_email text;
  v_meta_name text;
  v_full_name text;
  v_has_profiles boolean;
begin
  if v_uid is null then
    raise exception 'Usuario no autenticado.';
  end if;

  select * into v_profile
  from seguimiento.profiles
  where id = v_uid;

  if found then
    return v_profile;
  end if;

  select u.email, u.raw_user_meta_data ->> 'full_name'
    into v_email, v_meta_name
  from auth.users u
  where u.id = v_uid;

  select exists (select 1 from seguimiento.profiles limit 1) into v_has_profiles;

  v_full_name := coalesce(
    nullif(trim(p_full_name), ''),
    nullif(trim(v_meta_name), ''),
    split_part(coalesce(v_email, 'usuario@seguimiento.local'), '@', 1)
  );

  insert into seguimiento.profiles (id, full_name, email, role, is_active)
  values (
    v_uid,
    v_full_name,
    coalesce(v_email, ''),
    case when not v_has_profiles then 'elder' else 'leader' end,
    true
  )
  on conflict (id) do nothing;

  select * into v_profile
  from seguimiento.profiles
  where id = v_uid;

  return v_profile;
end;
$$;

revoke all on function seguimiento.ensure_my_profile(text) from public, anon;
grant execute on function seguimiento.ensure_my_profile(text) to authenticated;

-- ============================================================================
-- 5. Triggers de integridad dentro del schema seguimiento
-- ============================================================================

create or replace function seguimiento_private.set_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function seguimiento_private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not seguimiento_private.is_elder() then
    if new.role is distinct from old.role then
      raise exception 'Solo un anciano puede cambiar el rol de un miembro.';
    end if;
    if new.is_active is distinct from old.is_active then
      raise exception 'Solo un anciano puede activar o desactivar miembros.';
    end if;
    if new.pastoral_notes is distinct from old.pastoral_notes then
      raise exception 'Solo un anciano puede editar las notas pastorales.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function seguimiento_private.guard_person_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not seguimiento_private.is_elder() then
    if new.visibility is distinct from old.visibility then
      raise exception 'Solo un anciano puede cambiar la visibilidad de una persona.';
    end if;
  end if;
  return new;
end;
$$;

create or replace function seguimiento_private.sync_person_last_contact()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update seguimiento.people
  set
    last_contact_at = greatest(coalesce(last_contact_at, new.contacted_at), new.contacted_at),
    next_follow_up_date = coalesce(
      new.next_follow_up_date,
      (new.contacted_at::date + follow_up_frequency_days)
    )
  where id = new.person_id;
  return new;
end;
$$;

create or replace function seguimiento_private.sync_leader_last_contact()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update seguimiento.profiles
  set
    last_contact_at = greatest(coalesce(last_contact_at, new.contacted_at), new.contacted_at),
    next_follow_up_date = coalesce(
      new.next_follow_up_date,
      (new.contacted_at::date + follow_up_frequency_days)
    )
  where id = new.leader_id;
  return new;
end;
$$;

revoke all on function seguimiento_private.set_updated_at() from public, anon, authenticated;
revoke all on function seguimiento_private.guard_profile_update() from public, anon, authenticated;
revoke all on function seguimiento_private.guard_person_update() from public, anon, authenticated;
revoke all on function seguimiento_private.sync_person_last_contact() from public, anon, authenticated;
revoke all on function seguimiento_private.sync_leader_last_contact() from public, anon, authenticated;

drop trigger if exists trg_profiles_updated_at on seguimiento.profiles;
create trigger trg_profiles_updated_at
  before update on seguimiento.profiles
  for each row execute function seguimiento_private.set_updated_at();

drop trigger if exists trg_people_updated_at on seguimiento.people;
create trigger trg_people_updated_at
  before update on seguimiento.people
  for each row execute function seguimiento_private.set_updated_at();

drop trigger if exists trg_profiles_guard_update on seguimiento.profiles;
create trigger trg_profiles_guard_update
  before update on seguimiento.profiles
  for each row execute function seguimiento_private.guard_profile_update();

drop trigger if exists trg_people_guard_update on seguimiento.people;
create trigger trg_people_guard_update
  before update on seguimiento.people
  for each row execute function seguimiento_private.guard_person_update();

drop trigger if exists trg_person_contacts_sync on seguimiento.person_contacts;
create trigger trg_person_contacts_sync
  after insert on seguimiento.person_contacts
  for each row execute function seguimiento_private.sync_person_last_contact();

drop trigger if exists trg_leader_contacts_sync on seguimiento.leader_contacts;
create trigger trg_leader_contacts_sync
  after insert on seguimiento.leader_contacts
  for each row execute function seguimiento_private.sync_leader_last_contact();

-- ============================================================================
-- 6. Habilitar Row Level Security y políticas
-- ============================================================================

alter table seguimiento.profiles enable row level security;
alter table seguimiento.people enable row level security;
alter table seguimiento.person_visibility_grants enable row level security;
alter table seguimiento.person_contacts enable row level security;
alter table seguimiento.leader_contacts enable row level security;

revoke all on seguimiento.profiles from anon, public;
revoke all on seguimiento.people from anon, public;
revoke all on seguimiento.person_visibility_grants from anon, public;
revoke all on seguimiento.person_contacts from anon, public;
revoke all on seguimiento.leader_contacts from anon, public;

grant select, update on seguimiento.profiles to authenticated;
grant select, insert, update, delete on seguimiento.people to authenticated;
grant select, insert, delete on seguimiento.person_visibility_grants to authenticated;
grant select, insert, update, delete on seguimiento.person_contacts to authenticated;
grant select, insert, update, delete on seguimiento.leader_contacts to authenticated;

-- profiles
drop policy if exists "profiles_select_active_or_self" on seguimiento.profiles;
create policy "profiles_select_active_or_self"
  on seguimiento.profiles for select
  to authenticated
  using (seguimiento_private.is_active_member() or id = (select auth.uid()));

drop policy if exists "profiles_update_self_or_elder" on seguimiento.profiles;
create policy "profiles_update_self_or_elder"
  on seguimiento.profiles for update
  to authenticated
  using (id = (select auth.uid()) or seguimiento_private.is_elder())
  with check (id = (select auth.uid()) or seguimiento_private.is_elder());

-- people
drop policy if exists "people_select_visible" on seguimiento.people;
create policy "people_select_visible"
  on seguimiento.people for select
  to authenticated
  using (seguimiento_private.can_view_person(id));

drop policy if exists "people_insert_member" on seguimiento.people;
create policy "people_insert_member"
  on seguimiento.people for insert
  to authenticated
  with check (
    seguimiento_private.is_active_member()
    and (seguimiento_private.is_elder() or visibility = 'all_leaders')
  );

drop policy if exists "people_update_visible" on seguimiento.people;
create policy "people_update_visible"
  on seguimiento.people for update
  to authenticated
  using (seguimiento_private.can_view_person(id))
  with check (seguimiento_private.can_view_person(id));

drop policy if exists "people_delete_elder" on seguimiento.people;
create policy "people_delete_elder"
  on seguimiento.people for delete
  to authenticated
  using (seguimiento_private.is_elder());

-- person_visibility_grants
drop policy if exists "grants_select_elder_or_leader" on seguimiento.person_visibility_grants;
create policy "grants_select_elder_or_leader"
  on seguimiento.person_visibility_grants for select
  to authenticated
  using (seguimiento_private.is_elder() or leader_id = (select auth.uid()));

drop policy if exists "grants_insert_elder" on seguimiento.person_visibility_grants;
create policy "grants_insert_elder"
  on seguimiento.person_visibility_grants for insert
  to authenticated
  with check (seguimiento_private.is_elder());

drop policy if exists "grants_delete_elder" on seguimiento.person_visibility_grants;
create policy "grants_delete_elder"
  on seguimiento.person_visibility_grants for delete
  to authenticated
  using (seguimiento_private.is_elder());

-- person_contacts
drop policy if exists "person_contacts_select_visible" on seguimiento.person_contacts;
create policy "person_contacts_select_visible"
  on seguimiento.person_contacts for select
  to authenticated
  using (
    seguimiento_private.can_view_person(person_id)
    and (
      not is_confidential
      or author_id = (select auth.uid())
      or seguimiento_private.is_elder()
    )
  );

drop policy if exists "person_contacts_insert_visible" on seguimiento.person_contacts;
create policy "person_contacts_insert_visible"
  on seguimiento.person_contacts for insert
  to authenticated
  with check (
    seguimiento_private.can_view_person(person_id)
    and author_id = (select auth.uid())
  );

drop policy if exists "person_contacts_update_author_or_elder" on seguimiento.person_contacts;
create policy "person_contacts_update_author_or_elder"
  on seguimiento.person_contacts for update
  to authenticated
  using (author_id = (select auth.uid()) or seguimiento_private.is_elder())
  with check (author_id = (select auth.uid()) or seguimiento_private.is_elder());

drop policy if exists "person_contacts_delete_author_or_elder" on seguimiento.person_contacts;
create policy "person_contacts_delete_author_or_elder"
  on seguimiento.person_contacts for delete
  to authenticated
  using (author_id = (select auth.uid()) or seguimiento_private.is_elder());

-- leader_contacts (estrictamente solo ancianos)
drop policy if exists "leader_contacts_select_elder" on seguimiento.leader_contacts;
create policy "leader_contacts_select_elder"
  on seguimiento.leader_contacts for select
  to authenticated
  using (seguimiento_private.is_elder());

drop policy if exists "leader_contacts_insert_elder" on seguimiento.leader_contacts;
create policy "leader_contacts_insert_elder"
  on seguimiento.leader_contacts for insert
  to authenticated
  with check (seguimiento_private.is_elder() and elder_id = (select auth.uid()));

drop policy if exists "leader_contacts_update_elder" on seguimiento.leader_contacts;
create policy "leader_contacts_update_elder"
  on seguimiento.leader_contacts for update
  to authenticated
  using (seguimiento_private.is_elder())
  with check (seguimiento_private.is_elder());

drop policy if exists "leader_contacts_delete_elder" on seguimiento.leader_contacts;
create policy "leader_contacts_delete_elder"
  on seguimiento.leader_contacts for delete
  to authenticated
  using (seguimiento_private.is_elder());

-- ============================================================================
-- 7. Exponer schema seguimiento en PostgREST (preservando schemas existentes)
-- ============================================================================

alter role authenticator set pgrst.db_schemas = 'public, storage, graphql_public, app_gastos, vectra_staging, amani, misender, misender_staging, capara, seguimiento';
notify pgrst, 'reload config';
notify pgrst, 'reload schema';
