-- Adiciona a coluna para a imagem de cada prenda.
-- Supabase › SQL Editor › New query › colar › Run (só é preciso uma vez).
alter table public.sugestoes
  add column if not exists imagem text not null default ''
  check (char_length(imagem) <= 1000);
