-- ============================================================
-- Amigo Secreto · Família Castanheira — configuração do Supabase
-- Cola tudo isto no Supabase › SQL Editor › New query e carrega em "Run".
-- ============================================================

create table if not exists public.sugestoes (
  id       uuid primary key default gen_random_uuid(),
  pessoa   text not null check (char_length(pessoa) between 1 and 60),
  presente text not null check (char_length(presente) between 1 and 200),
  link     text not null default '' check (char_length(link) <= 3000),
  preco    text not null default '' check (char_length(preco) <= 30),
  notas    text not null default '' check (char_length(notas) <= 500),
  imagem   text not null default '' check (char_length(imagem) <= 1000),
  prioridade integer not null default 0,
  criado   timestamptz not null default now()
);

-- Qualquer pessoa com o link da página pode ver, adicionar, editar e apagar sugestões.
alter table public.sugestoes enable row level security;

drop policy if exists "ver"     on public.sugestoes;
drop policy if exists "criar"   on public.sugestoes;
drop policy if exists "editar"  on public.sugestoes;
drop policy if exists "apagar"  on public.sugestoes;
create policy "ver"    on public.sugestoes for select to anon using (true);
create policy "criar"  on public.sugestoes for insert to anon with check (true);
create policy "editar" on public.sugestoes for update to anon using (true) with check (true);
create policy "apagar" on public.sugestoes for delete to anon using (true);

grant select, insert, update, delete on public.sugestoes to anon;

-- Sugestões de 2026 importadas do Excel (só corre se a tabela estiver vazia).
insert into public.sugestoes (pessoa, presente, link, notas)
select * from (values
  ('Margarida', 'Mala de viagem riscada com porta copos', 'https://www.parfois.com/pt/pt/viagem/mala-de-viagem-riscada-com-porta-copos/247603_BLM.html', ''),
  ('Margarida', 'Mala de viagem riscada com porta copo', 'https://www.parfois.com/pt/pt/viagem/mala-de-viagem-riscada-com-porta-copo/248573_BNM.html', ''),
  ('Margarida', 'Mala de cabine amoviveis easyjet talent champanhe', 'https://imperiodasmalas.com/artigo-de-viagem-pt/mala-de-cabine-45cm-4r-amoviveis-easyjet-talent-44-champanhe-337-44ch.html', ''),
  ('Luan', 'GTA VI', '', ''),
  ('Luan', 'Tenis Adidas Campus preto 44', 'https://www.adidas.pt/sapatilhas-campus-00s/HQ8708.html?forceSelSize=44', ''),
  ('Luan', 'Bilhete NOS Alive 10 Julho (Tame Impala)', '', ''),
  ('Luan', 'trolley viagem (cabine)', '', ''),
  ('Luan', 'CARTÃO SPRINGFILED', '', ''),
  ('Luan', 'Livros de Carros :)', '', ''),
  ('Flávia', 'Poder versus Força, de David R. Hawkins - Livro', '', ''),
  ('Flávia', 'Aquecedor Termoventilador KUNFT KFH10094 (2000 W) | Worten.pt', '', ''),
  ('Flávia', 'Lancheira lisa de nylon Preto | Parfois Portugal', '', ''),
  ('Flávia', 'Jeans double up skinny soft touch', 'https://www.tiffosi.com/pt/calcas/jeans-double-up-skinny-soft-touch_p964.html', 'Tamanho L32'),
  ('Flávia', 'Camisola gola alta algodão e modal térmico', 'https://www.tezenis.com/pt/product/camisola_gola_alta_algodao_e_modal_termico-1ML12B.html', 'Tamanho M'),
  ('Flávia', 'Perfume do Lidl semelhante a clássico de luxo', 'https://versa.iol.pt/beleza/lidl/perfume-em-promocao-no-lidl-e-semelhante-a-classico-de-luxo/20250502/680f3823d34e3f0bae9d7481', ''),
  ('Jorge', 'Fones Sony com fios', '', ''),
  ('Jorge', 'Slips Tamanho L', '', ''),
  ('Jorge', 'Livros', '', '')
) as v(pessoa, presente, link, notas)
where not exists (select 1 from public.sugestoes);
