/*
 * Petites traductions des réponses courantes du bot.
 *
 * `.lang en|fr|es|lin` enregistre la langue dans `setting.json` (clé `bot`),
 * langue par défaut : anglais. Les noms de commandes, les menus et les titres
 * gardent leur forme : ici on ne traduit que les messages que lit l'utilisateur
 * (gardes, confirmations, résultats des commandes de groupe).
 *
 * Pour ajouter une phrase : une clé dans chaque langue ci-dessous, puis
 * `t("maCle", { n: 3 })` dans case.js.
 */
const { getSetting } = require("../Settings.js");

const LANGS = ["en", "fr", "es", "lin"];
const DEFAULT_LANG = "en";

const LANGUAGE_LABELS = {
  en: "English",
  fr: "Français",
  es: "Español",
  lin: "Lingála",
};

const STRINGS = {
  en: {
    onlyGroup: "❌ This command only works in groups.",
    needAdmin: "🩸 You must be a *group admin* to use this command.",
    kickNone: "✅ Nothing to remove.",
    kickAll: "✅ {n} member(s) removed.",
    kickOneByOne: "✅ {done} removed one by one, {failed} failed.",
    noPending: "✅ No pending requests.",
    requestsDone: "✅ {n} request(s): *{action}*.",
    mentionTarget: "❌ Mention or reply to the target.",
    replyImage: "❌ Reply to an image with .setpp",
    langCurrent: "Current language: *{lang}*",
    copy: "📋 COPY",
  },
  fr: {
    onlyGroup: "❌ Cette commande ne marche que dans un groupe.",
    needAdmin: "🩸 Il faut être *admin du groupe* pour utiliser cette commande.",
    kickNone: "✅ Rien à retirer.",
    kickAll: "✅ {n} membre(s) retiré(s).",
    kickOneByOne: "✅ {done} retiré(s) un par un, {failed} échec(s).",
    noPending: "✅ Aucune demande en attente.",
    requestsDone: "✅ {n} demande(s) : *{action}*.",
    mentionTarget: "❌ Mentionne ou réponds à la personne.",
    replyImage: "❌ Réponds à une image avec .setpp",
    langCurrent: "Langue actuelle : *{lang}*",
    copy: "📋 COPIER",
  },
  es: {
    onlyGroup: "❌ Este comando solo funciona en grupos.",
    needAdmin: "🩸 Debes ser *administrador del grupo* para usar este comando.",
    kickNone: "✅ No hay nada que quitar.",
    kickAll: "✅ {n} miembro(s) eliminado(s).",
    kickOneByOne: "✅ {done} eliminados uno por uno, {failed} fallo(s).",
    noPending: "✅ No hay solicitudes pendientes.",
    requestsDone: "✅ {n} solicitud(es): *{action}*.",
    mentionTarget: "❌ Menciona o responde a la persona.",
    replyImage: "❌ Responde a una imagen con .setpp",
    langCurrent: "Idioma actual: *{lang}*",
    copy: "📋 COPIAR",
  },
  lin: {
    onlyGroup: "❌ Komandi oyo esalaka kaka na kati ya groupe.",
    needAdmin: "🩸 Esengeli yo kozala *admin ya groupe* mpo na kosalela komandi oyo.",
    kickNone: "✅ Eloko te ya kobimisa.",
    kickAll: "✅ {n} bato babimisami.",
    kickOneByOne: "✅ {done} babimisami moko moko, {failed} ekweyaki.",
    noPending: "✅ Esengelo te ezali kozela.",
    requestsDone: "✅ {n} esengelo : *{action}*.",
    mentionTarget: "❌ Tánga nkombo to yanola na moto.",
    replyImage: "❌ Yanola na foto na .setpp",
    langCurrent: "Lokota ya sika : *{lang}*",
    copy: "📋 KOPIYA",
  },
};

function currentLang() {
  const value = String(getSetting("bot", "lang", DEFAULT_LANG) || DEFAULT_LANG).toLowerCase();
  return LANGS.includes(value) ? value : DEFAULT_LANG;
}

function format(text, vars) {
  return String(text).replace(/\{(\w+)\}/g, (all, key) =>
    vars && Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : all,
  );
}

/** Traduit une clé dans la langue courante ; repli anglais, puis la clé. */
function t(key, vars) {
  const lang = currentLang();
  const pack = STRINGS[lang] || STRINGS[DEFAULT_LANG];
  const text = pack[key] ?? STRINGS[DEFAULT_LANG][key] ?? key;
  return format(text, vars);
}

const LANGUAGE_CONFIRM = {
  en: "🇬🇧 Language set to English.",
  fr: "🇫🇷 Langue réglée sur le français.",
  es: "🇪🇸 Idioma configurado en español.",
  lin: "🇨🇩 Lokota etiami na lingála.",
};

module.exports = { LANGS, DEFAULT_LANG, LANGUAGE_LABELS, LANGUAGE_CONFIRM, currentLang, t, STRINGS };
