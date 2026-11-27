-- Prioridade de cada sugestão (1 = a que a pessoa mais quer), como as colunas
-- "Sugestão Presente 1, 2, 3…" do Excel.
-- Supabase › SQL Editor › New query › colar › Run (só é preciso uma vez).
alter table public.sugestoes add column if not exists prioridade integer not null default 0;

-- Ordem atual, igual ao separador 2026 do Excel.
update public.sugestoes set prioridade = v.p
from (values
  ('ff42f8c1-34e4-4060-9bf0-12199b30ecbd'::uuid, 1),  -- Margarida: Mala riscada (azul)
  ('35c12f69-86dd-42df-b322-35116b309eb8'::uuid, 2),  -- Margarida: Mala riscada (castanha)
  ('fafe8198-1454-4a89-96ec-26499c81fcfb'::uuid, 3),  -- Margarida: Mala de cabine EasyJet
  ('dcf3b09a-5ec9-478a-a1a7-3880c5a4f464'::uuid, 1),  -- Luan: Ténis Adidas Campus
  ('7d47e559-413b-4c82-9bf2-3a88f9176ed7'::uuid, 2),  -- Luan: Bilhete NOS Alive
  ('7b9bee11-10d0-4a41-9e82-1791506deca1'::uuid, 3),  -- Luan: Trolley de cabine
  ('b49be0c7-e5e9-4acc-9b0c-0a95b635608b'::uuid, 4),  -- Luan: Cartão Springfield
  ('b8d2c7e0-e7e2-44b8-af40-8d385e7f6ea1'::uuid, 5),  -- Luan: Livros de carros
  ('80f79ecc-ad82-4b24-9032-8e9a051ea211'::uuid, 1),  -- Flávia: Poder versus Força
  ('6f9f6d6a-07c0-4a85-8027-89c6671d3f47'::uuid, 2),  -- Flávia: Aquecedor
  ('51ac5a6f-f9a7-41b4-9b1d-58277ab5c870'::uuid, 3),  -- Flávia: Lancheira
  ('8cff15e0-a109-4d0c-ba82-d527df34768a'::uuid, 4),  -- Flávia: Jeans
  ('3ec2f95e-3881-49bd-9729-233d654c787f'::uuid, 5),  -- Flávia: Camisola gola alta
  ('88a8c20b-dddd-49ff-b8d0-199cbcb7f86a'::uuid, 6),  -- Flávia: Perfume
  ('10ffa347-8cbe-4408-9b4b-2d4bd0a97986'::uuid, 1),  -- Elsa: Mini forno
  ('b7914b9b-b609-40b0-b388-acef98ada23a'::uuid, 1),  -- Jorge: Fones Sony
  ('84d13220-7c51-4516-8eb5-69cd8426df6c'::uuid, 2),  -- Jorge: Slips
  ('22f74521-c16e-4f82-a25a-744a0d884f2e'::uuid, 3)   -- Jorge: Livros
) as v(id, p)
where public.sugestoes.id = v.id;
