-- =====================================================================
-- Building-Msjc — rode este arquivo inteiro no SQL Editor do Supabase.
-- Pode ser executado mais de uma vez sem apagar dados.
-- =====================================================================

-- 1) TABELA -----------------------------------------------------------
create table if not exists public.pedidos (
  id                   uuid primary key default gen_random_uuid(),
  cliente_nome         text not null check (btrim(cliente_nome) <> ''),
  vendedor             text,
  prazo_entrega        date not null,
  dias_fabricacao      integer not null default 5 check (dias_fabricacao between 0 and 365),
  status               text not null default 'Orçamento'
                       check (status in ('Orçamento','Aguardando Início','Em Fabricação','Finalizado','Entregue')),
  endereco             text,
  itens_pedido         text,
  mdfs                 text,
  puxadores            text,
  detalhes_importantes text,
  valor_total          numeric(12,2) check (valor_total >= 0),
  sinal_pago           numeric(12,2) check (sinal_pago >= 0),
  pdf_url              text,   -- caminho do arquivo dentro do bucket
  pdf_nome_original    text,
  criado_por           text,
  ultima_alteracao_por text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists pedidos_prazo_idx on public.pedidos (prazo_entrega);

-- 2) TRIGGER: updated_at e autoria ------------------------------------
-- O e-mail vem do login, então ninguém consegue "assinar" por outra pessoa.
create or replace function public.pedidos_auditoria()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  email text := auth.jwt() ->> 'email';
begin
  new.updated_at := now();

  if tg_op = 'INSERT' then
    new.created_at := now();
    new.criado_por := coalesce(email, new.criado_por);
  else
    new.created_at := old.created_at;
    new.criado_por := old.criado_por;
  end if;

  new.ultima_alteracao_por := coalesce(email, new.ultima_alteracao_por);
  return new;
end;
$$;

drop trigger if exists pedidos_auditoria on public.pedidos;
create trigger pedidos_auditoria
  before insert or update on public.pedidos
  for each row execute function public.pedidos_auditoria();

-- 3) PERMISSÕES + RLS -------------------------------------------------
-- Usuários logados leem, criam e editam. Ninguém apaga pelo app.
revoke all on public.pedidos from anon, authenticated;
grant select, insert, update on public.pedidos to authenticated;
grant all on public.pedidos to service_role;

alter table public.pedidos enable row level security;

drop policy if exists "equipe le pedidos" on public.pedidos;
create policy "equipe le pedidos" on public.pedidos
  for select to authenticated using (true);

drop policy if exists "equipe cria pedidos" on public.pedidos;
create policy "equipe cria pedidos" on public.pedidos
  for insert to authenticated with check (true);

drop policy if exists "equipe edita pedidos" on public.pedidos;
create policy "equipe edita pedidos" on public.pedidos
  for update to authenticated using (true) with check (true);

-- 4) STORAGE: bucket privado, só PDF, no máximo 10 MB -----------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('projetos-pdf', 'projetos-pdf', false, 10485760, array['application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "equipe le pdf" on storage.objects;
create policy "equipe le pdf" on storage.objects
  for select to authenticated using (bucket_id = 'projetos-pdf');

drop policy if exists "equipe envia pdf" on storage.objects;
create policy "equipe envia pdf" on storage.objects
  for insert to authenticated with check (bucket_id = 'projetos-pdf');

-- necessário para apagar o arquivo antigo quando o PDF é substituído
drop policy if exists "equipe remove pdf" on storage.objects;
create policy "equipe remove pdf" on storage.objects
  for delete to authenticated using (bucket_id = 'projetos-pdf');

-- 5) REALTIME ---------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pedidos'
  ) then
    alter publication supabase_realtime add table public.pedidos;
  end if;
end $$;
