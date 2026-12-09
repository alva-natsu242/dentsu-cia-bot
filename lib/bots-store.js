/*
 * Liste persistante des numéros confiés au bot.
 *
 * Pourquoi ce fichier : la liste vivait uniquement en mémoire (un Set). Au
 * moindre redémarrage — redéploiement Railway, redémarrage du conteneur — le
 * processus repartait sans savoir quels comptes reconnecter. Les sessions
 * étaient toujours sur le volume, mais plus personne ne les ouvrait : le bot
 * apparaissait déconnecté « tout seul » et il fallait re-jumeler.
 *
 * Le fichier vit sur DATA_DIR, donc sur le volume persistant.
 *
 * Format :
 *   { "bots": [ { "number": "242...", "status": "active", "addedAt": "...",
 *                 "lastDisconnect": { "reason": 405, "at": "...", "note": "..." } } ] }
 *
 * status :
 *   active    → à reconnecter au démarrage
 *   logged-out → WhatsApp a invalidé la session, re-jumelage requis
 */
const fs = require("fs");
const path = require("path");
const paths = require("./paths.js");

function read() {
  try {
    const raw = fs.readFileSync(paths.BOTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.bots) ? parsed : { bots: [] };
  } catch {
    return { bots: [] };
  }
}

function write(data) {
  try {
    paths.ensureDirs();
    const tmp = `${paths.BOTS_FILE}.tmp`;
    fs.mkdirSync(path.dirname(paths.BOTS_FILE), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, paths.BOTS_FILE); // écriture atomique
    return true;
  } catch (error) {
    console.log("[bots] écriture impossible :", error?.message || error);
    return false;
  }
}

function normalize(number) {
  return String(number || "").replace(/[^0-9]/g, "");
}

function list() {
  return read().bots.filter((b) => normalize(b.number));
}

/** Numéros à reconnecter au démarrage (ni sortis, ni invalidés par WhatsApp). */
function listActive() {
  return list().filter((b) => b.status !== "logged-out");
}

function find(number) {
  const key = normalize(number);
  return list().find((b) => normalize(b.number) === key) || null;
}

function add(number, status = "active") {
  const key = normalize(number);
  if (!key) return false;
  const data = read();
  const existing = data.bots.find((b) => normalize(b.number) === key);
  if (existing) {
    existing.status = status;
  } else {
    data.bots.push({ number: key, status, addedAt: new Date().toISOString() });
  }
  return write(data);
}

function remove(number) {
  const key = normalize(number);
  const data = read();
  const next = data.bots.filter((b) => normalize(b.number) !== key);
  data.bots = next;
  return write(data);
}

/** Garde la trace d'une coupure, pour que /owner puisse l'afficher. */
function markDisconnect(number, reason, note = "") {
  const key = normalize(number);
  const data = read();
  let entry = data.bots.find((b) => normalize(b.number) === key);
  if (!entry) {
    entry = { number: key, status: "active", addedAt: new Date().toISOString() };
    data.bots.push(entry);
  }
  entry.lastDisconnect = {
    reason: reason ?? null,
    at: new Date().toISOString(),
    note: String(note || ""),
  };
  return write(data);
}

function markStatus(number, status) {
  const key = normalize(number);
  const data = read();
  const entry = data.bots.find((b) => normalize(b.number) === key);
  if (!entry) return add(number, status);
  entry.status = status;
  return write(data);
}

module.exports = { list, listActive, find, add, remove, markDisconnect, markStatus };
