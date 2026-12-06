/*
 * Menu du bot.
 *
 * Trois textes, trois moments :
 *
 *  1. L'ACCUEIL (`buildIntro`) : envoyé au premier `.menu`. Juste le nom de la
 *     personne qui appelle, la présentation du bot en anglais et deux boutons
 *     pour demander les commandes. PAS de photo ici.
 *
 *  2. LES COMMANDES (`composeMenu`) : envoyées quand on choisit "All menu" ou
 *     "Bug menu". La photo part avec le texte des commandes.
 *
 *  3. Les commandes elles-mêmes viennent de la chaîne WhatsApp (newsletter).
 *     Le dernier message texte publié devient le corps du menu, sans
 *     redéploiement. Le texte de secours sert si la chaîne est vide.
 */
const BOT_NAME = "🕣⃝⃘̉̉⃝⃪ D҇e҇n҇t҇s҇u҇-C҇r҇a҇s҇h҇-B҇o҇t҇𓅂⃝";
const BOT_VERSION = "V17.84";
const NEWSLETTER_JID = "120363423640959729@newsletter";
const NEWSLETTER_URL = "https://whatsapp.com/channel/0029VbC1s7fFnSz1YhZYc01h";

// Photo du menu : une seule source, téléchargée UNE fois puis gardée en
// mémoire. Elle ne part qu'avec les commandes, jamais avec l'accueil.
const MENU_IMAGE_URL = "https://files.catbox.moe/9dxrw5.jpg";
let menuImageBuffer = null;
let menuImageLoading = null;

function loadMenuImage() {
  if (menuImageBuffer) return Promise.resolve(menuImageBuffer);
  if (menuImageLoading) return menuImageLoading;
  menuImageLoading = (async () => {
    try {
      const res = await fetch(MENU_IMAGE_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      if (!buffer.length) throw new Error("image vide");
      menuImageBuffer = buffer;
      console.log(`[menu] photo chargée (${Math.round(buffer.length / 1024)} Ko)`);
      return buffer;
    } catch (error) {
      console.log(`[menu] photo indisponible : ${error?.message || error}`);
      menuImageLoading = null;
      return null;
    }
  })();
  return menuImageLoading;
}

// Limite pratique du corps d'un message interactif WhatsApp.
const BODY_LIMIT = 1024;

// Commandes de secours, utilisées si la chaîne ne répond pas.
const BUG_COMMANDS = [
  "protocolzero",
  "blank-ish",
  "ghost-hard",
  "delayghost",
  "freezer-ui",
  "ios-killer",
  "nightmare",
  "ios-crash",
  "ghostuis",
];

// Noms affichés dans le menu : ce ne sont que des textes, ils n'ont pas
// besoin d'exister dans le switch pour apparaître ici.
const FALLBACK_COMMANDS = [
  "🩸 BUG MENU",
  ...BUG_COMMANDS.map((name) => `┃◣◥ ¿ ${name}`),
  "",
  "🛡 OWNER / GROUP",
  "┃◣◥ ¿ addprem",
  "┃◣◥ ¿ addown",
  "┃◣◥ ¿ delprem / delown",
  "┃◣◥ ¿ public",
  "┃◣◥ ¿ private / self",
  "┃◣◥ ¿ antilink on/off",
  "┃◣◥ ¿ hidetag / tag",
  "┃◣◥ ¿ cekidch / idch",
  "┃◣◥ ¿ owner",
  "",
  "🎨 MEDIA",
  "┃◣◥ ¿ logo",
  "┃◣◥ ¿ photoai",
  "",
  "🔗 CONNECT",
  "┃◣◥ ¿ pair",
  "┃◣◥ ¿ bot",
  "┃◣◥ ¿ connect",
].join("\n");

// Le menu bug : uniquement les noms bug, rien d'autre.
const BUG_MENU_TEXT = [
  "🩸 BUG MENU",
  ...BUG_COMMANDS.map((name) => `┃◣◥ ¿ ${name}`),
].join("\n");

// Présentation d'accueil : en anglais, courte, sans photo.
function buildIntro({ pushName, isPublic, connected } = {}) {
  return [
    `> ( 🩸 )  *${pushName || "User"}*`,
    "",
    "╭────────────────❍",
    "│  *HI, THIS BOT USES BAILEYS*",
    "│",
    "│  A multi-device WhatsApp bot written in",
    "│  Node.js and powered by Baileys.",
    "│",
    "│  It pairs with an 8-digit code, manages",
    "│  groups, media, stickers and downloads.",
    "│  No QR scan needed.",
    "╰────────────────❍",
    "",
    "╭────────────────❍",
    `│  BotName : ${BOT_NAME}`,
    `│  Version : ${BOT_VERSION}`,
    `│  Mode : ${isPublic ? "Public" : "Self"}`,
    `│  State : ${connected ? "Connected ✅" : "Pairing…"}`,
    "│  Developer : Natsu Tech",
    "╰────────────────❍",
    "",
    "❍ *Choose what you want to see :*",
    "│  ▸ All menu  — every command",
    "│  ▸ Bug menu  — bug commands only",
  ].join("\n");
}

// En-tête des menus de commandes (photo + liste).
function buildHeader({ pushName, isPublic, connected } = {}) {
  return [
    `> ( 🩸 )  *${pushName || "User"}*`,
    "",
    `┃ BotName : ${BOT_NAME}`,
    `┃ Version : ${BOT_VERSION}`,
    `┃ Mode : ${isPublic ? "Public" : "Self"}`,
    `┃ State : ${connected ? "Connected ✅" : "Pairing…"}`,
    "┃ Developer : Natsu Tech",
    `┃ Channel : ${NEWSLETTER_URL}`,
  ].join("\n");
}

function buildFooter() {
  return [
    "╔═━━━━━━━━━◈━━━━━━━━━━═╗",
    "> B҇y҇ N҇a҇t҇s҇u҇ s҇ P҇r҇o҇j҇e҇c҇t҇ b҇u҇g҇ a҇l҇l҇ f҇o҇r҇ y҇o҇u҇",
    "╚═━━━━━━━━━◈━━━━━━━━━━═╝",
  ].join("\n");
}

// Retire ce qui casse un corps de message : trop de caractères, ou lignes vides
// accumulées en fin de texte.
function tidy(text) {
  return String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Découpe pour respecter la limite : on préfère couper à la fin d'une ligne
// de commande plutôt qu'au milieu d'un mot.
function clamp(text, limit = BODY_LIMIT) {
  if (text.length <= limit) return { text, truncated: false };
  const cut = text.slice(0, limit - 1);
  const lastBreak = cut.lastIndexOf("\n");
  const safe = lastBreak > limit * 0.5 ? cut.slice(0, lastBreak) : cut;
  return { text: `${safe.trimEnd()}\n…`, truncated: true };
}

/*
 * Compose le menu des commandes.
 *
 * `commandsText` vient de la chaîne. `fallback` sert si elle est vide.
 */
function composeMenu({ pushName, isPublic, connected, commandsText } = {}) {
  const header = buildHeader({ pushName, isPublic, connected });
  const footer = buildFooter();
  const body = tidy(commandsText) || FALLBACK_COMMANDS;
  const full = `${header}\n◥◣\n${body}\n\n${footer}`;
  const { text, truncated } = clamp(full);
  return { text, truncated, header, footer, usedFallback: !tidy(commandsText) };
}

/*
 * Extrait le texte lisible d'un message de chaîne, quel que soit le type
 * renvoyé par Baileys (texte simple, texte étendu, légende d'une image).
 */
function extractText(message) {
  if (!message) return "";
  const inner =
    message.viewOnceMessage?.message ||
    message.viewOnceMessageV2?.message ||
    message.ephemeralMessage?.message ||
    message;
  const candidates = [
    inner.conversation,
    inner.extendedTextMessage?.text,
    inner.imageMessage?.caption,
    inner.videoMessage?.caption,
    inner.documentMessage?.caption,
  ];
  return candidates.find((value) => typeof value === "string" && value.trim()) || "";
}

/*
 * Lit le dernier message de la chaîne et renvoie son texte.
 *
 * `sock.newsletterFetchMessages(type, key, count)` existe dans Baileys récent ;
 * selon la version, le champ s'appelle `messages` ou `message`. On essaie les
 * deux, puis on renvoie "" — l'appelant retombe alors sur le texte de secours.
 */
async function fetchCommandsFromChannel(sock, { count = 5, logger = console } = {}) {
  if (!sock || typeof sock.newsletterFetchMessages !== "function") {
    logger.log?.("[menu] newsletterFetchMessages indisponible");
    return "";
  }
  try {
    const updates = await sock.newsletterFetchMessages("jid", NEWSLETTER_JID, count);
    const list = Array.isArray(updates) ? updates : [];
    // Le plus récent d'abord : server_id est un entier croissant.
    const ordered = list
      .slice()
      .sort((a, b) => Number(b?.server_id || 0) - Number(a?.server_id || 0));
    for (const update of ordered) {
      const text = extractText(update?.message?.message || update?.message);
      if (text.trim()) return tidy(text);
    }
    logger.log?.("[menu] chaîne sans message texte récent");
    return "";
  } catch (error) {
    logger.log?.(`[menu] lecture de la chaîne impossible : ${error?.message || error}`);
    return "";
  }
}

/*
 * Isole une section du texte de la chaîne (« BUG », « OWNER », « CONNECT »…).
 * Le menu publié sur la chaîne est découpé par des titres ; on renvoie le bloc
 * demandé. Si le titre est introuvable, on renvoie le texte entier : mieux
 * vaut trop de commandes qu'un menu vide.
 */
function extractSection(text, wanted) {
  const source = tidy(text) || FALLBACK_COMMANDS;
  const lines = source.split("\n");
  // Une ligne de commande commence par le préfixe décoratif et contient « ¿ ».
  const isCommandLine = (line) => /[¿]/.test(line);
  // Un titre de section : non vide, sans « ¿ », et pas une bordure de cadre.
  const isTitle = (line) => {
    const value = line.trim();
    if (!value || isCommandLine(value)) return false;
    if (/^[╔╚║>◥]/.test(value)) return false;
    return true;
  };
  const needle = String(wanted).toLowerCase();
  const start = lines.findIndex((line) => isTitle(line) && line.toLowerCase().includes(needle));
  if (start === -1) return "";
  const block = [lines[start]];
  for (let i = start + 1; i < lines.length; i++) {
    if (isTitle(lines[i])) break;
    block.push(lines[i]);
  }
  const section = tidy(block.join("\n"));
  // Une section qui ne contient aucune commande n'a aucun intérêt : on
  // préfère alors le texte entier.
  return isCommandLine(section) || /[¿]/.test(section) ? section : "";
}

module.exports = {
  BOT_NAME,
  BOT_VERSION,
  NEWSLETTER_JID,
  NEWSLETTER_URL,
  BODY_LIMIT,
  MENU_IMAGE_URL,
  FALLBACK_COMMANDS,
  BUG_COMMANDS,
  BUG_MENU_TEXT,
  buildIntro,
  buildHeader,
  buildFooter,
  composeMenu,
  extractText,
  fetchCommandsFromChannel,
  loadMenuImage,
  extractSection,
  clamp,
  tidy,
};
