/*
 * Garde-fou d'envoi.
 *
 * Problème réel : un payload trop gros ne provoque pas une erreur propre. Node
 * alloue, l'encodage proto déplie tout, le base64 du relay ajoute encore 33 %,
 * et le noyau tue le processus — code 137, aucun log, et les 80 jumelages
 * tombent avec lui.
 *
 * Ce module refuse AVANT de construire, avec une raison lisible :
 *   - mémoire déjà trop haute pour tenter quoi que ce soit ;
 *   - payload estimé trop gros pour la limite du conteneur ;
 *   - un seul envoi lourd à la fois, pour que dix appels ne s'additionnent pas.
 *
 * Rien ici ne contourne une limite de WhatsApp : si le serveur refuse, l'erreur
 * remonte telle quelle. Le but est seulement que le bot survive et dise pourquoi.
 */
const fs = require("fs");

const MB = 1024 * 1024;

function envNumber(name, fallback) {
  const raw = Number(String(process.env[name] ?? "").trim());
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

/*
 * Limite mémoire réelle du conteneur, lue dans cgroup.
 * Railway et Docker la publient là ; sur un poste de dev, les fichiers
 * contiennent « max » ou une valeur énorme, et on retombe sur une estimation.
 */
function containerLimitMb() {
  const candidates = [
    "/sys/fs/cgroup/memory.max",                     // cgroup v2
    "/sys/fs/cgroup/memory/memory.limit_in_bytes",   // cgroup v1
  ];
  for (const file of candidates) {
    try {
      const raw = fs.readFileSync(file, "utf8").trim();
      if (!raw || raw === "max") continue;
      const bytes = Number(raw);
      // cgroup v1 renvoie souvent un très grand nombre quand rien n'est limité.
      if (Number.isFinite(bytes) && bytes > 0 && bytes < 1024 ** 4) {
        return Math.round(bytes / MB);
      }
    } catch {
      /* fichier absent : on essaie le suivant */
    }
  }
  return 512;
}

const CONTAINER_MB = envNumber("CONTAINER_MEMORY_MB", containerLimitMb());

// Marge de sécurité : on refuse bien avant la limite, parce que l'encodage
// proto, le base64 et le ramasse-miettes ont besoin de place eux aussi.
const HEADROOM = envNumber("PAYLOAD_HEADROOM", 0.7);       // 70 % de la limite
const MAX_PAYLOAD_MB = envNumber("PAYLOAD_MAX_MB", 4);      // taille d'un envoi
const MAX_RSS_MB = Math.floor(CONTAINER_MB * HEADROOM);

function rssMb() {
  return Math.round(process.memoryUsage().rss / MB);
}

/*
 * Taille estimée d'un message, sans l'encoder.
 * On parcourt les chaînes et les buffers : ce sont eux qui pèsent. Un WeakSet
 * évite de compter deux fois un objet partagé (le piège de Array.fill).
 */
function estimateBytes(value, seen = new WeakSet()) {
  if (value === null || value === undefined) return 0;
  switch (typeof value) {
    case "string":
      return Buffer.byteLength(value, "utf8");
    case "number":
    case "boolean":
      return 8;
    case "bigint":
      return 16;
    case "function":
    case "symbol":
      return 0;
    default:
      break;
  }

  if (Buffer.isBuffer(value)) return value.length;
  if (ArrayBuffer.isView(value)) return value.byteLength;
  if (value instanceof ArrayBuffer) return value.byteLength;

  if (typeof value === "object") {
    if (seen.has(value)) return 0;
    seen.add(value);
    if (Array.isArray(value)) {
      let total = 0;
      for (const item of value) total += estimateBytes(item, seen);
      return total;
    }
    let total = 0;
    for (const key of Object.keys(value)) {
      total += Buffer.byteLength(key, "utf8") + estimateBytes(value[key], seen);
    }
    return total;
  }
  return 0;
}

function mb(bytes) {
  return Math.round((bytes / MB) * 10) / 10;
}

/*
 * Décision pour un message déjà construit.
 * Renvoie { ok: true, bytes } ou { ok: false, reason }.
 *
 * Le facteur 2,4 couvre l'encodage proto et le base64 que le relay ajoute :
 * mesurer le texte seul donnerait une fausse sensation de sécurité.
 */
function inspectMessage(message) {
  const payload = message?.message ?? message;
  const rawBytes = estimateBytes(payload);
  const budget = MAX_PAYLOAD_MB * MB;

  if (rawBytes > budget) {
    return {
      ok: false,
      bytes: rawBytes,
      reason: `payload too large (~${mb(rawBytes)} MB, limit ${MAX_PAYLOAD_MB} MB). ` +
              `Split it or shrink the repeated text.`,
    };
  }

  const projected = rssMb() + Math.ceil((rawBytes * 2.4) / MB);
  if (projected > MAX_RSS_MB) {
    return {
      ok: false,
      bytes: rawBytes,
      reason: `not enough memory (would need ~${projected} MB, container limit ${CONTAINER_MB} MB, ` +
              `safety threshold ${MAX_RSS_MB} MB).`,
    };
  }

  return { ok: true, bytes: rawBytes, projectedMb: projected };
}

/*
 * Vérification avant construction : si la mémoire est déjà haute, inutile
 * d'allouer quoi que ce soit, on refuse tout de suite.
 */
function checkMemory() {
  const rss = rssMb();
  if (rss > MAX_RSS_MB) {
    return {
      ok: false,
      rss,
      reason: `memory already at ${rss} MB (safety threshold ${MAX_RSS_MB} MB of ${CONTAINER_MB} MB). ` +
              `Wait a few seconds and retry.`,
    };
  }
  return { ok: true, rss };
}

// Un seul envoi lourd à la fois : dix appels en parallèle ne s'additionnent plus.
let queue = Promise.resolve();
function serialize(task) {
  const run = queue.then(task, task);
  queue = run.then(() => {}, () => {});
  return run;
}

/*
 * Envoi protégé.
 *
 *   await send(rich, target, () => generateWAMessageFromContent(...))
 *
 * Le builder n'est appelé qu'après le contrôle mémoire, et le message est
 * relâché aussitôt le relay terminé pour que le ramasse-miettes puisse le
 * reprendre avant l'envoi suivant.
 */
async function send(socket, target, build) {
  return serialize(async () => {
    const mem = checkMemory();
    if (!mem.ok) return { ok: false, refused: true, error: mem.reason };

    let message = null;
    try {
      message = await build();
    } catch (e) {
      return { ok: false, error: String(e?.message || e) };
    }

    const verdict = inspectMessage(message);
    if (!verdict.ok) {
      message = null; // libère tout de suite, avant l'envoi suivant
      console.log(`[guard] envoi refusé vers ${target} : ${verdict.reason}`);
      return { ok: false, refused: true, error: verdict.reason };
    }

    try {
      await socket.relayMessage(target, message.message, { messageId: message.key.id });
      return { ok: true, id: message.key.id, bytes: verdict.bytes };
    } catch (e) {
      // Ici c'est WhatsApp qui refuse : on ne maquille pas la raison.
      console.log(`[guard] relay refusé vers ${target} : ${e?.message || e}`);
      return { ok: false, error: String(e?.message || e) };
    } finally {
      message = null;
    }
  });
}

function stats() {
  return {
    containerMb: CONTAINER_MB,
    maxPayloadMb: MAX_PAYLOAD_MB,
    maxRssMb: MAX_RSS_MB,
    rssMb: rssMb(),
  };
}

module.exports = {
  send,
  inspectMessage,
  checkMemory,
  estimateBytes,
  stats,
  mb,
  constants: { CONTAINER_MB, MAX_PAYLOAD_MB, MAX_RSS_MB },
};
