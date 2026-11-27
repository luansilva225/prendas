# 🎁 Amigo Secreto · Família Castanheira

Página onde toda a família deixa sugestões de prendas: adicionar, editar e apagar diretamente na página.

- **Página**: ficheiros estáticos (`index.html`, `style.css`, `app.js`, `config.js`) no **GitHub Pages**.
- **Base de dados**: **Supabase** (gratuito). A tabela `sugestoes` é criada por `supabase/setup.sql`, que também importa as sugestões de 2026 do Excel.

Sem Supabase configurado, a página funciona em **modo demonstração** (guarda só no browser).

## Configuração (uma vez)

### 1. Criar a base de dados
1. Criar conta em <https://supabase.com> → **New project** (qualquer nome, ex. `prendas`; região Europa).
2. No projeto: **SQL Editor › New query** → colar todo o conteúdo de [`supabase/setup.sql`](supabase/setup.sql) → **Run**.
   Deve aparecer *Success*. Em **Table Editor › sugestoes** já se veem as sugestões importadas.
3. **Project Settings › API** (ou **API Keys**) → copiar:
   - **Project URL** (ex.: `https://abcdefgh.supabase.co`)
   - a chave **anon** / **publishable** (⚠️ *não* a `service_role` / `secret`)

### 2. Ligar a página
Em `config.js`, preencher `SUPABASE_URL` e `SUPABASE_KEY`. A chave anon é pública por natureza: pode estar no código.
A lista `PARTICIPANTS` define quem aparece sempre na página, mesmo sem sugestões.

### 3. Publicar no GitHub Pages
**Settings › Pages** → *Source*: **Deploy from a branch** → branch e pasta `/ (root)` → **Save**.
O site fica em `https://luansilva225.github.io/prendas/`.

## Notas
- Qualquer pessoa com o link pode adicionar, editar ou apagar (página de família, sem login).
- Migrações a correr uma vez no SQL Editor (se o projeto já existia): `supabase/002_imagens.sql`, `supabase/003_varios_links.sql`, `supabase/004_prioridade.sql`.
- Para ver/exportar os dados: Supabase › **Table Editor** (permite exportar CSV).
- Projetos gratuitos do Supabase pausam após ~1 semana sem uso; basta entrar no painel e carregar em *Restore*. Com a família a usar a página, não acontece.
