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


-- ========== RPC: publicar anúncio (admin) ==========
-- Ajuste a verificação de senha conforme a sua política
create or replace function public.publicar_anuncio_admin(
  senha_admin text,
  p_tipo text,
  p_nome text,
  p_descricao text,
  p_whatsapp text,
  p_provincia text,
  p_municipio text,
  p_dias integer
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_expira timestamptz;
  v_id uuid;
  v_wa text;
begin
  if senha_admin is distinct from '1990Racy1%' then
    raise exception 'Senha admin inválida';
  end if;

  v_expira := now() + make_interval(days => greatest(coalesce(p_dias, 30), 1));
  v_wa := nullif(regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g'), '');

  if p_tipo = 'banner' then
    insert into public.banners_patrocinados (titulo, descricao, link_url, link_destino, provincia, ativo, expira_em)
    values (
      p_nome,
      p_descricao,
      case when v_wa is not null then 'https://wa.me/' || v_wa else null end,
      case when v_wa is not null then 'https://wa.me/' || v_wa else null end,
      coalesce(nullif(p_provincia, ''), 'TODAS'),
      true,
      v_expira
    )
    returning id into v_id;
  else
    insert into public.parceiros_destaque (nome, titulo, descricao, whatsapp, link_whatsapp, provincia, municipio, categoria, ativo, expira_em)
    values (
      p_nome,
      p_nome,
      p_descricao,
      v_wa,
      case when v_wa is not null then 'https://wa.me/' || v_wa else null end,
      coalesce(nullif(p_provincia, ''), 'TODAS'),
      nullif(p_municipio, ''),
      'destaque',
      true,
      v_expira
    )
    returning id into v_id;
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'expira_em', v_expira);
end;
$$;

grant execute on function public.publicar_anuncio_admin(text, text, text, text, text, text, text, integer) to anon, authenticated;

-- Colunas de expiração (se ainda não existirem)
alter table public.banners_patrocinados add column if not exists expira_em timestamptz;
alter table public.banners_patrocinados add column if not exists descricao text;
alter table public.parceiros_destaque add column if not exists expira_em timestamptz;


-- ========== RPC: alternar status anúncio ==========
create or replace function public.alternar_status_anuncio_admin(
  senha_admin text,
  p_id uuid,
  p_ativo boolean,
  p_tipo text default 'parceiro'
)
returns jsonb
language plpgsql
security definer
as $$
begin
  if senha_admin is distinct from '1990Racy1%' then
    raise exception 'Senha admin inválida';
  end if;

  if p_tipo = 'banner' then
    update public.banners_patrocinados set ativo = p_ativo where id = p_id;
  else
    update public.parceiros_destaque set ativo = p_ativo where id = p_id;
  end if;

  return jsonb_build_object('ok', true, 'id', p_id, 'ativo', p_ativo);
end;
$$;

grant execute on function public.alternar_status_anuncio_admin(text, uuid, boolean, text) to anon, authenticated;

-- ========== RPC: apagar anúncio ==========
create or replace function public.apagar_anuncio_admin(
  senha_admin text,
  p_id uuid,
  p_tipo text default 'parceiro'
)
returns jsonb
language plpgsql
security definer
as $$
begin
  if senha_admin is distinct from '1990Racy1%' then
    raise exception 'Senha admin inválida';
  end if;

  if p_tipo = 'banner' then
    delete from public.banners_patrocinados where id = p_id;
  else
    delete from public.parceiros_destaque where id = p_id;
  end if;

  return jsonb_build_object('ok', true, 'id', p_id, 'apagado', true);
end;
$$;

grant execute on function public.apagar_anuncio_admin(text, uuid, text) to anon, authenticated;


-- Colunas categoria / imagem_url
alter table public.parceiros_destaque add column if not exists imagem_url text;
alter table public.parceiros_destaque add column if not exists categoria text;
alter table public.banners_patrocinados add column if not exists imagem_url text;
alter table public.banners_patrocinados add column if not exists categoria text;

-- RPC atualizada com categoria e imagem
create or replace function public.publicar_anuncio_admin(
  senha_admin text,
  p_tipo text,
  p_nome text,
  p_descricao text,
  p_whatsapp text,
  p_provincia text,
  p_municipio text,
  p_dias integer,
  p_categoria text default 'Outros',
  p_imagem_url text default null
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_expira timestamptz;
  v_id uuid;
  v_wa text;
  v_link text;
begin
  if senha_admin is distinct from '1990Racy1%' then
    raise exception 'Senha admin inválida';
  end if;

  v_expira := now() + make_interval(days => greatest(coalesce(p_dias, 30), 1));
  v_wa := nullif(regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g'), '');
  if v_wa is not null and length(v_wa) = 9 then
    v_wa := '244' || v_wa;
  end if;
  v_link := case when v_wa is not null then 'https://wa.me/' || v_wa else null end;

  if p_tipo = 'banner' then
    insert into public.banners_patrocinados (titulo, descricao, link_url, link_destino, provincia, categoria, imagem_url, ativo, expira_em)
    values (
      p_nome, p_descricao, v_link, v_link,
      coalesce(nullif(p_provincia, ''), 'TODAS'),
      coalesce(nullif(p_categoria, ''), 'Outros'),
      p_imagem_url, true, v_expira
    ) returning id into v_id;
  else
    insert into public.parceiros_destaque (nome, titulo, descricao, whatsapp, link_whatsapp, provincia, municipio, categoria, imagem_url, ativo, expira_em)
    values (
      p_nome, p_nome, p_descricao, v_wa, v_link,
      coalesce(nullif(p_provincia, ''), 'TODAS'),
      nullif(p_municipio, ''),
      coalesce(nullif(p_categoria, ''), 'Outros'),
      p_imagem_url, true, v_expira
    ) returning id into v_id;
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'expira_em', v_expira, 'imagem_url', p_imagem_url);
end;
$$;

grant execute on function public.publicar_anuncio_admin(text, text, text, text, text, text, text, integer, text, text) to anon, authenticated;

-- Storage: criar bucket público "anuncios" no dashboard se ainda não existir
-- insert into storage.buckets (id, name, public) values ('anuncios', 'anuncios', true) on conflict do nothing;


-- Motoristas / entregadores parceiros
create table if not exists public.motoristas_parceiros (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  veiculo text,
  whatsapp text,
  provincia text,
  municipio text,
  ativo boolean default true,
  created_at timestamptz default now()
);
alter table public.motoristas_parceiros enable row level security;
create policy if not exists "leitura motoristas ativos" on public.motoristas_parceiros for select using (true);
create policy if not exists "insert motoristas anon" on public.motoristas_parceiros for insert with check (true);
create policy if not exists "update motoristas anon" on public.motoristas_parceiros for update using (true);
create policy if not exists "delete motoristas anon" on public.motoristas_parceiros for delete using (true);
