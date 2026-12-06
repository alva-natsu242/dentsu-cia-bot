/*
 * Préfixe des commandes (runtime).
 * Valeur stockée dans allfunc/prefix.json ; lue à chaque message.
 */
const fs = require("fs");
const path = require("path");

const FILE = process.env.BOT_PREFIX_FILE || path.join(__dirname, "..", "allfunc", "prefix.json");
const DEFAULT_PREFIX = ".";
const MAX_LENGTH = 3;

let cached = null;

// 1 à 3 symboles, sans espace ni lettre/chiffre.
function isValidPrefix(value) {
  const raw = String(value ?? "");
  if (!raw) return false;
  if (Array.from(raw).length > MAX_LENGTH) return false;
  if (/\s/.test(raw)) return false;
  if (/[A-Za-z0-9]/.test(raw)) return false;
  return true;
}

function readPrefix() {
  if (cached) return cached;
  try {
    const saved = JSON.parse(fs.readFileSync(FILE, "utf8"));
    if (isValidPrefix(saved.prefix)) cached = String(saved.prefix);
  } catch { /* fichier absent : valeur par défaut */ }
  if (!cached) cached = DEFAULT_PREFIX;
  return cached;
}

function writePrefix(value) {
  if (!isValidPrefix(value)) {
    return { ok: false, error: "Invalid prefix. Use 1 to 3 symbols only (example: . ! # $)." };
  }
  cached = String(value);
  try {
    fs.writeFileSync(FILE, JSON.stringify({ prefix: cached }, null, 2));
    return { ok: true, prefix: cached, persisted: true };
  } catch (error) {
    return { ok: true, prefix: cached, persisted: false, error: error.message };
  }
}

function stripPrefix(body, prefix = readPrefix()) {
  const text = String(body || "");
  return text.startsWith(prefix) ? text.slice(prefix.length) : text;
}

function resetPrefixForTests(value = null) { cached = value; }

module.exports = { FILE, DEFAULT_PREFIX, MAX_LENGTH, readPrefix, writePrefix, stripPrefix, isValidPrefix, resetPrefixForTests };
