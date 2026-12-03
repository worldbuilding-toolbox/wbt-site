-- Worldbuilding Toolbox — Storage buckets for user-uploaded media.
-- Phase 2 (maps) uses these. Run after 0002_rls.sql.

-- Private bucket; access is governed by the policies below so pins on a
-- GM-only map don't leak via public URLs.
insert into storage.buckets (id, name, public)
  values ('maps', 'maps', false)
  on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
  values ('article-images', 'article-images', false)
  on conflict (id) do nothing;

-- Convention for the object path: `<world_id>/<file>`. That keeps a simple
-- SQL claim: a user may read / write / delete an object in these buckets
-- iff they are a member of the world whose uuid is the first path segment.
-- GM-only visibility on the row (maps.visibility_level) is still enforced
-- at the maps-table level; the storage policy here only guards the raw bytes.

create or replace function storage_world_id(name text)
returns uuid language sql immutable as $$
  select nullif(split_part(name, '/', 1), '')::uuid;
$$;

-- maps bucket
create policy maps_read on storage.objects for select
  using (
    bucket_id = 'maps'
    and is_world_member(storage_world_id(name))
  );

create policy maps_write on storage.objects for insert
  with check (
    bucket_id = 'maps'
    and can_write_world(storage_world_id(name))
  );

create policy maps_update on storage.objects for update
  using (
    bucket_id = 'maps'
    and can_write_world(storage_world_id(name))
  );

create policy maps_delete on storage.objects for delete
  using (
    bucket_id = 'maps'
    and can_write_world(storage_world_id(name))
  );

-- article-images bucket uses the same world-membership rule.
create policy article_images_read on storage.objects for select
  using (
    bucket_id = 'article-images'
    and is_world_member(storage_world_id(name))
  );

create policy article_images_write on storage.objects for insert
  with check (
    bucket_id = 'article-images'
    and can_write_world(storage_world_id(name))
  );

create policy article_images_update on storage.objects for update
  using (
    bucket_id = 'article-images'
    and can_write_world(storage_world_id(name))
  );

create policy article_images_delete on storage.objects for delete
  using (
    bucket_id = 'article-images'
    and can_write_world(storage_world_id(name))
  );
