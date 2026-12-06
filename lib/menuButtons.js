/*
 * Messages interactifs du menu.
 *
 *  1. L'ACCUEIL (`buildIntroButtons`) : pas de photo. Deux boutons de réponse
 *     rapide qui renvoient les commandes `.allmenu` et `.bugmenu`.
 *
 *  2. Les COMMANDES (`buildMenuButtons`) : la photo en en-tête, le texte des
 *     commandes, puis des boutons EN BAS qui ouvrent des liens :
 *       - la chaîne WhatsApp du bot ;
 *       - "All menu" / "Bug menu" pour passer d'un menu à l'autre.
 *
 * Appuyer sur un bouton revient à taper la commande : toute l'exécution reste
 * dans le switch/case de case.js.
 */
const FOOTER = "𖣘 Made with ❤️ By NatsuTech's";

const CHANNEL_BUTTON_TEXT = "📢 WhatsApp Channel";
const BUG_BUTTON_TEXT = "🩸 Bug menu";
const BUG_BUTTON_TITLE = "Bug commands";

const INTRO_BUTTONS = [
  { id: ".allmenu", text: "📋 All menu" },
  { id: ".bugmenu", text: "🩸 Bug menu" },
];

const WA_INTERACTIVE_BODY_LIMIT = 1024;

function quickReplyButton(text, id) {
  return {
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({ display_text: text, id }),
  };
}

// Bouton qui ouvre une liste à sélection unique.
function singleSelectButton(text, { title, sections }) {
  return {
    name: "single_select",
    buttonParamsJson: JSON.stringify({ title, sections }),
  };
}

// Bouton qui ouvre un lien (chaîne, site, groupe…).
function urlButton(text, url) {
  return {
    name: "cta_url",
    buttonParamsJson: JSON.stringify({
      display_text: text,
      url,
      merchant_url: url,
    }),
  };
}

function buildInteractive({ body, imageMessage, buttons, title = "" }) {
  const header = imageMessage
    ? { title, hasMediaAttachment: true, imageMessage }
    : { title, hasMediaAttachment: false };
  return {
    footer: FOOTER,
    bodyTooLong: body.length > WA_INTERACTIVE_BODY_LIMIT,
    interactiveMessage: {
      header,
      body: { text: body },
      footer: { text: FOOTER },
      nativeFlowMessage: { buttons },
    },
  };
}

// Accueil : texte seul, deux boutons pour demander les commandes.
function buildIntroButtons({ introBody } = {}) {
  const body = String(introBody || "").trim() || "Hi, this bot uses Baileys.";
  return buildInteractive({
    body,
    imageMessage: null,
    buttons: INTRO_BUTTONS.map((b) => quickReplyButton(b.text, b.id)),
  });
}

/*
 * Menu des commandes : photo en en-tête, puis les boutons du bas.
 * `withImage` à false sert au repli quand la photo n'a pas pu être préparée.
 */
function buildMenuButtons({ menuBody, headerImage, channelUrl, mode = "all", bugSections } = {}) {
  const body = String(menuBody || "").trim() || "Choose an option 👇";
  const image = headerImage?.imageMessage || headerImage || null;
  const buttons = [];

  if (mode === "bug") {
    // Menu bug : un seul bouton qui ouvre la liste des sections du bug.
    buttons.push(singleSelectButton(BUG_BUTTON_TEXT, {
      title: BUG_BUTTON_TITLE,
      sections: bugSections || [],
    }));
  } else if (channelUrl) {
    // Menu complet : un seul bouton, vers la chaîne WhatsApp.
    buttons.push(urlButton(CHANNEL_BUTTON_TEXT, channelUrl));
  }

  return buildInteractive({ body, imageMessage: image, buttons, title: "" });
}

// Repli en texte simple : l'image part avec la légende, jamais un message vide.
function buildMenuFallback(menuBody = "", { channelUrl } = {}) {
  const body = String(menuBody || "").trim() || "Choose an option 👇";
  const lines = [body, "", FOOTER];
  if (channelUrl) lines.push("", `📢 Channel : ${channelUrl}`);
  lines.push("", "📋 All menu : .allmenu", "🩸 Bug menu : .bugmenu");
  return lines.join("\n");
}

// Repli de l'accueil (si le message interactif est refusé).
function buildIntroFallback(introBody = "") {
  const body = String(introBody || "").trim() || "Hi, this bot uses Baileys.";
  return [body, "", FOOTER, "", "📋 All menu : .allmenu", "🩸 Bug menu : .bugmenu"].join("\n");
}

module.exports = {
  buildIntroButtons,
  buildMenuButtons,
  buildMenuFallback,
  buildIntroFallback,
  INTRO_BUTTONS,
  FOOTER,
  CHANNEL_BUTTON_TEXT,
  WA_INTERACTIVE_BODY_LIMIT,
};
