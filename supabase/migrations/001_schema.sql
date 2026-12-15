-- Physio Art Smart Weight Loss Advisor — schema
-- Admins
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create policy admins_self_read on public.admins for select to authenticated using (user_id = auth.uid());

-- Site settings / content (key-value)
create table if not exists public.settings (
  key text primary key check (char_length(key) <= 64),
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.settings enable row level security;
create policy settings_public_read on public.settings for select using (true);
create policy settings_admin_write on public.settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Services encyclopedia
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  category text not null check (category in ('nutrition','assessment','devices','procedures','medication','activity')),
  title text not null check (char_length(title) between 2 and 120),
  subtitle text,
  icon text not null default 'spark',
  summary text not null default '',
  sections jsonb not null default '[]'::jsonb,
  warnings jsonb not null default '[]'::jsonb,
  faq jsonb not null default '[]'::jsonb,
  price_note text,
  media jsonb not null default '[]'::jsonb,
  content_status text not null default 'published' check (content_status in ('published','awaiting_content')),
  sort int not null default 100,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.services enable row level security;
create policy services_public_read on public.services for select using (visible or public.is_admin());
create policy services_admin_write on public.services for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- FAQ
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(question) between 3 and 300),
  answer text not null check (char_length(answer) between 3 and 4000),
  sort int not null default 100,
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.faqs enable row level security;
create policy faqs_public_read on public.faqs for select using (visible or public.is_admin());
create policy faqs_admin_write on public.faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Branches
create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  address text not null default '',
  days text not null default '',
  hours text not null default '',
  schedule_confirmed boolean not null default false,
  map_url text check (map_url is null or map_url ~ '^https://'),
  visible boolean not null default true,
  sort int not null default 100,
  updated_at timestamptz not null default now()
);
alter table public.branches enable row level security;
create policy branches_public_read on public.branches for select using (visible or public.is_admin());
create policy branches_admin_write on public.branches for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Articles / tips
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  excerpt text not null default '',
  body text not null default '',
  cover_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.articles enable row level security;
create policy articles_public_read on public.articles for select using (published or public.is_admin());
create policy articles_admin_write on public.articles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Bookings (no public read; insert only through RPC)
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^01[0125][0-9]{8}$'),
  service_slug text,
  branch_id uuid references public.branches(id) on delete set null,
  preferred_time text check (preferred_time is null or char_length(preferred_time) <= 120),
  message text check (message is null or char_length(message) <= 1000),
  health_summary jsonb,
  consent_privacy boolean not null check (consent_privacy),
  consent_health boolean not null default false,
  source text check (source is null or char_length(source) <= 80),
  status text not null default 'new' check (status in ('new','contacted','booked','no_answer','cancelled','done')),
  admin_notes text,
  contacted_at timestamptz,
  delete_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now()
);
alter table public.bookings enable row level security;
create policy bookings_admin_all on public.bookings for all to authenticated using (public.is_admin()) with check (public.is_admin());
create index if not exists bookings_created_idx on public.bookings(created_at desc);

-- Anonymous analytics events (no personal or health data)
create table if not exists public.events (
  id bigserial primary key,
  type text not null check (type in ('page_view','analysis_completed','service_view','booking_submitted','whatsapp_click','recommendation_shown')),
  path text check (path is null or char_length(path) <= 200),
  ref text check (ref is null or char_length(ref) <= 120),
  visitor text check (visitor is null or visitor ~ '^[a-z0-9]{8,40}$'),
  created_at timestamptz not null default now()
);
alter table public.events enable row level security;
create policy events_admin_read on public.events for select to authenticated using (public.is_admin());
create policy events_admin_delete on public.events for delete to authenticated using (public.is_admin());
create index if not exists events_type_created_idx on public.events(type, created_at desc);
create index if not exists events_visitor_idx on public.events(visitor, created_at desc);

-- RPC: track an event
create or replace function public.track_event(p_type text, p_path text default null, p_ref text default null, p_visitor text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- simple per-visitor flood guard: at most 120 events/hour
  if p_visitor is not null and (select count(*) from public.events where visitor = p_visitor and created_at > now() - interval '1 hour') >= 120 then
    return;
  end if;
  insert into public.events(type, path, ref, visitor)
  values (p_type, left(p_path, 200), left(p_ref, 120), p_visitor);
end $$;
revoke all on function public.track_event(text,text,text,text) from public;
grant execute on function public.track_event(text,text,text,text) to anon, authenticated;

-- RPC: create a booking, returns id + delete token
create or replace function public.create_booking(
  p_name text, p_phone text, p_service_slug text, p_branch_id uuid, p_preferred_time text,
  p_message text, p_consent_privacy boolean, p_consent_health boolean, p_health_summary jsonb, p_source text)
returns table(id uuid, delete_token uuid)
language plpgsql security definer set search_path = public as $$
declare r public.bookings;
begin
  if not coalesce(p_consent_privacy,false) then raise exception 'consent_required'; end if;
  if p_health_summary is not null and (jsonb_typeof(p_health_summary) <> 'object' or octet_length(p_health_summary::text) > 4000) then
    raise exception 'invalid input';
  end if;
  if p_service_slug is not null and p_service_slug !~ '^[a-z0-9-]{2,60}$' then raise exception 'invalid input'; end if;
  if (select count(*) from public.bookings b where b.phone = p_phone and b.created_at > now() - interval '1 day') >= 5
     or (select count(*) from public.bookings b where b.created_at > now() - interval '1 hour') >= 200 then
    raise exception 'too_many_requests';
  end if;
  insert into public.bookings(name, phone, service_slug, branch_id, preferred_time, message, consent_privacy, consent_health, health_summary, source)
  values (btrim(p_name), p_phone, nullif(p_service_slug,''), p_branch_id, nullif(btrim(p_preferred_time),''), nullif(btrim(p_message),''),
          true, coalesce(p_consent_health,false),
          case when coalesce(p_consent_health,false) then p_health_summary else null end, left(p_source, 80))
  returning * into r;
  insert into public.events(type, path) values ('booking_submitted', '/booking');
  return query select r.id, r.delete_token;
end $$;
revoke all on function public.create_booking(text,text,text,uuid,text,text,boolean,boolean,jsonb,text) from public;
grant execute on function public.create_booking(text,text,text,uuid,text,text,boolean,boolean,jsonb,text) to anon, authenticated;

-- RPC: let the visitor delete their own booking with the token they received
create or replace function public.delete_my_booking(p_id uuid, p_token uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.bookings where id = p_id and delete_token = p_token;
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.delete_my_booking(uuid,uuid) from public;
grant execute on function public.delete_my_booking(uuid,uuid) to anon, authenticated;

-- Admin analytics summary
create or replace function public.admin_stats(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := now() - make_interval(days => greatest(1, least(p_days, 365)));
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'visits', (select count(*) from events where type='page_view' and created_at >= since),
    'visitors', (select count(distinct visitor) from events where type='page_view' and created_at >= since),
    'analyses', (select count(*) from events where type='analysis_completed' and created_at >= since),
    'bookings', (select count(*) from bookings where created_at >= since),
    'whatsapp', (select count(*) from events where type='whatsapp_click' and created_at >= since),
    'top_pages', coalesce((select jsonb_agg(t) from (select path, count(*) c from events where type='page_view' and created_at >= since group by path order by c desc limit 10) t), '[]'),
    'top_services', coalesce((select jsonb_agg(t) from (select path, count(*) c from events where type='service_view' and created_at >= since group by path order by c desc limit 10) t), '[]'),
    'top_refs', coalesce((select jsonb_agg(t) from (select coalesce(nullif(ref,''),'مباشر') ref, count(*) c from events where type='page_view' and created_at >= since group by 1 order by c desc limit 10) t), '[]'),
    'daily', coalesce((select jsonb_agg(t order by d) from (select date_trunc('day', created_at)::date d, count(*) filter (where type='page_view') v, count(*) filter (where type='analysis_completed') a, count(*) filter (where type='booking_submitted') b from events where created_at >= since group by 1) t), '[]'),
    'booking_status', coalesce((select jsonb_object_agg(status, c) from (select status, count(*) c from bookings group by status) t), '{}')
  );
end $$;
revoke all on function public.admin_stats(int) from public;
grant execute on function public.admin_stats(int) to authenticated;

-- updated_at trigger
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['settings','services','faqs','branches','articles'] loop
    execute format('drop trigger if exists trg_touch on public.%I; create trigger trg_touch before update on public.%I for each row execute function public.touch_updated_at();', t, t);
  end loop;
end $$;

-- Storage bucket for media (public read, admin write)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do nothing;
create policy media_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy media_admin_update on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy media_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());

-- Explicit API grants (RLS policies above still decide which rows are visible)
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.services, public.faqs, public.branches, public.articles to anon, authenticated;
grant insert, update, delete on public.settings, public.services, public.faqs, public.branches, public.articles to authenticated;
grant select, update, delete on public.bookings to authenticated;
grant select, delete on public.events to authenticated;
grant select on public.admins to authenticated;
revoke all on public.bookings from anon;
revoke all on public.events from anon;
revoke all on public.admins from anon;
