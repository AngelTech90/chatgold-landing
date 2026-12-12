// The landing never talks to the CRM's API; its buttons only link to the CRM's pages on its hostname (landing-chatgoldgpt S3).
export const CRM_ORIGIN = "https://crm.chatgoldgpt.com";
export const SIGN_UP_URL = `${CRM_ORIGIN}/#/signup`;
export const SIGN_IN_URL = `${CRM_ORIGIN}/`;

export const LINKS = {
  signUp: SIGN_UP_URL,
  signIn: SIGN_IN_URL,
  privacy: "/privacy",
  terms: "/terms",
  dataDeletion: "/data-deletion",
} as const;

export const BRAND = "ChatGoldGPT";

// The legal pages (meta-tech-provider S6): who runs the service and where privacy and deletion requests go.
export const LEGAL_OPERATOR = "Angel Augusto Molina Sayaverde";
export const LEGAL_CONTACT_EMAIL = "soporte@chatgoldgpt.com";
export const LEGAL_UPDATED = "2026-10-29";

export const STORAGE = { lang: "chatgold.lang", theme: "chatgold.theme", sound: "chatgold.sound", music: "chatgold.music" } as const;

/** Section ids. The tracker, the header and the sections themselves all read them from here. */
export const SECTIONS = {
  metrics: "numeros",
  chat: "chat",
  community: "comunidad",
  stock: "stock",
  catalog: "catalogo",
  paid: "pago",
  verdicts: "avisos",
  methods: "metodos",
  delivery: "entrega",
  measure: "medicion",
  studio: "estudio",
  publish: "publicar",
  email: "correo",
  flashi: "flashi",
  backup: "respaldos",
  verticals: "negocios",
  partner: "emod",
  plans: "planes",
  faq: "preguntas",
  closing: "empezar",
} as const;

/** The five sections the order tracker walks through, in page order. */
export const STEP_IDS = [SECTIONS.chat, SECTIONS.stock, SECTIONS.paid, SECTIONS.delivery, SECTIONS.measure] as const;
