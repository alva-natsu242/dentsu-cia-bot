/*
 * Mode public / self (privé). Persisté dans allfunc/mode.json et appliqué
 * immédiatement à la session (avant, il fallait redémarrer).
 */
const fs = require("fs");
const path = require("path");

const FILE = process.env.BOT_MODE_FILE || path.join(__dirname, "..", "allfunc", "mode.json");
const DEFAULT_MODE = "public";

let cached = null;
const normalize = (v) => (v === "self" || v === "private" ? "self" : "public");

function getMode() {
  if (cached) return cached;
  try {
    cached = normalize(JSON.parse(fs.readFileSync(FILE, "utf8")).mode);
  } catch { cached = DEFAULT_MODE; }
  return cached;
}

function setMode(value) {
  const mode = normalize(value);
  cached = mode;
  let persisted = true;
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify({ mode }, null, 2));
  } catch { persisted = false; }
  return { mode, persisted, public: mode === "public" };
}

function applyMode(sock, mode = getMode()) {
  const value = normalize(mode);
  if (sock) sock.public = value === "public";
  return value;
}

const label = (mode = getMode()) => (normalize(mode) === "public" ? "Public" : "Private");
function resetModeForTests(value = null) { cached = value; }

module.exports = { FILE, DEFAULT_MODE, getMode, setMode, applyMode, label, resetModeForTests };
