// ⚙️ Configuração da página
window.PRENDAS_CONFIG = {
  // Supabase › Project Settings › API (ver README.md).
  // Enquanto estiverem vazios, a página funciona em "modo demonstração"
  // e as sugestões ficam guardadas só neste browser.
  SUPABASE_URL: "https://kcpnsinbfpkfsqyqbrec.supabase.co",
  SUPABASE_KEY: "sb_publishable_GQr3MjNU6b40pCZHEuchSA_qCQfOxvj", // chave "anon" / "publishable" (é pública, pode ficar aqui)

  // Participantes — aparecem sempre, mesmo sem sugestões.
  PARTICIPANTS: ["Pedro", "Joana", "Sandro", "Catarina", "André", "Margarida", "Luan", "Flávia", "Elsa", "Jorge"],

  // Fotos de perfil (caricaturas) — ficheiros na pasta img/avatars/. Quem não tiver, mostra as iniciais.
  AVATARS: {
    "André": "img/avatars/andre.webp",
    "Catarina": "img/avatars/catarina.webp",
    "Flávia": "img/avatars/flavia.webp",
    "Joana": "img/avatars/joana.webp",
    "Jorge": "img/avatars/jorge.webp",
    "Luan": "img/avatars/luan.webp",
    "Margarida": "img/avatars/margarida.webp",
    "Pedro": "img/avatars/pedro.webp",
    "Sandro": "img/avatars/sandro.webp",
    // "Elsa": "img/avatars/elsa.webp",
  },

  // Ilustração de capa da família (aparece por baixo do título). Deixa "" para esconder.
  COVER_IMAGE: "img/capa.webp",

  // Data da troca de prendas (AAAA-MM-DD) para a contagem decrescente. Deixa "" para esconder.
  EVENT_DATE: "2026-12-24",

  TITLE: "Família Castanheira",
};
