-- Worldbuilding Toolbox — row-level security
-- One visibility helper, one policy shape per table.

-- =====================================================================
-- Enable RLS
-- =====================================================================

alter table profiles           enable row level security;
alter table worlds             enable row level security;
alter table world_memberships  enable row level security;
alter table world_invitations  enable row level security;
alter table eras               enable row level security;
alter table events             enable row level security;
alter table articles           enable row level security;
alter table ideas              enable row level security;
alter table maps               enable row level security;
alter table locations          enable row level security;
alter table edges              enable row level security;

-- =====================================================================
-- Visibility helper
-- =====================================================================

create or replace function can_read_row(
  p_world_id uuid,
  p_level visibility_level,
  p_visible_to uuid[]
) returns boolean language sql stable security definer as $$
  select exists (
    select 1 from world_memberships m
    where m.world_id = p_world_id
      and m.user_id = auth.uid()
      and (
        m.role in ('owner', 'gm')
        or p_level = 'world'
        or (p_level = 'custom' and auth.uid() = any(p_visible_to))
      )
  );
$$;

create or replace function can_write_world(p_world_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from world_memberships m
    where m.world_id = p_world_id
      and m.user_id = auth.uid()
      and m.role in ('owner', 'gm')
  );
$$;

create or replace function is_world_member(p_world_id uuid)
returns boolean language sql stable security definer as $$
  select exists (
    select 1 from world_memberships m
    where m.world_id = p_world_id and m.user_id = auth.uid()
  );
$$;

-- =====================================================================
-- Profiles
-- =====================================================================

create policy profiles_self_read on profiles for select
  using (id = auth.uid() or exists (
    select 1 from world_memberships m1, world_memberships m2
    where m1.user_id = auth.uid() and m2.user_id = profiles.id
      and m1.world_id = m2.world_id
  ));

create policy profiles_self_write on profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy profiles_self_insert on profiles for insert
  with check (id = auth.uid());

-- =====================================================================
-- Worlds
-- =====================================================================

create policy worlds_read on worlds for select using (is_world_member(id));

create policy worlds_owner_write on worlds for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy worlds_owner_delete on worlds for delete using (owner_id = auth.uid());

create policy worlds_create on worlds for insert with check (owner_id = auth.uid());

-- =====================================================================
-- Memberships
-- =====================================================================

create policy memberships_read on world_memberships for select
  using (is_world_member(world_id));

create policy memberships_owner_write on world_memberships for all
  using (exists (
    select 1 from worlds w where w.id = world_memberships.world_id and w.owner_id = auth.uid()
  ))
  with check (exists (
    select 1 from worlds w where w.id = world_memberships.world_id and w.owner_id = auth.uid()
  ));

-- =====================================================================
-- Invitations
-- =====================================================================

create policy invitations_read on world_invitations for select
  using (can_write_world(world_id) or email = (select email from profiles where id = auth.uid()));

create policy invitations_write on world_invitations for all
  using (can_write_world(world_id))
  with check (can_write_world(world_id));

-- =====================================================================
-- Content tables — one shape, repeated
-- =====================================================================

-- eras
create policy eras_read on eras for select
  using (can_read_row(world_id, visibility_level, visible_to));
create policy eras_write on eras for all
  using (can_write_world(world_id)) with check (can_write_world(world_id));

-- events
create policy events_read on events for select
  using (can_read_row(world_id, visibility_level, visible_to));
create policy events_write on events for all
  using (can_write_world(world_id)) with check (can_write_world(world_id));

-- articles
create policy articles_read on articles for select
  using (can_read_row(world_id, visibility_level, visible_to));
create policy articles_write_gm on articles for all
  using (can_write_world(world_id)) with check (can_write_world(world_id));
create policy articles_write_author on articles for update
  using (created_by = auth.uid() and is_world_member(world_id))
  with check (created_by = auth.uid() and is_world_member(world_id));

-- ideas
create policy ideas_read on ideas for select
  using (can_read_row(world_id, visibility_level, visible_to));
create policy ideas_insert_any_member on ideas for insert
  with check (is_world_member(world_id) and captured_by = auth.uid());
create policy ideas_write_gm on ideas for update
  using (can_write_world(world_id)) with check (can_write_world(world_id));
create policy ideas_write_author on ideas for update
  using (captured_by = auth.uid()) with check (captured_by = auth.uid());
create policy ideas_delete_gm on ideas for delete using (can_write_world(world_id));

-- maps
create policy maps_read on maps for select
  using (can_read_row(world_id, visibility_level, visible_to));
create policy maps_write on maps for all
  using (can_write_world(world_id)) with check (can_write_world(world_id));

-- locations — world id is derived from the parent map
create policy locations_read on locations for select
  using (exists (
    select 1 from maps m
    where m.id = locations.map_id
      and can_read_row(m.world_id, locations.visibility_level, locations.visible_to)
  ));
create policy locations_write on locations for all
  using (exists (
    select 1 from maps m where m.id = locations.map_id and can_write_world(m.world_id)
  ))
  with check (exists (
    select 1 from maps m where m.id = locations.map_id and can_write_world(m.world_id)
  ));

-- edges — own visibility, never inherited
create policy edges_read on edges for select
  using (can_read_row(world_id, visibility_level, visible_to));
create policy edges_write on edges for all
  using (can_write_world(world_id)) with check (can_write_world(world_id));
