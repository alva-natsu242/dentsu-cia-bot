/*
 * Messages interactifs des menus.
 *
 *   - `.menu` (accueil) : photo + texte + UNE liste de sélection qui contient
 *     ALL MENU et les 11 sections (OWNERS, GROUP, DOWNLOAD, TOOL, AI, STICKER,
 *     EPHOTO, PLAYER, ADVER, COMPLIMENT, TOOLS).
 *   - chaque menu de section garde la même liste pour changer de menu.
 *   - OWNERS MENU : « 💐 THANK TO », « 📢 CHANNEL », « 👤 OWNER ».
 *   - chaque menu finit par « 🌐 WEBSITE » puis « ⤵️ BACK » (toujours dernier).
 */
const { MENU_SECTIONS, WEBSITE_URL, bold, NEWSLETTER_URL } = require("./menu");

// Pied de page des messages interactifs : le petit texte gris en bas de la
// carte. Le même partout, pour signer le bot.
const FOOTER = bold("by natsu tech/alva'sdev");

const BACK_BUTTON_TEXT = "⤵️ BACK";
const THANK_BUTTON_TEXT = "💐 THANK TO";
const THANK_BUTTON_TITLE = "💐 THANK TO";
const OWNER_BUTTON_TEXT = "👤 OWNER";
const CHANNEL_BUTTON_TEXT = "📢 CHANNEL";
const SECTIONS_BUTTON_TEXT = `📋 ${bold("CHOOSE A MENU")}`;
const WEBSITE_BUTTON_TEXT = "🌐 WEBSITE";
// En-tête de la liste : remplace l'ancien « 🩸 MENUS ».
const SECTIONS_BUTTON_TITLE = `💡 ${bold("ALL OPTION")}`;

// Titres des lignes, en gras Unicode (𝗔𝗕𝗖𝗗). PLUS de sous-titre : le nom du
// menu se suffit, WhatsApp affiche la liste sans la phrase d'explication.
const INTRO_ROWS = [
  { id: ".allmenu", title: `📋 ${bold("ALL MENU")}` },
  ...MENU_SECTIONS.map((section) => ({
    id: `.${section.command}`,
    title: `${section.icon} ${bold(section.label)}`,
  })),
];

const WA_INTERACTIVE_BODY_LIMIT = 1024;

// WhatsApp limite un titre de ligne à 24 caractères. On coupe par POINTS DE
// CODE : une lettre en gras occupe deux unités UTF-16 et un `.slice()` naïf
// couperait la paire, affichant un losange « � ».
function shortTitle(value, limit = 24) {
  return [...String(value || "")].slice(0, limit).join("");
}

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
  // Une seule liste : toutes les entrées d'affilée, sans description.
  const rows = INTRO_ROWS.map((row) => ({
    id: row.id,
    title: shortTitle(row.title, 24),
  }));
  return [{ title: SECTIONS_BUTTON_TITLE, rows }];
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

// ACCUEIL : photo + présentation exacte + la liste de choix des menus.
function buildIntroButtons({ introBody, headerImage, websiteUrl } = {}) {
  const body = String(introBody || "").trim() || "Hi, this bot uses Baileys.";
  const image = headerImage?.imageMessage || headerImage || null;
  // Le menu d'accueil n'a pas de « BACK » (il EST l'accueil) mais garde le
  // bouton site, comme tous les autres menus.
  const buttons = [
    singleSelectButton(SECTIONS_BUTTON_TEXT, {
      title: SECTIONS_BUTTON_TITLE,
      sections: listSections(),
    }),
    urlButton(WEBSITE_BUTTON_TEXT, websiteUrl || WEBSITE_URL),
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
 *   mode "all" / "section" : liste des menus, WEBSITE, puis BACK.
 *   mode "owner"           : THANK TO, CHANNEL, OWNER, puis BACK.
 *   mode "thanks"          : liste des noms, WEBSITE, puis BACK.
 */
function buildMenuButtons({ menuBody, headerImage, mode = "section", thanks = [], ownerUrl, websiteUrl, channelUrl, compact = false } = {}) {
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
  const websiteButton = () => urlButton(WEBSITE_BUTTON_TEXT, websiteUrl || WEBSITE_URL);

  if (mode === "owner") {
    // Le bouton CHANNEL est au milieu : THANK TO d'abord, puis CHANNEL, puis
    // OWNER (sauf en mode compact, où l'on garde 3 boutons : WhatsApp refuse
    // souvent un quatrième).
    buttons.push(thanksButton());
    buttons.push(urlButton(CHANNEL_BUTTON_TEXT, channelUrl || NEWSLETTER_URL));
    if (ownerUrl && !compact) buttons.push(urlButton(OWNER_BUTTON_TEXT, ownerUrl));
    buttons.push(backButton(".menu"));
  } else if (mode === "all") {
    // ALL MENU : plus de liste de menus, le site du bot à la place.
    buttons.push(websiteButton());
    buttons.push(backButton(".menu"));
  } else if (mode === "thanks") {
    buttons.push(thanksButton());
    buttons.push(websiteButton());
    buttons.push(backButton(".ownermenu"));
  } else {
    buttons.push(sectionsButton());
    buttons.push(websiteButton());
    buttons.push(backButton(".menu"));
  }

  return buildInteractive({ body, imageMessage: image, buttons });
}

// Repli en texte simple : le contenu part en légende de la photo.
function buildMenuFallback(menuBody = "") {
  const body = String(menuBody || "").trim() || "Choose an option 👇";
  // Ordre imposé : pied de page, puis le site, puis BACK en tout dernier.
  return [body, "", FOOTER, `🌐 WEBSITE : ${WEBSITE_URL}`, "📋 ALL : .allmenu", "⤵️ BACK : .menu"].join("\n");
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
  CHANNEL_BUTTON_TEXT,
  quickReplyButton,
  singleSelectButton,
  urlButton,
};
