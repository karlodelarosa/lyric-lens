-- Metadata only: tagging never moves, copies, or changes the public URL of media.
create table if not exists public.asset_usage (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id text not null,
  is_background boolean not null default false,
  primary key (organization_id, asset_id)
);
alter table public.asset_usage enable row level security;
create policy "asset_usage_org_member_select" on public.asset_usage for select to authenticated
  using (public.is_org_member(organization_id));
create policy "asset_usage_org_member_insert" on public.asset_usage for insert to authenticated
  with check (public.is_org_member(organization_id));
create policy "asset_usage_org_member_update" on public.asset_usage for update to authenticated
  using (public.is_org_member(organization_id)) with check (public.is_org_member(organization_id));
