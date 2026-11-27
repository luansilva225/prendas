(() => {
  const cfg = window.PRENDAS_CONFIG || {};
  const DEMO = !(cfg.SUPABASE_URL && cfg.SUPABASE_KEY);
  const LS_KEY = "prendas-demo-v2";
  const COLORS = ["#b3261e", "#1f5f45", "#c27c0e", "#3b5ba5", "#8e3b8f", "#0f7c80", "#a6492b", "#5a7d1a"];

  const $ = (s) => document.querySelector(s);
  const state = { items: [], filter: "", person: null, editingId: null };

  /* ---------------- Data layer (Supabase REST) ---------------- */
  const REST = (cfg.SUPABASE_URL || "").replace(/\/+$/, "") + "/rest/v1/sugestoes";
  async function rest(query = "", opts = {}) {
    const r = await fetch(REST + query, {
      ...opts,
      cache: "no-store",
      headers: { apikey: cfg.SUPABASE_KEY, "Content-Type": "application/json", ...(opts.headers || {}) },
    });
    if (!r.ok) {
      let msg = r.status + " " + r.statusText;
      try { const j = await r.json(); msg = j.message || j.error || msg; } catch {}
      throw new Error(msg);
    }
    const text = await r.text();
    return text ? JSON.parse(text) : null;
  }
  // A coluna "imagem" guarda o emoji escolhido à mão (vazia = automático).
  let hasEmojiCol = true;
  let hasPrioCol = true; // fica false enquanto supabase/004_prioridade.sql não tiver sido corrido
  const pick = (it) => {
    const o = {
      pessoa: it.pessoa || "", presente: it.presente || "", link: it.link || "",
      preco: it.preco || "", notas: it.notas || "",
    };
    if (hasEmojiCol) o.imagem = it.imagem || "";
    if (hasPrioCol && it.prioridade !== undefined) o.prioridade = Number(it.prioridade) || 0;
    return o;
  };
  async function write(query, method, item) {
    try {
      return await rest(query, { method, body: JSON.stringify(pick(item)) });
    } catch (err) {
      if (hasEmojiCol && /imagem/i.test(err.message)) { hasEmojiCol = false; return write(query, method, item); }
      if (hasPrioCol && /prioridade/i.test(err.message)) { hasPrioCol = false; return write(query, method, item); }
      throw err;
    }
  }

  const api = {
    async list() {
      if (DEMO) return demoLoad();
      return rest("?select=*&order=criado.asc");
    },
    async send({ action, id, item }) {
      if (DEMO) return demoSend({ action, id, item });
      const q = "?id=eq." + encodeURIComponent(id);
      if (action === "add") await write("", "POST", item);
      if (action === "update") await write(q, "PATCH", item);
      if (action === "delete") await rest(q, { method: "DELETE" });
      if (action === "reorder" && hasPrioCol) {
        for (const [gid, prioridade] of item) {
          await rest("?id=eq." + encodeURIComponent(gid), { method: "PATCH", body: JSON.stringify({ prioridade }) });
        }
      }
      return api.list();
    },
  };

  function demoLoad() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return (cfg.DEMO_ITEMS || [
      { pessoa: "Luan", presente: "Ténis Adidas Campus preto", preco: "100 €", link: "https://www.adidas.pt/sapatilhas-campus-00s/HQ8708.html", notas: "Tamanho 44" },
      { pessoa: "Jorge", presente: "Livros", preco: "", link: "", notas: "Podem ser em 2ª mão, mas em português" },
    ]).map((x, i) => ({ id: "d" + i, criado: "", preco: "", ...x }));
  }
  function demoSend({ action, id, item }) {
    let items = demoLoad();
    if (action === "add") items.push({ ...item, id: "d" + Date.now(), criado: new Date().toISOString() });
    if (action === "update") items = items.map((x) => (x.id === id ? { ...x, ...item } : x));
    if (action === "delete") items = items.filter((x) => x.id !== id);
    if (action === "reorder") { const m = new Map(item); items = items.map((x) => (m.has(x.id) ? { ...x, prioridade: m.get(x.id) } : x)); }
    demoSave(items);
    return items;
  }
  function demoSave(items) { try { localStorage.setItem(LS_KEY, JSON.stringify(items)); } catch {} }

  /* ---------------- Helpers ---------------- */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hash = (s) => [...norm(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const colorFor = (name) => COLORS[hash(name) % COLORS.length];
  const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const safeUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "link"; } };

  /* ---------------- Vários links por sugestão ---------------- */
  // Guardados no campo "link", um por linha: "texto opcional | https://…"
  const TRACKING = /^(utm_|gclid|gad_|gbraid|wbraid|fbclid|_gl$|srsltid|dib|dib_tag|crid|qid|sprefix|sr$|aref|sp_csd|th$|psc$|ref$|ref_$|pd_rd|pf_rd|content-id|omnsearchpos)/i;
  function cleanUrl(raw) {
    let u = String(raw || "").trim();
    if (/^www\./i.test(u)) u = "https://" + u;
    let x;
    try { x = new URL(u); } catch { return ""; }
    if (!/^https?:$/.test(x.protocol)) return "";
    const asin = x.hostname.includes("amazon.") && x.pathname.match(/\/dp\/([A-Z0-9]{10})/i);
    if (asin) return `https://${x.hostname}/dp/${asin[1].toUpperCase()}`;
    [...x.searchParams.keys()].forEach((k) => { if (TRACKING.test(k)) x.searchParams.delete(k); });
    if (/^#?utm_|^#?omnsearch/.test(x.hash.slice(1))) x.hash = "";
    return x.href;
  }
  function parseLinks(text) {
    return String(text || "").split(/\n+/).map((line) => {
      const m = line.match(/(https?:\/\/\S+|www\.\S+)/i);
      if (!m) return null;
      const url = cleanUrl(m[1]);
      if (!url) return null;
      const label = line.replace(m[1], " ").replace(/\s+/g, " ").replace(/^[\s|:\-–·]+|[\s|:\-–·]+$/g, "").trim();
      return { url, label };
    }).filter(Boolean);
  }
  const serializeLinks = (links) => links.map((l) => (l.label ? l.label + " | " + l.url : l.url)).join("\n");

  const AVATARS = cfg.AVATARS || {};
  const avatarFor = (name) => AVATARS[name] || Object.entries(AVATARS).find(([k]) => norm(k) === norm(name))?.[1] || "";
  function avatarHtml(name, extraStyle = "") {
    const src = avatarFor(name);
    return src
      ? `<span class="avatar has-img" style="${extraStyle}"><img src="${esc(src)}" alt="" loading="lazy"></span>`
      : `<span class="avatar" style="${extraStyle}">${esc(initials(name))}</span>`;
  }

  /* ---------------- Emoji de cada prenda ---------------- */
  // A ordem conta: regras mais específicas primeiro (ex.: "livros de carros" é 📚, não 🚗).
  const EMOJI_RULES = [
    [/\b(livros?|romance|banda desenhada|bd|manga|ebook|kindle)\b/, "📚"],
    [/\b(gta|jogos?|videojogo|playstation|ps[45]|xbox|nintendo|switch|comando)\b/, "🎮"],
    [/\b(bilhetes?|concertos?|festival|alive|teatro|espetaculo|ingresso)\b/, "🎟️"],
    [/\b(cartao|cartoes|vale|gift ?card|voucher)\b/, "💳"],
    [/\b(trolley|mala de (viagem|cabine)|malas de (viagem|cabine)|bagagem)\b/, "🧳"],
    [/\b(tenis|sapatilhas?|sneakers?)\b/, "👟"],
    [/\b(botas?|botins?)\b/, "👢"],
    [/\b(sapatos?|calcado|mocassins?)\b/, "👞"],
    [/\b(sandalias?|chinelos?)\b/, "🩴"],
    [/\b(fones|auscultadores|auriculares|headphones|earbuds|airpods)\b/, "🎧"],
    [/\b(slips?|cuecas|boxers?)\b/, "🩲"],
    [/\b(meias|peugas)\b/, "🧦"],
    [/\b(jeans|calcas|calcoes|leggings)\b/, "👖"],
    [/\b(vestidos?|saias?)\b/, "👗"],
    [/\b(casacos?|blusao|sobretudo|parka|kispo|sobrecamisa|blazer)\b/, "🧥"],
    [/\b(camisolas?|sweat|sweatshirt|hoodie|camisas?|polos?|t-?shirts?|blusas?|top)\b/, "👕"],
    [/\b(pijamas?|roupao)\b/, "🛌"],
    [/\b(cachecol|lenco|echarpe)\b/, "🧣"],
    [/\b(luvas)\b/, "🧤"],
    [/\b(gorro|chapeu|bone)\b/, "🧢"],
    [/\b(oculos)\b/, "🕶️"],
    [/\b(relogios?|smartwatch)\b/, "⌚"],
    [/\b(brincos|colar|bijuteria|joias?|pulseira|anel|aneis)\b/, "💍"],
    [/\b(mochila)\b/, "🎒"],
    [/\b(carteira|porta-?moedas)\b/, "👛"],
    [/\b(mala|malas|bolsa|tote)\b/, "👜"],
    [/\b(perfume|eau de|edp|edt|fragrancia|colonia)\b/, "🌸"],
    [/\b(maquilhagem|batom|rimel|base|paleta)\b/, "💄"],
    [/\b(creme|cremes|skincare|serum|gel de banho|champo)\b/, "🧴"],
    [/\b(lancheira|marmita|tupperware)\b/, "🍱"],
    [/\b(fornos?|mini ?forno)\b/, "🍕"],
    [/\b(air ?fryer|fritadeira)\b/, "🍟"],
    [/\b(micro-?ondas)\b/, "🍿"],
    [/\b(panelas?|tachos?|frigideiras?|robot de cozinha|bimby|torradeira)\b/, "🍳"],
    [/\b(cafe|cafeteira|nespresso|dolce gusto|chavena|caneca)\b/, "☕"],
    [/\b(aquecedor|termoventilador|radiador|lareira)\b/, "🔥"],
    [/\b(ventoinha|ar condicionado)\b/, "🌬️"],
    [/\b(aspirador|limpeza)\b/, "🧹"],
    [/\b(manta|cobertor|edredao|almofada|lencois)\b/, "🛋️"],
    [/\b(velas?|aromatizador)\b/, "🕯️"],
    [/\b(plantas?|vaso|flores)\b/, "🪴"],
    [/\b(telemovel|iphone|smartphone|telefone|capa de telemovel)\b/, "📱"],
    [/\b(portatil|computador|pc|tablet|ipad)\b/, "💻"],
    [/\b(rato|teclado)\b/, "🖱️"],
    [/\b(camara|camera|maquina fotografica)\b/, "📷"],
    [/\b(colunas?|coluna bluetooth|altifalante|vinil|discos?|musica|guitarra)\b/, "🎵"],
    [/\b(bicicleta|trotinete)\b/, "🚲"],
    [/\b(bola|futebol|camisola do|ginasio|halteres|yoga|desporto|corrida)\b/, "⚽"],
    [/\b(lego|brinquedos?|bonecas?|peluche|carrinhos?)\b/, "🧸"],
    [/\b(puzzle|jogo de tabuleiro)\b/, "🧩"],
    [/\b(chocolates?|bombons?|doces)\b/, "🍫"],
    [/\b(vinho|champanhe|espumante|whisky|gin)\b/, "🍷"],
    [/\b(viagem|hotel|spa|massagem|experiencia|jantar)\b/, "✈️"],
    [/\b(carros?|automovel)\b/, "🚗"],
    [/\b(casa|apartamento|imovel)\b/, "🏠"],
  ];
  const HOST_EMOJI = [[/wook\.|bertrand\.|almedina/, "📚"], [/worten\./, "🔌"]];
  const isEmoji = (s) => !!s && s.length <= 8 && /\p{Extended_Pictographic}/u.test(s) && !/[\/.]/.test(s);
  function autoEmoji(g) {
    for (const text of [g.presente, g.notas]) {
      const t = norm(text);
      for (const [re, e] of EMOJI_RULES) if (re.test(t)) return e;
    }
    for (const { url } of parseLinks(g.link)) for (const [re, e] of HOST_EMOJI) if (re.test(url)) return e;
    return "🎁";
  }
  const emojiFor = (g) => (isEmoji(g.imagem) ? g.imagem : autoEmoji(g));

  // prioridade 1 primeiro; sem prioridade (0) vai para o fim, por ordem de criação
  const prio = (g) => (Number(g.prioridade) > 0 ? Number(g.prioridade) : 1e6);
  const byPriority = (a, b) => prio(a) - prio(b) || String(a.criado || "").localeCompare(String(b.criado || ""));

  function groupByPerson(items) {
    const map = new Map();
    for (const name of cfg.PARTICIPANTS || []) map.set(norm(name), { name, gifts: [] });
    for (const it of items) {
      const key = norm(it.pessoa);
      if (!key) continue;
      if (!map.has(key)) map.set(key, { name: it.pessoa.trim(), gifts: [] });
      map.get(key).gifts.push(it);
    }
    for (const p of map.values()) p.gifts.sort(byPriority);
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "pt"));
  }

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => (t.hidden = true), 2600);
  }

  /* ---------------- Render ---------------- */
  function render() {
    const people = groupByPerson(state.items);
    $("#people").innerHTML = people.map((p) => `<option value="${esc(p.name)}">`).join("");

    $("#chips").innerHTML =
      `<button class="chip all" aria-pressed="${!state.person}" data-person="">Todos</button>` +
      people.map((p) => `
        <button class="chip" aria-pressed="${state.person === norm(p.name)}" data-person="${esc(norm(p.name))}">
          ${avatarHtml(p.name, "background:" + colorFor(p.name))}${esc(p.name)}
        </button>`).join("");

    const q = norm(state.filter);
    const visible = people
      .filter((p) => !state.person || norm(p.name) === state.person)
      .map((p) => {
        if (!q || norm(p.name).includes(q)) return p;
        const gifts = p.gifts.filter((g) => norm(g.presente + " " + g.notas).includes(q));
        return gifts.length ? { ...p, gifts } : null;
      })
      .filter(Boolean);

    const grid = $("#grid");
    if (!visible.length) {
      grid.innerHTML = `<div class="empty"><div class="big">🎄</div>
        <p>${people.length ? "Nada encontrado para esta pesquisa." : "Ainda não há sugestões. Sê o primeiro!"}</p></div>`;
      return;
    }

    grid.innerHTML = visible.map((p, i) => {
      const c = colorFor(p.name);
      return `
      <article class="card" style="--accent:${c};animation-delay:${Math.min(i, 8) * 40}ms">
        <div class="card-head">
          ${avatarHtml(p.name)}
          <div>
            <h3>${esc(p.name)}</h3>
            <small>${p.gifts.length ? p.gifts.length + " " + (p.gifts.length === 1 ? "sugestão" : "sugestões") : "sem sugestões"}</small>
          </div>
          <button class="add-mini" title="Adicionar sugestão para ${esc(p.name)}" data-add="${esc(p.name)}">＋</button>
        </div>
        <ul class="gifts" data-person="${esc(p.name)}">
          ${p.gifts.length ? "" : `<li class="gift gift-empty">Ainda sem sugestões. <button class="link-btn" data-add="${esc(p.name)}">Adicionar a primeira</button></li>`}
          ${p.gifts.map((g, gi) => {
            const n = parseLinks(g.link).length;
            return `
            <li class="gift" role="button" tabindex="0" data-view="${esc(g.id)}" title="Ver detalhes">
              <span class="gift-thumb is-icon" aria-hidden="true">${emojiFor(g)}<b class="prio" title="Prioridade ${gi + 1}">${gi + 1}</b></span>
              <div class="gift-body">
                <div class="gift-name">${esc(g.presente)}</div>
                ${(g.preco || n) ? `<div class="gift-meta">
                  ${g.preco ? `<span class="price">${esc(g.preco)}</span>` : ""}
                  ${n ? `<span class="link-count">🔗 ${n === 1 ? "1 link" : n + " opções"}</span>` : ""}
                </div>` : ""}
                ${g.notas ? `<div class="notes clamp">${esc(g.notas)}</div>` : ""}
              </div>
              <div class="gift-actions">
                ${hasPrioCol && p.gifts.length > 1 ? `<span class="drag-handle" title="Arrastar para mudar a ordem" aria-label="Arrastar para mudar a ordem">⠿</span>` : ""}
                <button class="icon-btn" title="Editar" data-edit="${esc(g.id)}">✏️</button>
                <button class="icon-btn" title="Apagar" data-del="${esc(g.id)}">🗑️</button>
              </div>
            </li>`;
          }).join("")}
        </ul>
      </article>`;
    }).join("");
    enableDrag();
  }

  /* ---------------- Arrastar para reordenar ---------------- */
  const sortables = [];
  function enableDrag() {
    sortables.splice(0).forEach((x) => x.destroy());
    if (!hasPrioCol || !window.Sortable) return;
    document.querySelectorAll("#grid .gifts").forEach((ul) => {
      sortables.push(Sortable.create(ul, {
        handle: ".drag-handle",
        draggable: ".gift[data-view]",
        animation: 160,
        ghostClass: "drag-ghost",
        chosenClass: "drag-chosen",
        onStart: () => { state.dragging = true; },
        onEnd: async (ev) => {
          state.dragging = false;
          if (ev.oldIndex === ev.newIndex) return;
          const ids = [...ul.querySelectorAll(".gift[data-view]")].map((li) => li.dataset.view);
          const changes = ids.map((gid, i) => [gid, i + 1])
            .filter(([gid, p]) => Number(state.items.find((y) => String(y.id) === gid)?.prioridade) !== p);
          // atualiza já no ecrã e depois guarda
          changes.forEach(([gid, p]) => { const g = state.items.find((y) => String(y.id) === gid); if (g) g.prioridade = p; });
          render();
          try {
            state.items = await api.send({ action: "reorder", item: changes });
            render();
            toast("Ordem guardada ✨");
          } catch (err) {
            toast("Não foi possível guardar a ordem: " + err.message);
            load();
          }
        },
      }));
    });
  }

  const giftsOf = (name, exceptId) => state.items.filter((x) => norm(x.pessoa) === norm(name) && String(x.id) !== String(exceptId)).sort(byPriority);
  const positionOf = (g) => giftsOf(g.pessoa).findIndex((x) => String(x.id) === String(g.id)) + 1;

  /* ---------------- Ver detalhes ---------------- */
  const view = $("#view");
  function openView(g) {
    if (!g) return;
    state.viewingId = g.id;
    const links = parseLinks(g.link);
    $("#viewBody").innerHTML = `
      <div class="view-head">
        <span class="view-emoji" aria-hidden="true">${emojiFor(g)}</span>
        <div>
          <p class="view-person">${avatarHtml(g.pessoa, "background:" + colorFor(g.pessoa))} Para ${esc(g.pessoa)}</p>
          <h2>${esc(g.presente)}</h2>
          <div class="gift-meta">
            <span class="prio-pill">Prioridade ${positionOf(g)}</span>
            ${g.preco ? `<span class="price">${esc(g.preco)}</span>` : ""}
          </div>
        </div>
      </div>
      ${g.notas ? `<div class="view-section"><h3>Notas</h3><p class="view-notes">${esc(g.notas)}</p></div>` : ""}
      <div class="view-section">
        <h3>${links.length > 1 ? links.length + " opções" : "Onde comprar"}</h3>
        ${links.length ? `<ol class="view-links">${links.map((l, i) => `
          <li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
            <b>${i + 1}</b>
            <span><strong>${esc(l.label || hostOf(l.url))}</strong><small>${esc(hostOf(l.url))}</small></span>
            <em>Abrir ↗</em>
          </a></li>`).join("")}</ol>`
        : `<p class="view-empty">Sem links. Qualquer loja serve!</p>`}
      </div>`;
    view.showModal();
  }
  $("#viewClose").addEventListener("click", () => view.close());
  $("#viewEdit").addEventListener("click", () => {
    const g = state.items.find((x) => String(x.id) === String(state.viewingId));
    view.close();
    openForm(g);
  });
  view.addEventListener("click", (e) => { if (e.target === view) view.close(); });

  /* ---------------- Form ---------------- */
  const dialog = $("#dialog");
  const form = $("#form");
  const linksList = $("#linksList");

  function addLinkRow(l = {}) {
    const row = document.createElement("div");
    row.className = "link-row";
    row.innerHTML = `
      <input class="link-label" maxlength="60" placeholder="Nome (opcional)" aria-label="Nome do link">
      <input class="link-url" type="url" inputmode="url" maxlength="1000" placeholder="https://…" aria-label="Endereço do link">
      <button type="button" class="icon-btn link-remove" title="Remover link" aria-label="Remover link">✕</button>`;
    row.querySelector(".link-label").value = l.label || "";
    row.querySelector(".link-url").value = l.url || "";
    linksList.appendChild(row);
    return row;
  }
  $("#addLinkBtn").addEventListener("click", () => addLinkRow().querySelector(".link-url").focus());
  linksList.addEventListener("click", (e) => {
    const rm = e.target.closest(".link-remove");
    if (!rm) return;
    rm.closest(".link-row").remove();
    if (!linksList.children.length) addLinkRow();
  });
  function readLinks() {
    const out = [], bad = [];
    for (const row of linksList.querySelectorAll(".link-row")) {
      const raw = row.querySelector(".link-url").value.trim();
      if (!raw) continue;
      const url = cleanUrl(raw);
      if (!url) { bad.push(raw); continue; }
      out.push({ url, label: row.querySelector(".link-label").value.replace(/[|\n]/g, " ").trim() });
    }
    return { links: out, bad };
  }

  // escolha do emoji
  const PICKER = ["🎁", "📚", "🎮", "🎧", "👟", "👢", "👕", "👖", "👗", "🧥", "🧣", "🧦", "🩲", "👜", "🎒", "🧳", "💍", "⌚", "🕶️", "🌸", "💄", "🧴", "🍕", "🍳", "🍟", "☕", "🍱", "🔥", "🛋️", "🕯️", "🪴", "📱", "💻", "🎵", "⚽", "🚲", "🧸", "🧩", "🍫", "🍷", "🎟️", "💳", "✈️", "🚗"];
  const picker = $("#emojiPicker");
  function renderPicker() {
    const chosen = form.elements.imagem.value;
    const auto = autoEmoji({ presente: form.elements.presente.value, notas: form.elements.notas.value, link: serializeLinks(readLinks().links) });
    picker.innerHTML = `<button type="button" class="emoji-opt auto" data-emoji="" aria-pressed="${!chosen}" title="Escolher automaticamente pelo nome">${auto}<small>Auto</small></button>` +
      PICKER.map((e) => `<button type="button" class="emoji-opt" data-emoji="${e}" aria-pressed="${chosen === e}">${e}</button>`).join("");
  }
  picker.addEventListener("click", (e) => {
    const b = e.target.closest("[data-emoji]");
    if (!b) return;
    form.elements.imagem.value = b.dataset.emoji;
    renderPicker();
  });
  form.elements.presente.addEventListener("input", () => { if (!form.elements.imagem.value) renderPicker(); });

  function openForm(item = {}, presetName = "") {
    state.editingId = item.id || null;
    form.reset();
    $("#formTitle").textContent = item.id ? "Editar sugestão" : "Nova sugestão";
    $("#formError").hidden = true;
    for (const k of ["pessoa", "presente", "preco", "notas"]) form.elements[k].value = item[k] || "";
    form.elements.imagem.value = isEmoji(item.imagem) ? item.imagem : "";
    linksList.innerHTML = "";
    const links = parseLinks(item.link);
    (links.length ? links : [{}]).forEach(addLinkRow);
    if (presetName) form.elements.pessoa.value = presetName;
    renderPicker();
    dialog.showModal();
    (form.elements.pessoa.value ? form.elements.presente : form.elements.pessoa).focus();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {};
    for (const k of ["pessoa", "presente", "preco", "notas", "imagem"]) data[k] = String(form.elements[k].value || "").trim();
    if (!data.pessoa || !data.presente) return;
    const { links, bad } = readLinks();
    if (bad.length) {
      $("#formError").textContent = "Este link não é válido: " + bad[0] + ". Confirma que começa por https://";
      $("#formError").hidden = false;
      return;
    }
    data.link = serializeLinks(links);
    // reutiliza a grafia de um nome já existente (ex.: "ines" → "Inês")
    const existing = groupByPerson(state.items).find((p) => norm(p.name) === norm(data.pessoa));
    if (existing) data.pessoa = existing.name;
    // nova sugestão entra no fim da lista da pessoa
    if (!state.editingId) data.prioridade = giftsOf(data.pessoa).reduce((m, x) => Math.max(m, Number(x.prioridade) || 0), 0) + 1;

    const btn = $("#saveBtn");
    btn.disabled = true;
    btn.textContent = "A guardar…";
    try {
      state.items = await api.send(state.editingId
        ? { action: "update", id: state.editingId, item: data }
        : { action: "add", item: data });
      dialog.close();
      render();
      toast(state.editingId ? "Sugestão atualizada ✨" : "Sugestão adicionada 🎁");
    } catch (err) {
      $("#formError").textContent = "Não foi possível guardar: " + err.message;
      $("#formError").hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = "Guardar";
    }
  });

  $("#cancelBtn").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  $("#addBtn").addEventListener("click", () => openForm({}, state.person ? groupByPerson(state.items).find((p) => norm(p.name) === state.person)?.name : ""));

  /* ---------------- Events ---------------- */
  $("#search").addEventListener("input", (e) => { state.filter = e.target.value; render(); });

  $("#chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-person]");
    if (!b) return;
    state.person = b.dataset.person || null;
    render();
  });

  $("#grid").addEventListener("click", async (e) => {
    const add = e.target.closest("[data-add]");
    const edit = e.target.closest("[data-edit]");
    const del = e.target.closest("[data-del]");
    if (add) return openForm({}, add.dataset.add);
    if (edit) return openForm(state.items.find((x) => String(x.id) === edit.dataset.edit));
    if (del) {
      // confirmação dentro da própria página (sem janelas do browser)
      const box = del.closest(".gift-actions");
      box.dataset.prev = box.innerHTML;
      box.classList.add("confirming");
      box.innerHTML = `<span>Apagar?</span>
        <button class="icon-btn yes" data-yes="${esc(del.dataset.del)}">Sim</button>
        <button class="icon-btn" data-no>Não</button>`;
      return;
    }
    const no = e.target.closest("[data-no]");
    if (no) {
      const box = no.closest(".gift-actions");
      box.classList.remove("confirming");
      box.innerHTML = box.dataset.prev;
      return;
    }
    const yes = e.target.closest("[data-yes]");
    if (!yes) {
      // clique no resto da prenda: ver detalhes
      const li = e.target.closest("[data-view]");
      if (li && !e.target.closest(".gift-actions, a")) openView(state.items.find((x) => String(x.id) === li.dataset.view));
      return;
    }
    {
      yes.disabled = true;
      yes.textContent = "…";
      try {
        const gone = state.items.find((x) => String(x.id) === yes.dataset.yes);
        state.items = await api.send({ action: "delete", id: yes.dataset.yes });
        if (hasPrioCol && gone) {
          const changes = giftsOf(gone.pessoa).map((x, i) => [x.id, i + 1]).filter(([gid, p], i) => Number(giftsOf(gone.pessoa)[i].prioridade) !== p);
          if (changes.length) state.items = await api.send({ action: "reorder", item: changes });
        }
        render();
        toast("Sugestão apagada");
      } catch (err) {
        render();
        toast("Erro: " + err.message);
      }
    }
  });

  $("#grid").addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-view]")) {
      e.preventDefault();
      openView(state.items.find((x) => String(x.id) === e.target.dataset.view));
    }
  });

  /* ---------------- Extras ---------------- */
  function countdown() {
    if (!cfg.EVENT_DATE) return;
    const target = new Date(cfg.EVENT_DATE + "T00:00:00");
    const days = Math.ceil((target - new Date()) / 86400000);
    const el = $("#countdown");
    if (isNaN(days) || days < 0) return;
    el.textContent = days === 0 ? "🎉 É hoje a troca de prendas!" : `⏳ Faltam ${days} ${days === 1 ? "dia" : "dias"} para a troca de prendas`;
    el.hidden = false;
  }

  function snow() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = document.querySelector(".snow");
    const n = innerWidth < 600 ? 18 : 34;
    for (let i = 0; i < n; i++) {
      const f = document.createElement("span");
      f.className = "flake";
      f.textContent = Math.random() > 0.5 ? "❄" : "•";
      f.style.left = Math.random() * 100 + "%";
      f.style.fontSize = 6 + Math.random() * 12 + "px";
      f.style.animationDuration = 7 + Math.random() * 10 + "s";
      f.style.animationDelay = -Math.random() * 15 + "s";
      box.appendChild(f);
    }
  }

  async function load() {
    try {
      state.items = await api.list();
      if (!DEMO && state.items.length && !("imagem" in state.items[0])) hasEmojiCol = false;
      if (!DEMO && state.items.length && !("prioridade" in state.items[0])) hasPrioCol = false;
      $("#status").textContent = "";
      render();
    } catch (err) {
      $("#status").textContent = "Não foi possível carregar as sugestões. Tenta recarregar a página.";
      console.error(err);
    }
  }

  if (cfg.TITLE) $("#title").textContent = cfg.TITLE;
  if (cfg.COVER_IMAGE) {
    const fig = document.createElement("figure");
    fig.className = "cover";
    const img = document.createElement("img");
    img.src = cfg.COVER_IMAGE;
    img.alt = "Ilustração da família " + (cfg.TITLE || "") + " à mesa de Natal";
    img.addEventListener("error", () => fig.remove());
    fig.appendChild(img);
    $("#addBtn").before(fig);
  }
  // fotos de perfil que não carregam: volta às iniciais
  document.addEventListener("error", (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const av = img.closest(".avatar");
    if (av) { av.classList.remove("has-img"); img.remove(); }
  }, true);
  $("#demoBanner").hidden = !DEMO;
  countdown();
  snow();
  load();
  // mantém a lista atualizada se alguém adicionar algo enquanto a página está aberta
  if (!DEMO) setInterval(() => { if (!dialog.open && !view.open && !state.dragging && document.visibilityState === "visible") api.list().then((i) => { state.items = i; render(); }).catch(() => {}); }, 30000);
})();
