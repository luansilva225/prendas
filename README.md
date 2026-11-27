# 🎁 Amigo Secreto · Família Castanheira

Página simples onde toda a família deixa sugestões de prendas.

- **Página**: ficheiros estáticos (`index.html`, `style.css`, `app.js`, `config.js`) alojados no **GitHub Pages**.
- **Base de dados**: uma **folha de cálculo Google** (a vossa), através de um pequeno **Google Apps Script** (`apps-script/Code.gs`). Ninguém precisa de conta no GitHub para adicionar sugestões, e continuam a poder ver/editar tudo na folha.

Sem `SCRIPT_URL` configurado, a página funciona em **modo demonstração** (guarda só no browser).

## Configuração (≈10 minutos, uma vez)

### 1. Ligar a folha de cálculo
1. Abrir a folha de cálculo Google → **Extensões › Apps Script**.
2. Apagar o conteúdo e colar o código de [`apps-script/Code.gs`](apps-script/Code.gs). Guardar.
3. **Implementar › Nova implementação** → tipo **Aplicação Web**:
   - *Executar como*: **Eu**
   - *Quem tem acesso*: **Qualquer pessoa**
4. Autorizar e copiar o **URL da aplicação Web** (termina em `/exec`).

O script cria automaticamente um separador **`Sugestoes`** com as colunas
`id | pessoa | presente | link | preco | notas | criado`.
Para importar as sugestões que já têm, copiem-nas para esse separador (deixem `id` com qualquer valor único, ex.: 1, 2, 3…).

### 2. Configurar a página
Editar `config.js` e colar o URL em `SCRIPT_URL`. Ajustar `EVENT_DATE` (data da troca) se necessário.

### 3. Publicar no GitHub Pages
No repositório: **Settings › Pages** → *Source*: **Deploy from a branch** → escolher o branch e a pasta `/ (root)`.
O site fica em `https://<utilizador>.github.io/prendas/`.

> ⚠️ Se mudarem o código do Apps Script, é preciso fazer **Implementar › Gerir implementações › Editar › Nova versão** para as alterações entrarem em vigor.

## Notas
- Qualquer pessoa com o link pode adicionar, editar ou apagar sugestões (é uma página de família, sem login). O histórico fica sempre na folha (Ficheiro › Histórico de versões).
- Testar localmente: abrir `index.html` no browser.
