-- Run once in the existing private frameoverdrive schema.
create table frameoverdrive.pilots (
 handle text primary key check (char_length(handle) between 1 and 24),
 frame_id text not null check (char_length(frame_id) between 1 and 24),
 salt text not null,
 verifier text not null,
 recovery_hash text not null,
 session_hash text unique,
 expires_at timestamptz,
 revision bigint not null default 1 check (revision > 0),
 snapshot jsonb not null check (jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=524288),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table frameoverdrive.request_limits (
 bucket text primary key,
 hits integer not null,
 renew_at timestamptz not null
);
create index request_limits_expiry on frameoverdrive.request_limits(renew_at);
alter table frameoverdrive.pilots enable row level security;
alter table frameoverdrive.request_limits enable row level security;
-- Only the server connects. No public Data API policies or client grants.
revoke all on table frameoverdrive.pilots,frameoverdrive.request_limits from public,anon,authenticated,service_role;
-- A later accidental grant or permissive policy must not give browser roles access.
create policy block_browser_roles on frameoverdrive.pilots as restrictive for all to anon,authenticated using(false) with check(false);
create policy block_browser_roles on frameoverdrive.request_limits as restrictive for all to anon,authenticated using(false) with check(false);
