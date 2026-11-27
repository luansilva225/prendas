(() => {
  const cfg = window.PRENDAS_CONFIG || {};
  const DEMO = !(cfg.SUPABASE_URL && cfg.SUPABASE_KEY);
  const LS_KEY = "prendas-demo-v2";
  const COLORS = ["#b3261e", "#1f5f45", "#c27c0e", "#3b5ba5", "#8e3b8f", "#0f7c80", "#a6492b", "#5a7d1a"];
  const ICONS = ["🎁", "🎀", "🧸", "📚", "🧣", "🎧", "🍫", "🕯️", "☕", "🧩"];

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
  const pick = (it) => ({
    pessoa: it.pessoa || "", presente: it.presente || "", link: it.link || "",
    preco: it.preco || "", notas: it.notas || "",
  });

  const api = {
    async list() {
      if (DEMO) return demoLoad();
      return rest("?select=*&order=criado.asc");
    },
    async send({ action, id, item }) {
      if (DEMO) return demoSend({ action, id, item });
      const q = "?id=eq." + encodeURIComponent(id);
      if (action === "add") await rest("", { method: "POST", body: JSON.stringify(pick(item)) });
      if (action === "update") await rest(q, { method: "PATCH", body: JSON.stringify(pick(item)) });
      if (action === "delete") await rest(q, { method: "DELETE" });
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
    try { localStorage.setItem(LS_KEY, JSON.stringify(items)); } catch {}
    return items;
  }

  /* ---------------- Helpers ---------------- */
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hash = (s) => [...norm(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const colorFor = (name) => COLORS[hash(name) % COLORS.length];
  const iconFor = (s) => ICONS[hash(s) % ICONS.length];
  const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const safeUrl = (u) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch { return ""; } };
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return "link"; } };

  function groupByPerson(items) {
    const map = new Map();
    for (const name of cfg.PARTICIPANTS || []) map.set(norm(name), { name, gifts: [] });
    for (const it of items) {
      const key = norm(it.pessoa);
      if (!key) continue;
      if (!map.has(key)) map.set(key, { name: it.pessoa.trim(), gifts: [] });
      map.get(key).gifts.push(it);
    }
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
          <span class="avatar" style="background:${colorFor(p.name)}">${esc(initials(p.name))}</span>${esc(p.name)}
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
          <span class="avatar">${esc(initials(p.name))}</span>
          <div>
            <h3>${esc(p.name)}</h3>
            <small>${p.gifts.length ? p.gifts.length + " " + (p.gifts.length === 1 ? "sugestão" : "sugestões") : "sem sugestões"}</small>
          </div>
          <button class="add-mini" title="Adicionar sugestão para ${esc(p.name)}" data-add="${esc(p.name)}">＋</button>
        </div>
        <ul class="gifts">
          ${p.gifts.length ? "" : `<li class="gift gift-empty">Ainda sem sugestões. <button class="link-btn" data-add="${esc(p.name)}">Adicionar a primeira</button></li>`}
          ${p.gifts.map((g) => {
            const url = safeUrl(g.link);
            return `
            <li class="gift">
              <span class="gift-icon" aria-hidden="true">${iconFor(g.presente)}</span>
              <div class="gift-body">
                <div class="gift-name">${esc(g.presente)}</div>
                ${(g.preco || url) ? `<div class="gift-meta">
                  ${g.preco ? `<span class="price">${esc(g.preco)}</span>` : ""}
                  ${url ? `<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">🔗 ${esc(hostOf(url))}</a>` : ""}
                </div>` : ""}
                ${g.notas ? `<div class="notes">${esc(g.notas)}</div>` : ""}
              </div>
              <div class="gift-actions">
                <button class="icon-btn" title="Editar" data-edit="${esc(g.id)}">✏️</button>
                <button class="icon-btn" title="Apagar" data-del="${esc(g.id)}">🗑️</button>
              </div>
            </li>`;
          }).join("")}
        </ul>
      </article>`;
    }).join("");
  }

  /* ---------------- Form ---------------- */
  const dialog = $("#dialog");
  const form = $("#form");

  function openForm(item = {}, presetName = "") {
    state.editingId = item.id || null;
    form.reset();
    $("#formTitle").textContent = item.id ? "Editar sugestão" : "Nova sugestão";
    $("#formError").hidden = true;
    for (const k of ["pessoa", "presente", "preco", "link", "notas"]) form.elements[k].value = item[k] || "";
    if (presetName) form.elements.pessoa.value = presetName;
    dialog.showModal();
    (form.elements.pessoa.value ? form.elements.presente : form.elements.pessoa).focus();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    for (const k in data) data[k] = data[k].trim();
    if (!data.pessoa || !data.presente) return;
    // reutiliza a grafia de um nome já existente (ex.: "ines" → "Inês")
    const existing = groupByPerson(state.items).find((p) => norm(p.name) === norm(data.pessoa));
    if (existing) data.pessoa = existing.name;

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
    if (add) openForm({}, add.dataset.add);
    if (edit) openForm(state.items.find((x) => String(x.id) === edit.dataset.edit));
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
    if (yes) {
      yes.disabled = true;
      yes.textContent = "…";
      try {
        state.items = await api.send({ action: "delete", id: yes.dataset.yes });
        render();
        toast("Sugestão apagada");
      } catch (err) {
        render();
        toast("Erro: " + err.message);
      }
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
      $("#status").textContent = "";
      render();
    } catch (err) {
      $("#status").textContent = "Não foi possível carregar as sugestões. Tenta recarregar a página.";
      console.error(err);
    }
  }

  if (cfg.TITLE) $("#title").textContent = cfg.TITLE;
  $("#demoBanner").hidden = !DEMO;
  countdown();
  snow();
  load();
  // mantém a lista atualizada se alguém adicionar algo enquanto a página está aberta
  if (!DEMO) setInterval(() => { if (!dialog.open && document.visibilityState === "visible") api.list().then((i) => { state.items = i; render(); }).catch(() => {}); }, 30000);
})();
