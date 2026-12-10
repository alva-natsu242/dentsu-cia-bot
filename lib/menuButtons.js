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
const { MENU_SECTIONS, WEBSITE_URL } = require("./menu");

const FOOTER = "";

const BACK_BUTTON_TEXT = "⤵️ BACK";
const THANK_BUTTON_TEXT = "💐 THANK TO";
const THANK_BUTTON_TITLE = "💐 THANK TO";
const OWNER_BUTTON_TEXT = "👤 OWNER";
const SECTIONS_BUTTON_TEXT = "📋 𝗖𝗛𝗢𝗢𝗦𝗘 𝗔 𝗠𝗘𝗡𝗨";
const WEBSITE_BUTTON_TEXT = "🌐 WEBSITE";
const SECTIONS_BUTTON_TITLE = "🩸 𝗠𝗘𝗡𝗨𝗦";

// Sous-titres des lignes de la liste : PAS les noms de commandes (trop longs
// et tronqués sur WhatsApp), une phrase courte comme pour ALL MENU.
const SECTION_SUBTITLES = {
  allmenu: "every command in one message",
  ownermenu: "everything only the owner can do",
  downloadmenu: "download from any app",
  groupmenu: "manage and moderate your groups",
  ephotomenu: "text effects, logos and art",
  stickermenu: "make and convert stickers",
  aimenu: "ask the bot anything",
  playermenu: "games to play in the chat",
  advermenu: "jokes, facts and fun",
  toolmenu: "utilities and quick lookups",
  lovemenu: "a sweet word when you need one",
  toolsmenu: "bot info and help",
};

// ALL MENU puis les 11 sections : 12 lignes, découpées en deux listes de 6
// (WhatsApp n'affiche pas une liste plus longue de façon fiable).
const INTRO_ROWS = [
  { id: ".allmenu", title: "📋 ALL MENU", description: SECTION_SUBTITLES.allmenu },
  ...MENU_SECTIONS.map((section) => ({
    id: `.${section.command}`,
    title: `${section.icon} ${section.label}`,
    description: SECTION_SUBTITLES[section.command] || "",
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
  // Une seule liste : toutes les entrées d'affilée, sans groupe « MORE MENUS ».
  return [{ title: "🩸 MENUS", rows }];
}

function buildInteractive({ body, imageMessage, videoMessage, buttons, title = "" }) {
  // La vidéo passe avant l'image : les menus partent avec la même vidéo.
  const header = videoMessage
    ? { title, hasMediaAttachment: true, videoMessage }
    : imageMessage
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

// ACCUEIL : vidéo + présentation exacte + la liste de choix des menus.
function buildIntroButtons({ introBody, headerImage, headerVideo } = {}) {
  const body = String(introBody || "").trim() || "Hi, this bot uses Baileys.";
  const image = headerImage?.imageMessage || headerImage || null;
  const buttons = [
    singleSelectButton(SECTIONS_BUTTON_TEXT, {
      title: SECTIONS_BUTTON_TITLE,
      sections: listSections(),
    }),
  ];
  return buildInteractive({ body, imageMessage: image, videoMessage: headerVideo || null, buttons });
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
function buildMenuButtons({ menuBody, headerImage, headerVideo, mode = "section", thanks = [], ownerUrl, websiteUrl } = {}) {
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
  } else if (mode === "all") {
    // ALL MENU : plus de liste de menus, le site du bot à la place.
    buttons.push(urlButton(WEBSITE_BUTTON_TEXT, websiteUrl || WEBSITE_URL));
    buttons.push(backButton(".menu"));
  } else if (mode === "thanks") {
    buttons.push(thanksButton());
    buttons.push(backButton(".ownermenu"));
  } else {
    buttons.push(sectionsButton());
    buttons.push(backButton(".menu"));
  }

  return buildInteractive({ body, imageMessage: image, videoMessage: headerVideo || null, buttons });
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
  WEBSITE_BUTTON_TEXT,
  quickReplyButton,
  singleSelectButton,
  urlButton,
};
