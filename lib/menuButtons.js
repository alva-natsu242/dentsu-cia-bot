/*
 * Message interactif du menu : l'image en en-tête, le texte, le pied de page
 * et DEUX boutons « quick reply » :
 *
 *   📋 ALL MENU  -> renvoie la commande .allmenu
 *   🩸 BUG MENU  -> renvoie la commande .bugmenu
 *
 * Appuyer sur un bouton revient exactement à taper la commande : toute
 * l'exécution reste dans le switch/case de case.js.
 */
const FOOTER = "𖣘 Made with ❤️ By NatsuTech's";

const MENU_BUTTONS = [
  { id: ".allmenu", text: "📋 ALL MENU" },
  { id: ".bugmenu", text: "🩸 BUG MENU" },
];

const WA_INTERACTIVE_BODY_LIMIT = 1024;

function quickReplyButton(text, id) {
  return {
    name: "quick_reply",
    buttonParamsJson: JSON.stringify({ display_text: text, id }),
  };
}

function buildMenuButtons({ menuBody, headerImage } = {}) {
  const body = String(menuBody || "").trim() || "Choisis une option 👇";
  const image = headerImage?.imageMessage || headerImage || null;
  const header = image
    ? { title: "", hasMediaAttachment: true, imageMessage: image }
    : { title: "", hasMediaAttachment: false };

  return {
    footer: FOOTER,
    bodyTooLong: body.length > WA_INTERACTIVE_BODY_LIMIT,
    interactiveMessage: {
      header,
      body: { text: body },
      footer: { text: FOOTER },
      nativeFlowMessage: {
        buttons: MENU_BUTTONS.map((b) => quickReplyButton(b.text, b.id)),
      },
    },
  };
}

// Repli : l'image part avec la légende, jamais un message vide.
function buildMenuFallback(menuBody = "") {
  const body = String(menuBody || "").trim() || "Choisis une option 👇";
  return [body, "", FOOTER, "", "📋 ALL MENU : .allmenu", "🩸 BUG MENU : .bugmenu"].join("\n");
}

module.exports = {
  buildMenuButtons,
  buildMenuFallback,
  MENU_BUTTONS,
  FOOTER,
  WA_INTERACTIVE_BODY_LIMIT,
};
