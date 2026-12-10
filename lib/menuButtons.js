/*
 * Messages interactifs des menus.
 *
 *   - `.menu` (accueil) : photo + texte + UNE liste de sélection qui contient
 *     ALL MENU et les 11 sections (OWNERS, GROUP, DOWNLOAD, TOOL, AI, STICKER,
 *     EPHOTO, PLAYER, ADVER, LOVE, TOOLS).
 *   - chaque menu de section garde la même liste pour changer de menu.
 *   - OWNERS MENU : « 💐 THANK TO », « 👤 OWNER ».
 *   - dans TOUS les menus, le DERNIER bouton est « ⤵️ BACK ».
 */
const { MENU_SECTIONS } = require("./menu");

const FOOTER = "";

const BACK_BUTTON_TEXT = "⤵️ BACK";
const THANK_BUTTON_TEXT = "💐 THANK TO";
const THANK_BUTTON_TITLE = "💐 THANK TO";
const OWNER_BUTTON_TEXT = "👤 OWNER";
const SECTIONS_BUTTON_TEXT = "📋 𝗖𝗛𝗢𝗢𝗦𝗘 𝗔 𝗠𝗘𝗡𝗨";
const SECTIONS_BUTTON_TITLE = "🩸 𝗠𝗘𝗡𝗨𝗦";

// ALL MENU puis les 11 sections : 12 lignes, découpées en deux listes de 6
// (WhatsApp n'affiche pas une liste plus longue de façon fiable).
const INTRO_ROWS = [
  { id: ".allmenu", title: "📋 ALL MENU", description: "every command in one message" },
  ...MENU_SECTIONS.map((section) => ({
    id: `.${section.command}`,
    title: `${section.icon} ${section.label}`,
    description: section.items.slice(0, 3).join(" · ") + (section.items.length > 3 ? "…" : ""),
  })),
];

const WA_INTERACTIVE_BODY_LIMIT = 1024;

function quickReplyButton(text, id) {
  return { name: "quick_reply", buttonParamsJson: JSON.stringify({ display_text: text, id }) };
}

function singleSelectButton(text, { title, sections }) {
  return { name: "single_select", buttonParamsJson: JSON.stringify({ title, sections }) };
}

function urlButton(text, url) {
  return { name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: text, url, merchant_url: url }) };
}

function listSections() {
  const rows = INTRO_ROWS.map((row) => ({
    id: row.id,
    title: String(row.title).slice(0, 24),
    description: String(row.description || "").slice(0, 72),
  }));
  return [
    { title: "🩸 MENUS", rows: rows.slice(0, 6) },
    { title: "🩸 MORE MENUS", rows: rows.slice(6) },
  ];
}

function buildInteractive({ body, imageMessage, buttons, title = "" }) {
  const header = imageMessage
    ? { title, hasMediaAttachment: true, imageMessage }
    : { title, hasMediaAttachment: false };
  const interactiveMessage = {
    header,
    body: { text: body },
    nativeFlowMessage: { buttons },
  };
  if (FOOTER) interactiveMessage.footer = { text: FOOTER };
  return {
    footer: FOOTER,
    bodyTooLong: body.length > WA_INTERACTIVE_BODY_LIMIT,
    interactiveMessage,
  };
}

// ACCUEIL : photo + texte + la liste de choix des menus.
function buildIntroButtons({ introBody, headerImage } = {}) {
  const body = String(introBody || "").trim() || "Hi, this bot uses Baileys.";
  const image = headerImage?.imageMessage || headerImage || null;
  const buttons = [
    singleSelectButton(SECTIONS_BUTTON_TEXT, {
      title: SECTIONS_BUTTON_TITLE,
      sections: listSections(),
    }),
  ];
  return buildInteractive({ body, imageMessage: image, buttons });
}

// Lignes de la page THANK TO : une entrée par personne remerciée.
function thanksRows(thanks) {
  return (thanks || []).map((person) => ({
    id: person.id || ".thanks",
    title: person.name,
    description: person.role ? `Merci · ${person.role}` : "Merci !",
  }));
}

/**
 * Sous-menus : photo + texte + boutons.
 *   mode "all" / "section" : liste des menus, puis BACK.
 *   mode "owner"           : THANK TO, OWNER, puis BACK.
 *   mode "thanks"          : liste des noms, puis BACK.
 */
function buildMenuButtons({ menuBody, headerImage, mode = "all", thanks = [], ownerUrl } = {}) {
  const body = String(menuBody || "").trim() || "Choose an option 👇";
  const image = headerImage?.imageMessage || headerImage || null;
  const buttons = [];

  const sectionsButton = () =>
    singleSelectButton(SECTIONS_BUTTON_TEXT, {
      title: SECTIONS_BUTTON_TITLE,
      sections: listSections(),
    });
  const thanksButton = () =>
    singleSelectButton(THANK_BUTTON_TEXT, {
      title: THANK_BUTTON_TITLE,
      sections: [{ title: "💐 THANK TO", rows: thanksRows(thanks) }],
    });
  const backButton = (id = ".menu") => quickReplyButton(BACK_BUTTON_TEXT, id);

  if (mode === "owner") {
    buttons.push(thanksButton());
    if (ownerUrl) buttons.push(urlButton(OWNER_BUTTON_TEXT, ownerUrl));
    buttons.push(backButton(".menu"));
  } else if (mode === "thanks") {
    buttons.push(thanksButton());
    buttons.push(backButton(".ownermenu"));
  } else {
    buttons.push(sectionsButton());
    buttons.push(backButton(".menu"));
  }

  return buildInteractive({ body, imageMessage: image, buttons });
}

// Repli en texte simple : le contenu part en légende de la photo.
function buildMenuFallback(menuBody = "") {
  const body = String(menuBody || "").trim() || "Choose an option 👇";
  return [body, "", "📋 ALL : .allmenu", "⤵️ BACK : .menu"].join("\n");
}

function buildIntroFallback(introBody = "") {
  return buildMenuFallback(introBody);
}

module.exports = {
  FOOTER,
  INTRO_ROWS,
  listSections,
  buildInteractive,
  buildIntroButtons,
  buildMenuButtons,
  buildMenuFallback,
  buildIntroFallback,
  quickReplyButton,
  singleSelectButton,
  urlButton,
};
