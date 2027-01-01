create table if not exists briefs (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  organization text not null default '',
  interest text not null,
  message text not null default '',
  emailed boolean not null default false
);
