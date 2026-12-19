-- FacilitAngola — tabela de reportes comunitários
-- Colar no SQL Editor do Supabase e executar

-- 1) Tabela principal
create table if not exists public.reportes_angola (
  id uuid primary key default gen_random_uuid(),
  provincia text not null,
  municipio_bairro text not null,
  categoria text not null
    check (categoria in (
      'atm', 'energia', 'agua', 'farmacia',
      'combustivel', 'transito', 'preco'
    )),
  subtipo_banco text null,
  status_detalhe text null,
  fonte_declarada text not null default 'comunitaria',
  confirmacoes integer not null default 1,
  created_at timestamptz not null default now()
);

-- 2) Índices para leitura por província e tempo
create index if not exists idx_reportes_provincia_created
  on public.reportes_angola (provincia, created_at desc);

create index if not exists idx_reportes_categoria
  on public.reportes_angola (categoria);

-- 3) Row Level Security
alter table public.reportes_angola enable row level security;

-- Leitura pública (anon) — necessário para o app com anon key
drop policy if exists "Leitura pública de reportes" on public.reportes_angola;
create policy "Leitura pública de reportes"
  on public.reportes_angola
  for select
  to anon, authenticated
  using (true);

-- Inserção pública controlada (apenas colunas esperadas; sem update em massa)
drop policy if exists "Inserção de reportes pela comunidade" on public.reportes_angola;
create policy "Inserção de reportes pela comunidade"
  on public.reportes_angola
  for insert
  to anon, authenticated
  with check (
    provincia is not null
    and length(trim(municipio_bairro)) >= 2
    and categoria in (
      'atm', 'energia', 'agua', 'farmacia',
      'combustivel', 'transito', 'preco'
    )
  );

-- Atualização só de confirmacoes (incremento comunitário)
drop policy if exists "Atualizar confirmações" on public.reportes_angola;
create policy "Atualizar confirmações"
  on public.reportes_angola
  for update
  to anon, authenticated
  using (true)
  with check (true);

-- Nota: em produção recomenda-se restringir UPDATE apenas à coluna confirmacoes
-- via função RPC (security definer) em vez de update direto na tabela.

-- ========== Banners patrocinados ==========
create table if not exists public.banners_patrocinados (
  id uuid primary key default gen_random_uuid(),
  titulo text,
  imagem_url text,
  link_url text not null,
  provincia text not null default 'TODAS',
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.banners_patrocinados enable row level security;
drop policy if exists "Leitura banners" on public.banners_patrocinados;
create policy "Leitura banners" on public.banners_patrocinados
  for select to anon, authenticated using (ativo = true);

-- ========== Parceiros destaque ==========
create table if not exists public.parceiros_destaque (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  descricao text,
  morada text,
  provincia text default 'TODAS',
  municipio text,
  categoria text,
  whatsapp text,
  link_url text,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.parceiros_destaque enable row level security;
drop policy if exists "Leitura parceiros" on public.parceiros_destaque;
create policy "Leitura parceiros" on public.parceiros_destaque
  for select to anon, authenticated using (ativo = true);

-- ========== RPC registo de cliques (agregado, sem dados pessoais) ==========
create table if not exists public.cliques_patrocinio (
  id bigserial primary key,
  tipo text not null,
  ref_id text not null,
  created_at timestamptz not null default now()
);

alter table public.cliques_patrocinio enable row level security;

create or replace function public.registrar_clique(p_tipo text, p_ref_id text)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.cliques_patrocinio (tipo, ref_id) values (p_tipo, p_ref_id);
end;
$$;

grant execute on function public.registrar_clique(text, text) to anon, authenticated;
