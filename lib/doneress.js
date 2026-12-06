/*
 * Réponse « processus activé » (anciennement `doneress` dans case.js).
 *
 * Aucune commande ne l'appelle : elle est prête à être utilisée depuis
 * n'importe quel `case` en l'appelant simplement :
 *
 *   await doneress();                       // utilise le message courant
 *   await doneress({ command: "ghost-hard" });
 *
 * Corrections par rapport à l'ancienne version :
 *  - plus de `args[0].replace` quand il n'y a pas d'argument (plantage) ;
 *  - l'envoi est attendu, donc une erreur réseau est visible par l'appelant ;
 *  - une vraie `Error` est levée, pas une chaîne ;
 *  - la valeur de retour dit ce qui a été envoyé.
 */

const DONE_VIDEO = "https://files.catbox.moe/mb7r76.mp4";
const DONE_THUMB = "https://files.catbox.moe/la57z2.jpg";
const BOT_NAME = "⃟D҇e҇n҇t҇s҇u҇-҇B҇u҇g҇🩸҇⃝♞";

// Premier argument numérique nettoyé, ou "—" si absent.
function victimDigits(args) {
  const first = Array.isArray(args) ? args[0] : "";
  const digits = String(first || "").replace(/[^0-9]/g, "");
  return digits || "—";
}

function buildCaption({ command, args } = {}) {
  return `
╔═━━━━━━━━━◈━━━━━━━━━═╗
│ ─( P҇r҇o҇c҇e҇s҇s҇ A҇c҇t҇i҇v҇e҇d҇ S҇e҇n҇d ҇🦠 )─
│
│⪼ T̶y̶p̶e̶ B̶u̶g̶ : *${command || "—"}*
│⪼ V̶i̶c̶t̶i̶m̶s̶ : *${victimDigits(args)}*
╚═━━━━━━━━━◈━━━━━━━━━═╝
Y̶o̶ R̶i̶s̶q̶u̶e̶ B̶a̶n̶ , P̶a̶u̶s̶e̶ 5 M̶i̶n̶ 🫂
`;
}

/**
 * Envoie la vidéo « processus activé » dans la conversation courante.
 * @param {object} ctx
 * @param {object} ctx.rich  client Baileys (sendMessage requis)
 * @param {object} ctx.m     message courant (chat, sender)
 * @param {string} [ctx.command] nom de la commande affiché
 * @param {string[]} [ctx.args] arguments déjà découpés
 * @param {string} [ctx.text] texte brut (si `args` absent)
 * @returns {Promise<{ok: boolean, chat: string, command: string, victims: string}>}
 */
async function doneress({ rich, m, command = "", args, text = "" } = {}) {
  if (!rich || typeof rich.sendMessage !== "function") {
    throw new Error("doneress: a WhatsApp client with sendMessage() is required.");
  }
  const chat = m?.chat || m?.from;
  if (!chat) throw new Error("doneress: target chat is missing.");

  const list = Array.isArray(args)
    ? args
    : String(text || "").trim().split(/ +/).filter(Boolean);

  const caption = buildCaption({ command, args: list });

  await rich.sendMessage(chat, {
    video: { url: DONE_VIDEO },
    caption,
    gifPlayback: true,
    contextInfo: {
      mentionedJid: m?.sender ? [m.sender] : [],
      externalAdReply: {
        showAdAttribution: false,
        title: BOT_NAME,
        body: "𝒄𝒓𝒂𝒔𝒉 𝒇𝒓𝒐𝒎 𝒄𝒐𝒏𝒈𝒐𝒃 𝒃𝒓𝒐",
        thumbnailUrl: DONE_THUMB,
        sourceUrl: "https://whatsapp.com/channel/0029VbC1s7fFnSz1YhZYc01h",
        mediaType: 1,
        renderLargerThumbnail: false,
      },
      forwardedNewsletterMessageInfo: {
        newsletterJid: "120363423640959729@newsletter",
        newsletterName: "𝒄𝒓𝒂𝒔𝒉 𝒇𝒓𝒐𝒎 𝒄𝒐𝒏𝒈𝒐𝒃 𝒃𝒓𝒐",
        serverMessageId: -1,
      },
    },
    headerType: 4,
    viewOnce: false,
  }, { quoted: m });

  return { ok: true, chat, command: command || "—", victims: victimDigits(list) };
}

module.exports = doneress;
module.exports.buildCaption = buildCaption;
module.exports.victimDigits = victimDigits;
module.exports.DONE_VIDEO = DONE_VIDEO;
