begin;
create schema if not exists extensions;
create extension if not exists postgis with schema extensions;
grant usage on schema extensions to anon,authenticated;

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title jsonb not null check (jsonb_typeof(title)='object' and title ?& array['en','ru','fr','ka']),
  description jsonb not null check (jsonb_typeof(description)='object' and description ?& array['en','ru','fr','ka']),
  cover_image_url text check (cover_image_url is null or cover_image_url ~ '^https://'),
  price_minor integer not null default 0 check (price_minor>=0),
  currency text not null default 'GEL' check (currency ~ '^[A-Z]{3}$'),
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.story_points (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  sort_order integer not null check (sort_order>0),
  title jsonb not null check (jsonb_typeof(title)='object' and title ?& array['en','ru','fr','ka']),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  trigger_radius_meters integer not null default 400 check (trigger_radius_meters between 25 and 1000),
  is_free_preview boolean generated always as (sort_order between 1 and 3) stored,
  location extensions.geography(Point,4326) generated always as (
    extensions.st_setsrid(extensions.st_makepoint(longitude,latitude),4326)::extensions.geography
  ) stored,
  audio_url_en text,audio_url_ru text,audio_url_fr text,audio_url_ka text,
  unique(route_id,sort_order),unique(id,route_id),
  check (sort_order<=3 or (audio_url_en is null and audio_url_ru is null and audio_url_fr is null and audio_url_ka is null)),
  check (audio_url_en is null or audio_url_en ~ '^https://[^/]+/storage/v1/object/public/georgia-preview-audio/'),
  check (audio_url_ru is null or audio_url_ru ~ '^https://[^/]+/storage/v1/object/public/georgia-preview-audio/'),
  check (audio_url_fr is null or audio_url_fr ~ '^https://[^/]+/storage/v1/object/public/georgia-preview-audio/'),
  check (audio_url_ka is null or audio_url_ka ~ '^https://[^/]+/storage/v1/object/public/georgia-preview-audio/')
);
create index story_points_location_gix on public.story_points using gist(location);
create table public.tour_entitlements (
  user_id uuid not null references auth.users(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  primary key(user_id,route_id),
  check (expires_at is null or expires_at>granted_at)
);
create index tour_entitlements_route_idx on public.tour_entitlements(route_id);
create table public.story_audio (
  story_id uuid not null,route_id uuid not null,
  language text not null check (language in ('en','ru','fr','ka')),
  object_path text not null unique,
  primary key(story_id,language),
  foreign key(story_id,route_id) references public.story_points(id,route_id) on delete cascade,
  check(object_path=route_id::text||'/'||story_id::text||'/'||language||'.mp3')
);

alter table public.routes enable row level security;
alter table public.story_points enable row level security;
alter table public.tour_entitlements enable row level security;
alter table public.story_audio enable row level security;
revoke all on public.routes,public.story_points,public.tour_entitlements,public.story_audio from public,anon,authenticated;
grant select on public.routes,public.story_points,public.tour_entitlements to anon,authenticated;
grant select on public.story_audio to authenticated;
grant select,insert,update,delete on public.routes,public.story_points,public.tour_entitlements,public.story_audio to service_role;

create policy routes_public_catalog on public.routes for select to anon,authenticated using(is_published);
create policy stories_public_catalog on public.story_points for select to anon,authenticated using(
  exists(select 1 from public.routes r where r.id=story_points.route_id and r.is_published)
);
create policy entitlement_owner_read on public.tour_entitlements for select to authenticated using(user_id=(select auth.uid()));
create policy story_audio_entitled_read on public.story_audio for select to authenticated using(
  exists(select 1 from public.story_points s join public.tour_entitlements e on e.route_id=s.route_id
    where s.id=story_audio.story_id and not s.is_free_preview and e.user_id=(select auth.uid())
    and e.revoked_at is null and (e.expires_at is null or e.expires_at>now()))
);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('georgia-preview-audio','georgia-preview-audio',true,30000000,array['audio/mpeg','audio/mp3']),
('georgia-paid-audio','georgia-paid-audio',false,30000000,array['audio/mpeg','audio/mp3'])
on conflict(id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy paid_audio_entitled_read on storage.objects for select to authenticated using(
  bucket_id='georgia-paid-audio' and exists(select 1 from public.story_audio a where a.object_path=objects.name)
);

create function public.get_nearby_story(p_route_id uuid,p_latitude double precision,p_longitude double precision)
returns setof public.story_points
language sql stable security invoker set search_path=''
as $$
  with q as (select extensions.st_setsrid(extensions.st_makepoint(p_longitude,p_latitude),4326)::extensions.geography as geog
    where p_latitude between -90 and 90 and p_longitude between -180 and 180)
  select s.* from public.story_points s cross join q
  where s.route_id=p_route_id and extensions.st_dwithin(s.location,q.geog,1000)
    and extensions.st_dwithin(s.location,q.geog,s.trigger_radius_meters)
    and (s.is_free_preview or exists(select 1 from public.tour_entitlements e where e.route_id=s.route_id
      and e.user_id=(select auth.uid()) and e.revoked_at is null and (e.expires_at is null or e.expires_at>now())))
  order by extensions.st_distance(s.location,q.geog),s.sort_order limit 1
$$;
revoke execute on function public.get_nearby_story(uuid,double precision,double precision) from public;
grant execute on function public.get_nearby_story(uuid,double precision,double precision) to anon,authenticated;
commit;
