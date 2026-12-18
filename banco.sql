-- Representantes Top Ultra — banco (Supabase → SQL Editor → colar e rodar uma vez)

create table if not exists perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null default '',
  admin boolean not null default false
);

create table if not exists cotacoes (
  id uuid primary key default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  vendedor_id uuid not null default auth.uid() references auth.users,
  vendedor text, tipo text not null check (tipo in ('revenda','final')),
  cliente text not null, cidade text, pagamento text, pagamento_txt text, obs text,
  entrada jsonb not null, itens jsonb not null, faixa int,
  total_produtos numeric(12,2), desconto numeric(12,2), frete numeric(12,2), excedente numeric(12,2),
  total numeric(12,2) not null, comissao numeric(12,2) not null, comissao_pct numeric(6,2)
);

alter table perfis enable row level security;
alter table cotacoes enable row level security;

create or replace function eh_admin() returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select admin from perfis where id = auth.uid()), false) $$;

drop policy if exists perfil_ler on perfis;
create policy perfil_ler on perfis for select using (id = auth.uid() or eh_admin());

drop policy if exists cot_ler on cotacoes;
create policy cot_ler on cotacoes for select using (vendedor_id = auth.uid() or eh_admin());
drop policy if exists cot_apagar on cotacoes;
create policy cot_apagar on cotacoes for delete using (eh_admin());
-- sem policy de insert/update: só se grava pela função abaixo

create or replace function salvar_cotacao(p jsonb) returns cotacoes
language plpgsql security definer set search_path = public as $$
declare r cotacoes; tp numeric := (p->>'total_produtos')::numeric; c numeric := (p->>'comissao')::numeric;
        ex numeric := coalesce((p->>'excedente')::numeric, 0);
begin
  if auth.uid() is null then raise exception 'Faça login.'; end if;
  if coalesce(trim(p->>'cliente'),'') = '' then raise exception 'Informe o cliente.'; end if;
  if tp is null or tp <= 0 then raise exception 'Cotação sem produtos.'; end if;
  if c < 0 or c > tp * 0.10 + ex * 0.50 + 0.05 then raise exception 'Comissão fora do permitido.'; end if;
  if p->>'tipo' = 'revenda' and (p->>'total')::numeric < 20000 then raise exception 'Pedido mínimo de revenda: R$ 20.000,00.'; end if;
  insert into cotacoes (vendedor_id, vendedor, tipo, cliente, cidade, pagamento, pagamento_txt, obs, entrada, itens, faixa,
                        total_produtos, desconto, frete, excedente, total, comissao, comissao_pct)
  values (auth.uid(), coalesce((select nome from perfis where id = auth.uid()), p->>'vendedor'), p->>'tipo',
          trim(p->>'cliente'), p->>'cidade', p->>'pagamento', p->>'pagamento_txt', p->>'obs', p->'entrada', p->'itens',
          (p->>'faixa')::int, tp, (p->>'desconto')::numeric, (p->>'frete')::numeric, ex,
          (p->>'total')::numeric, c, (p->>'comissao_pct')::numeric)
  returning * into r;
  return r;
end $$;
grant execute on function salvar_cotacao(jsonb) to authenticated;
