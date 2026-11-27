-- Permite guardar várias opções de link por sugestão (uma por linha).
-- Supabase › SQL Editor › New query › colar › Run (só é preciso uma vez).
alter table public.sugestoes drop constraint if exists sugestoes_link_check;
alter table public.sugestoes add constraint sugestoes_link_check check (char_length(link) <= 3000);
