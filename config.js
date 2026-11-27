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
    // "Luan": "img/avatars/luan.webp",
  },

  // Imagem de capa da família (fica por trás do título). Deixa "" para usar só o fundo verde.
  COVER_IMAGE: "",

  // Data da troca de prendas (AAAA-MM-DD) para a contagem decrescente. Deixa "" para esconder.
  EVENT_DATE: "2026-12-24",

  TITLE: "Família Castanheira",
};
