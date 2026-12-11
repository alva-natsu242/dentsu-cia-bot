/*
 * Secours YouTube : yt-dlp.
 *
 * @distube/ytdl-core se fait bloquer de plus en plus souvent par YouTube
 * (« No such format found », 403). yt-dlp reste à jour et sait extraire les
 * formats DASH + fusionner avec ffmpeg, déjà présent dans l'image Railway.
 *
 * Le binaire n'est PAS dans le dépôt : on cherche une copie locale (cache,
 * /data/tools, /usr/local/bin) et, si elle manque, on télécharge la version
 * épinglée dans le cache utilisateur. Un workspace restauré retrouve donc
 * l'outil tout seul.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFile } = require("child_process");
const axios = require("axios");

const YTDLP_VERSION = "2026.12.06";
const YTDLP_URL = `https://github.com/yt-dlp/yt-dlp/releases/download/${YTDLP_VERSION}/yt-dlp`;

let cachedBinary = null;
let downloading = null;

function candidatePaths() {
  return [
    process.env.YTDLP_PATH,
    path.join(os.homedir(), ".cache", "freecode-deps", "yt-dlp", "yt-dlp"),
    "/data/tools/yt-dlp",
    "/usr/local/bin/yt-dlp",
    "/usr/bin/yt-dlp",
  ].filter(Boolean);
}

function candidateFfmpeg() {
  return [
    process.env.FFMPEG_PATH,
    "/usr/bin/ffmpeg",
    "/usr/local/bin/ffmpeg",
    path.join(__dirname, "..", "node_modules", "ffmpeg-static", "ffmpeg"),
  ].filter((p) => p && fs.existsSync(p));
}

async function downloadBinary(target) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  console.log(`[yt-dlp] téléchargement ${YTDLP_VERSION}…`);
  const res = await axios.get(YTDLP_URL, {
    responseType: "arraybuffer",
    timeout: 120000,
    maxContentLength: 80 * 1024 * 1024,
    headers: { "User-Agent": "DentsuMiniBot/1.0" },
  });
  fs.writeFileSync(target, Buffer.from(res.data));
  fs.chmodSync(target, 0o755);
  console.log(`[yt-dlp] installé (${Math.round(res.data.byteLength / 1024)} Ko)`);
  return target;
}

/** Chemin du binaire, téléchargé au besoin. `null` si indisponible. */
async function binaryPath() {
  if (cachedBinary && fs.existsSync(cachedBinary)) return cachedBinary;
  for (const candidate of candidatePaths()) {
    if (fs.existsSync(candidate)) {
      cachedBinary = candidate;
      return candidate;
    }
  }
  if (!downloading) {
    const target = candidatePaths()[1];
    downloading = downloadBinary(target)
      .then((file) => {
        cachedBinary = file;
        return file;
      })
      .catch((error) => {
        console.log(`[yt-dlp] installation impossible : ${error?.message || error}`);
        return null;
      })
      .finally(() => {
        downloading = null;
      });
  }
  return downloading;
}

function run(binary, args, timeout) {
  return new Promise((resolve, reject) => {
    execFile(binary, args, { timeout, maxBuffer: 16 * 1024 * 1024 }, (error, stdout, stderr) => {
      if (error) {
        const detail = String(stderr || stdout || error.message || "").trim().split("\n").slice(-3).join(" ");
        reject(new Error(detail || error.message));
        return;
      }
      resolve(String(stdout || ""));
    });
  });
}

function firstFile(dir) {
  const files = fs
    .readdirSync(dir)
    .filter((name) => !name.endsWith(".part") && !name.endsWith(".ytdl"))
    .map((name) => path.join(dir, name));
  if (!files.length) return null;
  files.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
  return files[0];
}

/**
 * Télécharge un média YouTube en mémoire.
 * `kind` : "audio" (m4a) ou "video" (mp4 ≤ 720p).
 * `input` : URL YouTube, ou `ytsearch1:titre` pour une recherche.
 */
async function download(input, kind = "audio", { timeout = 180000 } = {}) {
  const binary = await binaryPath();
  if (!binary) throw new Error("yt-dlp unavailable");

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dentsu-yt-"));
  const args = [
    "--no-playlist",
    "--no-progress",
    "--no-warnings",
    "--no-cache-dir",
    "--socket-timeout", "20",
    "--retries", "3",
    "-o", path.join(dir, "media.%(ext)s"),
    "--no-simulate",
    "-O", "%(title)s",
  ];
  const ffmpeg = candidateFfmpeg()[0];
  if (ffmpeg) args.push("--ffmpeg-location", ffmpeg);

  if (kind === "video") {
    args.push(
      "-f", "bv*[height<=720][ext=mp4]+ba[ext=m4a]/b[height<=720][ext=mp4]/bv*[height<=720]+ba/b[height<=720]/b",
      "--merge-output-format", "mp4",
    );
  } else {
    args.push("-f", "bestaudio[ext=m4a]/bestaudio[ext=mp3]/bestaudio/best");
  }
  args.push(String(input));

  try {
    let stdout;
    try {
      stdout = await run(binary, args, timeout);
    } catch (error) {
      // YouTube renvoie parfois un 403 isolé : une seule nouvelle tentative.
      if (!/403|429|fragment|timed out/i.test(String(error.message))) throw error;
      console.log(`[yt-dlp] nouvelle tentative après : ${error.message.slice(0, 80)}`);
      stdout = await run(binary, args, timeout);
    }
    const file = firstFile(dir);
    if (!file) throw new Error("yt-dlp produced no file");
    const buffer = fs.readFileSync(file);
    if (!buffer.length) throw new Error("yt-dlp produced an empty file");
    const title = String(stdout || "").trim().split("\n")[0].slice(0, 120);
    return { buffer, ext: path.extname(file).slice(1).toLowerCase(), title };
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
  }
}

/** true si un binaire est déjà présent (sans réseau). */
function available() {
  return candidatePaths().some((candidate) => fs.existsSync(candidate));
}

module.exports = { download, available, binaryPath, YTDLP_VERSION };
