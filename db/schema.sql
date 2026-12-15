-- Run once as migration owner. Set the application role password separately.
begin;
create role labs_forma_studio_app login noinherit nosuperuser nocreatedb nocreaterole nobypassrls;
create schema labs_forma_studio;
revoke all on schema labs_forma_studio from public;
grant usage on schema labs_forma_studio to labs_forma_studio_app;
create table labs_forma_studio.workspaces (
 workspace text primary key check(length(workspace)=64),
 version uuid not null,
 state jsonb not null,
 saved_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '30 days'
);
create index on labs_forma_studio.workspaces(expires_at);

alter table labs_forma_studio.workspaces enable row level security;
create policy isolate_workspace on labs_forma_studio.workspaces for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.workspaces to labs_forma_studio_app;
create table labs_forma_studio.rate_limits (
 bucket text primary key, hits integer not null default 1, created_at timestamptz not null default now()
);
alter table labs_forma_studio.rate_limits enable row level security;
create policy throttle on labs_forma_studio.rate_limits for all to labs_forma_studio_app using(true) with check(true);
grant select,insert,update on labs_forma_studio.rate_limits to labs_forma_studio_app;

create table labs_forma_studio.devices (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.devices enable row level security;
create policy isolate_workspace on labs_forma_studio.devices for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.devices to labs_forma_studio_app;

create table labs_forma_studio.specifications (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.specifications enable row level security;
create policy isolate_workspace on labs_forma_studio.specifications for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.specifications to labs_forma_studio_app;

create table labs_forma_studio.variants (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.variants enable row level security;
create policy isolate_workspace on labs_forma_studio.variants for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.variants to labs_forma_studio_app;

create table labs_forma_studio.bundles (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.bundles enable row level security;
create policy isolate_workspace on labs_forma_studio.bundles for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.bundles to labs_forma_studio_app;

create table labs_forma_studio.comparisons (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.comparisons enable row level security;
create policy isolate_workspace on labs_forma_studio.comparisons for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.comparisons to labs_forma_studio_app;

create table labs_forma_studio.desk_plans (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.desk_plans enable row level security;
create policy isolate_workspace on labs_forma_studio.desk_plans for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.desk_plans to labs_forma_studio_app;

create table labs_forma_studio.carts (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.carts enable row level security;
create policy isolate_workspace on labs_forma_studio.carts for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.carts to labs_forma_studio_app;

create table labs_forma_studio.orders (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.orders enable row level security;
create policy isolate_workspace on labs_forma_studio.orders for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.orders to labs_forma_studio_app;

create table labs_forma_studio.inventory (
 workspace text not null references labs_forma_studio.workspaces(workspace) on delete cascade,
 ordinal integer not null check(ordinal between 1 and 2500),
 payload jsonb not null,
 primary key(workspace,ordinal)
);

alter table labs_forma_studio.inventory enable row level security;
create policy isolate_workspace on labs_forma_studio.inventory for all to labs_forma_studio_app
 using (workspace = nullif(current_setting('labs.owner',true),''))
 with check (workspace = nullif(current_setting('labs.owner',true),''));
grant select,insert,update,delete on labs_forma_studio.inventory to labs_forma_studio_app;
commit;
