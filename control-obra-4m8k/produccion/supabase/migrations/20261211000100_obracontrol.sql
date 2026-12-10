create schema obracontrol_private;
revoke all on schema obracontrol_private from public;
grant usage on schema obracontrol_private to authenticated;

create table public.oc_profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  role text not null check (role in ('trabajador', 'compras', 'mixto', 'jefe'))
);

create table public.oc_sites (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 160)
);

create table public.oc_site_members (
  site_id uuid not null references public.oc_sites,
  user_id uuid not null references public.oc_profiles on delete cascade,
  primary key (site_id, user_id)
);
create index oc_site_members_user_idx on public.oc_site_members (user_id, site_id);

create table public.oc_requests (
  id uuid primary key,
  site_id uuid not null references public.oc_sites,
  author_id uuid not null references auth.users,
  material text not null check (char_length(trim(material)) between 1 and 250),
  trade text not null check (char_length(trim(trade)) between 1 and 80),
  unit text not null check (char_length(trim(unit)) between 1 and 24),
  quantity numeric(12,3) not null check (quantity between 0.001 and 999999999.999),
  bought numeric(12,3) not null default 0 check (bought between 0 and quantity),
  started boolean not null default false,
  urgent boolean not null default false,
  notes text not null default '' check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index oc_requests_site_idx on public.oc_requests (site_id, created_at);

create table public.oc_deliveries (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.oc_sites,
  supplier text not null check (char_length(trim(supplier)) between 1 and 160),
  created_at timestamptz not null default now()
);
create index oc_deliveries_site_idx on public.oc_deliveries (site_id, created_at);

create table public.oc_delivery_lines (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.oc_deliveries,
  site_id uuid not null references public.oc_sites,
  material text not null check (char_length(trim(material)) between 1 and 250),
  trade text not null check (char_length(trim(trade)) between 1 and 80),
  unit text not null check (char_length(trim(unit)) between 1 and 24),
  quantity numeric(12,3) not null check (quantity between 0.001 and 999999999.999),
  received numeric(12,3) not null default 0 check (received between 0 and quantity)
);
create index oc_delivery_lines_site_idx on public.oc_delivery_lines (site_id, delivery_id);

create table public.oc_documents (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.oc_deliveries,
  site_id uuid not null references public.oc_sites,
  author_id uuid not null references auth.users,
  kind text not null check (kind in ('factura', 'albaran')),
  supplier text not null check (char_length(trim(supplier)) between 1 and 160),
  number text not null check (char_length(trim(number)) between 1 and 100),
  issued_on date not null,
  net numeric(16,2) not null check (net >= 0),
  gross numeric(16,2) not null check (gross >= net),
  created_at timestamptz not null default now(),
  unique (delivery_id, kind)
);
create index oc_documents_site_idx on public.oc_documents (site_id, issued_on);

create table public.oc_cost_lines (
  document_id uuid not null references public.oc_documents,
  line_id uuid not null references public.oc_delivery_lines,
  site_id uuid not null references public.oc_sites,
  unit_price numeric(12,4) not null check (unit_price between 0 and 99999999.9999),
  vat numeric(5,2) not null check (vat between 0 and 100),
  net numeric(16,2) not null check (net >= 0),
  gross numeric(16,2) not null check (gross >= net),
  primary key (document_id, line_id)
);
create index oc_cost_lines_site_idx on public.oc_cost_lines (site_id);

create table public.oc_receipts (
  id uuid primary key,
  delivery_id uuid not null references public.oc_deliveries,
  site_id uuid not null references public.oc_sites,
  author_id uuid not null references auth.users,
  notes text not null check (char_length(notes) <= 2000),
  created_at timestamptz not null default now()
);
create index oc_receipts_site_idx on public.oc_receipts (site_id, delivery_id);

create table public.oc_receipt_lines (
  receipt_id uuid not null references public.oc_receipts,
  line_id uuid not null references public.oc_delivery_lines,
  site_id uuid not null references public.oc_sites,
  quantity numeric(12,3) not null check (quantity between 0.001 and 999999999.999),
  primary key (receipt_id, line_id)
);
create index oc_receipt_lines_site_idx on public.oc_receipt_lines (site_id);

create table public.oc_files (
  path text primary key,
  site_id uuid not null references public.oc_sites,
  request_id uuid references public.oc_requests,
  document_id uuid references public.oc_documents,
  receipt_id uuid references public.oc_receipts,
  check (num_nonnulls(request_id, document_id, receipt_id) = 1)
);
create index oc_files_site_idx on public.oc_files (site_id);

create table public.oc_audit (
  id bigint generated always as identity primary key,
  site_id uuid not null references public.oc_sites,
  actor_id uuid not null references auth.users,
  action text not null,
  entity_id uuid not null,
  created_at timestamptz not null default now()
);
create index oc_audit_site_idx on public.oc_audit (site_id, created_at);

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'oc_profiles', 'oc_sites', 'oc_site_members', 'oc_requests', 'oc_deliveries',
    'oc_delivery_lines', 'oc_documents', 'oc_cost_lines', 'oc_receipts',
    'oc_receipt_lines', 'oc_files', 'oc_audit'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', table_name);
    execute format('grant select on public.%I to authenticated', table_name);
  end loop;
end $$;

create function obracontrol_private.role() returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce((select role from public.oc_profiles where id = (select auth.uid())), '');
$$;

create function obracontrol_private.can_access(p_site uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select p_site is not null and (
    obracontrol_private.role() = 'jefe'
    or exists (select 1 from public.oc_site_members where site_id = p_site and user_id = (select auth.uid()))
  );
$$;

create function obracontrol_private.can_upload(p_path text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select case when
    p_path ~ '^[0-9a-f-]{36}/(documento|material)/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'
    and split_part(p_path, '/', 1) ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
  then split_part(p_path, '/', 3) = (select auth.uid())::text
    and exists (select 1 from public.oc_sites where id = split_part(p_path, '/', 1)::uuid)
    and obracontrol_private.can_access(split_part(p_path, '/', 1)::uuid)
    and case split_part(p_path, '/', 2)
      when 'documento' then obracontrol_private.role() in ('compras', 'mixto', 'jefe')
      else obracontrol_private.role() in ('trabajador', 'mixto', 'jefe') and p_path !~ '\.pdf$'
    end
  else false end;
$$;

revoke all on all functions in schema obracontrol_private from public, anon, authenticated;
grant execute on function obracontrol_private.role(), obracontrol_private.can_access(uuid),
  obracontrol_private.can_upload(text) to authenticated;

create policy oc_profiles_read on public.oc_profiles for select to authenticated
  using (id = (select auth.uid()) or (select obracontrol_private.role()) = 'jefe');
create policy oc_members_read on public.oc_site_members for select to authenticated
  using (user_id = (select auth.uid()) or (select obracontrol_private.role()) = 'jefe');
create policy oc_sites_read on public.oc_sites for select to authenticated
  using (obracontrol_private.can_access(id));

do $$
declare table_name text;
begin
  foreach table_name in array array['oc_requests', 'oc_deliveries', 'oc_delivery_lines', 'oc_receipts', 'oc_receipt_lines']
  loop
    execute format('create policy oc_site_read on public.%I for select to authenticated using (obracontrol_private.can_access(site_id))', table_name);
  end loop;
  foreach table_name in array array['oc_documents', 'oc_cost_lines']
  loop
    execute format($policy$create policy oc_finance_read on public.%I for select to authenticated
      using (obracontrol_private.can_access(site_id) and (select obracontrol_private.role()) in ('compras', 'mixto', 'jefe'))$policy$, table_name);
  end loop;
end $$;

create policy oc_files_read on public.oc_files for select to authenticated using (
  obracontrol_private.can_access(site_id)
  and (document_id is null or (select obracontrol_private.role()) in ('compras', 'mixto', 'jefe'))
);
create policy oc_audit_read on public.oc_audit for select to authenticated
  using ((select obracontrol_private.role()) = 'jefe');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('obracontrol-private', 'obracontrol-private', false, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

create policy oc_storage_read on storage.objects for select to authenticated using (
  bucket_id = 'obracontrol-private' and exists (
    select 1 from public.oc_files f where f.path = objects.name
  )
);
create policy oc_storage_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'obracontrol-private' and obracontrol_private.can_upload(name)
);

create function obracontrol_private.match_key(p_text text) returns text
language sql immutable set search_path = ''
as $$
  select regexp_replace(translate(lower(trim(p_text)), 'áéíóúü', 'aeiouu'), '[[:space:]]+', ' ', 'g');
$$;

create unique index oc_documents_number_idx on public.oc_documents
  (site_id, kind, obracontrol_private.match_key(supplier), obracontrol_private.match_key(number));

create function obracontrol_private.unit_key(p_unit text) returns text
language sql immutable strict set search_path = ''
as $$
  select case
    when unit in ('m2','m²') then 'm²'
    when unit in ('m3','m³') then 'm³'
    when unit in ('u','ud','uds','unidad','unidades') then 'uds'
    when unit in ('l','litro','litros') then 'l'
    when unit in ('saco','sacos') then 'sacos'
    when unit in ('rollo','rollos') then 'rollos'
    when unit in ('caja','cajas') then 'cajas'
    when unit in ('barra','barras') then 'barras'
    when unit in ('palet','palets') then 'palets'
    else unit
  end
  from (select rtrim(obracontrol_private.match_key(p_unit), '.') as unit) normalized;
$$;

create function obracontrol_private.lock_site(p_site uuid, p_roles text[]) returns void
language plpgsql set search_path = ''
as $$
begin
  if not obracontrol_private.can_access(p_site) or not (obracontrol_private.role() = any(p_roles)) then
    raise exception 'No tienes permiso para esta operación.' using errcode = '42501';
  end if;
  perform 1 from public.oc_sites where id = p_site for update;
  if not found then raise exception 'Obra no encontrada.'; end if;
  if not obracontrol_private.can_access(p_site) or not (obracontrol_private.role() = any(p_roles)) then
    raise exception 'No tienes permiso para esta operación.' using errcode = '42501';
  end if;
end;
$$;

create function obracontrol_private.attach_files(
  p_site uuid, p_kind text, p_files text[], p_request uuid, p_document uuid, p_receipt uuid
) returns void language plpgsql set search_path = ''
as $$
declare file_path text;
begin
  if cardinality(p_files) > 8 then raise exception 'Máximo de ocho archivos por registro.'; end if;
  foreach file_path in array coalesce(p_files, array[]::text[]) loop
    if file_path is null or split_part(file_path, '/', 1) <> p_site::text
       or split_part(file_path, '/', 2) <> p_kind
       or obracontrol_private.can_upload(file_path) is not true
       or not exists (select 1 from storage.objects where bucket_id = 'obracontrol-private' and name = file_path)
    then raise exception 'Adjunto no válido.'; end if;
    insert into public.oc_files (path, site_id, request_id, document_id, receipt_id)
    values (file_path, p_site, p_request, p_document, p_receipt);
  end loop;
end;
$$;

create function public.oc_create_site(p_name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare site uuid;
begin
  if obracontrol_private.role() <> 'jefe' then
    raise exception 'Solo el jefe puede crear obras.' using errcode = '42501';
  end if;
  insert into public.oc_sites (name) values (trim(p_name)) returning id into site;
  insert into public.oc_audit (site_id, actor_id, action, entity_id)
    values (site, auth.uid(), 'Obra creada', site);
  return site;
end;
$$;

create function public.oc_set_site_member(p_site uuid, p_user uuid, p_access boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform obracontrol_private.lock_site(p_site, array['jefe']);
  if p_access is null or not exists (
    select 1 from public.oc_profiles where id = p_user and role <> 'jefe'
  ) then raise exception 'Selecciona una cuenta del equipo válida.'; end if;
  if p_access then
    insert into public.oc_site_members (site_id, user_id) values (p_site, p_user)
      on conflict do nothing;
  else
    delete from public.oc_site_members where site_id = p_site and user_id = p_user;
  end if;
  if found then
    insert into public.oc_audit (site_id, actor_id, action, entity_id)
    values (p_site, auth.uid(), case when p_access then 'Acceso concedido' else 'Acceso retirado' end, p_user);
  end if;
end;
$$;

create function public.oc_request_material(
  p_site uuid, p_id uuid, p_material text, p_trade text, p_unit text, p_quantity numeric,
  p_urgent boolean, p_notes text, p_files text[]
) returns uuid language plpgsql security definer set search_path = ''
as $$
begin
  perform obracontrol_private.lock_site(p_site, array['trabajador','mixto','jefe']);
  insert into public.oc_requests (id, site_id, author_id, material, trade, unit, quantity, urgent, notes)
  values (p_id, p_site, auth.uid(), trim(p_material), trim(p_trade), trim(p_unit), p_quantity, p_urgent, trim(p_notes));
  perform obracontrol_private.attach_files(p_site, 'material', p_files, p_id, null, null);
  insert into public.oc_audit (site_id, actor_id, action, entity_id)
    values (p_site, auth.uid(), 'Material pedido', p_id);
  return p_id;
end;
$$;

create function public.oc_set_purchase_started(p_site uuid, p_request uuid, p_started boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform obracontrol_private.lock_site(p_site, array['compras','mixto','jefe']);
  update public.oc_requests set started = p_started
    where id = p_request and site_id = p_site and bought < quantity;
  if not found then raise exception 'Ya no hay material pendiente de comprar en este pedido.'; end if;
  insert into public.oc_audit (site_id, actor_id, action, entity_id)
    values (p_site, auth.uid(), case when p_started then 'Compra en curso' else 'Compra reabierta' end, p_request);
end;
$$;

create function public.oc_save_document(
  p_site uuid, p_kind text, p_supplier text, p_number text, p_date date, p_expected_gross numeric,
  p_delivery uuid, p_lines jsonb, p_files text[], p_request uuid default null
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  delivery uuid := p_delivery;
  document uuid;
  material_line uuid;
  line record;
  request record;
  unallocated numeric;
  allocated numeric;
  line_net numeric;
  line_gross numeric;
  total_net numeric := 0;
  total_gross numeric := 0;
  by_rate_gross numeric;
  used_lines uuid[] := '{}';
begin
  perform obracontrol_private.lock_site(p_site, array['compras','mixto','jefe']);
  if p_kind is null or p_kind not in ('factura', 'albaran') or jsonb_typeof(p_lines) is distinct from 'array' then
    raise exception 'Documento o líneas no válidos.';
  end if;
  if jsonb_array_length(p_lines) not between 1 and 100 or coalesce(cardinality(p_files), 0) = 0 then
    raise exception 'Añade entre una y cien líneas y al menos una foto o PDF.';
  end if;
  if p_request is not null and (p_delivery is not null or not exists (
    select 1 from public.oc_requests where id = p_request and site_id = p_site
  )) then raise exception 'El pedido seleccionado no pertenece a esta compra.'; end if;
  if delivery is null then
    insert into public.oc_deliveries (site_id, supplier) values (p_site, trim(p_supplier)) returning id into delivery;
  elsif not exists (
    select 1 from public.oc_documents
    where site_id = p_site and delivery_id = delivery and kind <> p_kind
      and obracontrol_private.match_key(supplier) = obracontrol_private.match_key(p_supplier)
  ) then
    raise exception 'Solo se pueden vincular una factura y un albarán de la misma obra y proveedor.';
  end if;

  insert into public.oc_documents (delivery_id, site_id, author_id, kind, supplier, number, issued_on, net, gross)
    values (delivery, p_site, auth.uid(), p_kind, trim(p_supplier), trim(p_number), p_date, 0, 0)
    returning id into document;
  for line in select * from jsonb_to_recordset(p_lines) as l(
    material text, trade text, unit text, quantity numeric(12,3), unit_price numeric(12,4), vat numeric(5,2)
  ) loop
    if line.quantity is null or line.quantity <= 0 then raise exception 'La cantidad debe ser mayor que cero.'; end if;
    if p_delivery is null then
      insert into public.oc_delivery_lines (delivery_id, site_id, material, trade, unit, quantity)
        values (delivery, p_site, trim(line.material), trim(line.trade), trim(line.unit), line.quantity)
        returning id into material_line;
      unallocated := line.quantity;
      for request in
        select id, quantity - bought as pending from public.oc_requests
        where site_id = p_site and bought < quantity
          and obracontrol_private.match_key(material) = obracontrol_private.match_key(line.material)
          and obracontrol_private.unit_key(unit) = obracontrol_private.unit_key(line.unit)
          and obracontrol_private.match_key(trade) = obracontrol_private.match_key(line.trade)
        order by (p_request is not null and id = p_request) desc, started desc, urgent desc, created_at, id
      loop
        exit when unallocated <= 0;
        allocated := least(unallocated, request.pending);
        update public.oc_requests set bought = bought + allocated, started = false where id = request.id;
        unallocated := unallocated - allocated;
      end loop;
    else
      select id into material_line from public.oc_delivery_lines
        where site_id = p_site and delivery_id = delivery and not (id = any(used_lines))
        and quantity = line.quantity
        and obracontrol_private.match_key(material) = obracontrol_private.match_key(line.material)
        and obracontrol_private.match_key(trade) = obracontrol_private.match_key(line.trade)
        and obracontrol_private.unit_key(unit) = obracontrol_private.unit_key(line.unit)
        order by id limit 1;
      if not found then raise exception 'Las líneas deben coincidir con la entrega vinculada.'; end if;
      used_lines := array_append(used_lines, material_line);
    end if;
    if p_kind = 'factura' then
      line_net := round(line.quantity * line.unit_price, 2);
      line_gross := line_net + round(line_net * line.vat / 100, 2);
      insert into public.oc_cost_lines (document_id, line_id, site_id, unit_price, vat, net, gross)
        values (document, material_line, p_site, line.unit_price, line.vat, line_net, line_gross);
      total_net := total_net + line_net;
      total_gross := total_gross + line_gross;
    end if;
  end loop;
  if p_delivery is not null and cardinality(used_lines) <> (
    select count(*) from public.oc_delivery_lines where delivery_id = delivery
  ) then raise exception 'El documento vinculado debe incluir todas las líneas de la entrega.'; end if;
  if p_kind = 'factura' and (p_expected_gross is null or total_gross <> p_expected_gross) then
    select total_net + sum(round(base * vat / 100, 2)) into by_rate_gross
    from (select vat, sum(net) as base from public.oc_cost_lines where document_id = document group by vat) rates;
    if p_expected_gross is distinct from by_rate_gross then
      raise exception 'El total calculado (% EUR) no coincide con el de la factura. Revisa líneas, descuentos e IVA.', total_gross;
    end if;
    -- Reparte por línea el IVA redondeado sobre la base total de cada tipo.
    with amounts as (
      select line_id, net, vat, sum(net) over (partition by vat order by line_id) as running_base
      from public.oc_cost_lines where document_id = document
    )
    update public.oc_cost_lines cost
      set gross = a.net + round(a.running_base * a.vat / 100, 2)
                        - round((a.running_base - a.net) * a.vat / 100, 2)
      from amounts a where cost.document_id = document and cost.line_id = a.line_id;
    total_gross := by_rate_gross;
  end if;

  update public.oc_documents set net = total_net, gross = total_gross where id = document;
  perform obracontrol_private.attach_files(p_site, 'documento', p_files, null, document, null);
  insert into public.oc_audit (site_id, actor_id, action, entity_id)
    values (p_site, auth.uid(), case when p_kind = 'factura' then 'Factura registrada' else 'Albarán registrado' end, document);
  return document;
end;
$$;

create function public.oc_receive(
  p_site uuid, p_id uuid, p_delivery uuid, p_lines jsonb, p_notes text, p_files text[]
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare line record;
begin
  perform obracontrol_private.lock_site(p_site, array['trabajador','mixto','jefe']);
  if not exists (select 1 from public.oc_deliveries where id = p_delivery and site_id = p_site)
      or jsonb_typeof(p_lines) is distinct from 'array' then
    raise exception 'Entrega no válida para esta obra.';
  end if;
  if jsonb_array_length(p_lines) not between 1 and 100 then raise exception 'Indica las cantidades recibidas.'; end if;
  insert into public.oc_receipts (id, delivery_id, site_id, author_id, notes)
    values (p_id, p_delivery, p_site, auth.uid(), trim(p_notes));
  for line in select * from jsonb_to_recordset(p_lines) as l(line_id uuid, quantity numeric(12,3)) loop
    if line.quantity is null or line.quantity <= 0 then raise exception 'La cantidad debe ser mayor que cero.'; end if;
    update public.oc_delivery_lines set received = received + line.quantity
      where id = line.line_id and delivery_id = p_delivery and site_id = p_site and received + line.quantity <= quantity;
    if not found then raise exception 'La cantidad supera lo pendiente o ya se registró otra recepción. Actualiza antes de reintentar.'; end if;
    insert into public.oc_receipt_lines (receipt_id, line_id, site_id, quantity)
      values (p_id, line.line_id, p_site, line.quantity);
  end loop;
  perform obracontrol_private.attach_files(p_site, 'material', p_files, null, null, p_id);
  insert into public.oc_audit (site_id, actor_id, action, entity_id)
    values (p_site, auth.uid(), 'Material recibido', p_id);
  return p_id;
end;
$$;

revoke all on all functions in schema obracontrol_private from public, anon, authenticated;
grant execute on function obracontrol_private.role(), obracontrol_private.can_access(uuid),
  obracontrol_private.can_upload(text), obracontrol_private.match_key(text) to authenticated;

revoke all on function public.oc_create_site(text),
  public.oc_set_site_member(uuid,uuid,boolean),
  public.oc_request_material(uuid,uuid,text,text,text,numeric,boolean,text,text[]),
  public.oc_set_purchase_started(uuid,uuid,boolean),
  public.oc_save_document(uuid,text,text,text,date,numeric,uuid,jsonb,text[],uuid),
  public.oc_receive(uuid,uuid,uuid,jsonb,text,text[])
from public, anon, authenticated;
grant execute on function public.oc_create_site(text),
  public.oc_set_site_member(uuid,uuid,boolean),
  public.oc_request_material(uuid,uuid,text,text,text,numeric,boolean,text,text[]),
  public.oc_set_purchase_started(uuid,uuid,boolean),
  public.oc_save_document(uuid,text,text,text,date,numeric,uuid,jsonb,text[],uuid),
  public.oc_receive(uuid,uuid,uuid,jsonb,text,text[])
to authenticated;
