-- Worldbuilding Toolbox — initial schema
-- Phase 0 of the PRD. See docs/PRD-decisions.md.

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- =====================================================================
-- Identity
-- =====================================================================

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  email citext unique not null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- Enums
-- =====================================================================

do $$ begin
  create type world_role as enum ('owner', 'gm', 'player');
exception when duplicate_object then null; end $$;

do $$ begin
  create type visibility_level as enum ('world', 'gm_only', 'custom');
exception when duplicate_object then null; end $$;

-- =====================================================================
-- Worlds & memberships
-- =====================================================================

create table if not exists worlds (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete restrict,
  name text not null,
  genre text,
  tagline text,
  era_label text not null default 'Era',
  neg_label text not null default 'BF',
  pos_label text not null default 'AF',
  cover text,
  created_at timestamptz not null default now()
);

create index if not exists worlds_owner_id_idx on worlds (owner_id);

create table if not exists world_memberships (
  world_id uuid references worlds on delete cascade,
  user_id uuid references profiles on delete cascade,
  role world_role not null,
  player_group text,
  invited_at timestamptz not null default now(),
  joined_at timestamptz,
  primary key (world_id, user_id)
);

create index if not exists world_memberships_user_idx on world_memberships (user_id);

-- 20-member cap per world (owner + GMs + players).
create or replace function enforce_world_member_cap() returns trigger language plpgsql as $$
begin
  if (select count(*) from world_memberships where world_id = new.world_id) >= 20 then
    raise exception 'world_member_cap_reached';
  end if;
  return new;
end;
$$;

drop trigger if exists world_memberships_cap on world_memberships;
create trigger world_memberships_cap
  before insert on world_memberships
  for each row execute function enforce_world_member_cap();

create table if not exists world_invitations (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  email citext not null,
  role world_role not null,
  invited_by uuid not null references profiles,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  unique (world_id, email)
);

-- =====================================================================
-- World content
-- =====================================================================

create table if not exists eras (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  name text not null,
  short_label text,
  from_year int not null,
  to_year int not null,
  color text,
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}'
);

create index if not exists eras_world_idx on eras (world_id);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  era_id uuid references eras on delete set null,
  era_year int,
  title text not null,
  description text,
  kind text,
  place text,
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}'
);

create index if not exists events_world_idx on events (world_id);

create table if not exists articles (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  created_by uuid references profiles,
  title text not null,
  subtitle text,
  tagline text,
  kind text,
  color text,
  image_url text,
  facts jsonb not null default '[]'::jsonb,
  body jsonb not null default '[]'::jsonb,
  attachments jsonb not null default '[]'::jsonb,
  links uuid[] not null default '{}',
  updated_at timestamptz not null default now(),
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}'
);

create index if not exists articles_world_idx on articles (world_id);
create index if not exists articles_kind_idx on articles (world_id, kind);

create table if not exists ideas (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  captured_by uuid references profiles,
  title text not null,
  note text,
  image_url text,
  glyph text,
  color text,
  captured_at timestamptz not null default now(),
  filed boolean not null default false,
  section text,
  suggested_links jsonb,
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}'
);

create index if not exists ideas_world_idx on ideas (world_id);
create index if not exists ideas_unfiled_idx on ideas (world_id) where filed = false;

-- =====================================================================
-- Maps (phase 2 target, schema ready now)
-- =====================================================================

create table if not exists maps (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  name text not null,
  image_url text not null,
  width int,
  height int,
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}'
);

create table if not exists locations (
  id uuid primary key default gen_random_uuid(),
  map_id uuid not null references maps on delete cascade,
  article_id uuid references articles on delete set null,
  x numeric(8, 4) not null,
  y numeric(8, 4) not null,
  label text,
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}'
);

create index if not exists locations_map_idx on locations (map_id);

-- =====================================================================
-- Edges (phase 6 target)
-- =====================================================================

create table if not exists edges (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds on delete cascade,
  from_kind text not null,
  from_id uuid not null,
  rel_type text not null,
  to_kind text not null,
  to_id uuid not null,
  from_year int,
  to_year int,
  visibility_level visibility_level not null default 'world',
  visible_to uuid[] not null default '{}',
  created_by uuid references profiles,
  created_at timestamptz not null default now()
);

create index if not exists edges_from_idx on edges (world_id, from_kind, from_id);
create index if not exists edges_to_idx on edges (world_id, to_kind, to_id);

-- =====================================================================
-- Owner-handoff on account deletion
-- =====================================================================

create or replace function transfer_worlds_on_owner_delete() returns trigger language plpgsql as $$
declare
  w record;
  successor uuid;
begin
  for w in select id from worlds where owner_id = old.id loop
    select user_id into successor
      from world_memberships
      where world_id = w.id and role = 'gm'
      order by joined_at nulls last, invited_at
      limit 1;

    if successor is null then
      delete from worlds where id = w.id;
    else
      update worlds set owner_id = successor where id = w.id;
      update world_memberships set role = 'owner'
        where world_id = w.id and user_id = successor;
    end if;
  end loop;
  return old;
end;
$$;

drop trigger if exists profiles_before_delete on profiles;
create trigger profiles_before_delete
  before delete on profiles
  for each row execute function transfer_worlds_on_owner_delete();

-- =====================================================================
-- Updated-at trigger for articles
-- =====================================================================

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists articles_touch on articles;
create trigger articles_touch
  before update on articles
  for each row execute function touch_updated_at();
