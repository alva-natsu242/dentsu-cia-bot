# Image Railway : Node 20 + ffmpeg (stickers, audio, video).
#
# Railway builds this image and injects PORT itself; the healthcheck declared
# in railway.json probes /healthz. No build command to type in the dashboard.
FROM node:20-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg python3 ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

# Moteur YouTube de secours : yt-dlp (version épinglée, cohérente avec
# lib/ytdlp.js). S'il manquait, le module le retéléchargerait dans son cache ;
# @distube/ytdl-core reste le dernier recours.
ARG YTDLP_VERSION=2026.12.06
RUN (curl -fsSL "https://github.com/yt-dlp/yt-dlp/releases/download/${YTDLP_VERSION}/yt-dlp" \
      -o /usr/local/bin/yt-dlp && chmod +x /usr/local/bin/yt-dlp) \
    || echo "yt-dlp non installé à la construction — téléchargé au premier usage"

WORKDIR /app

# .npmrc MUST be copied before installing: it carries legacy-peer-deps=true,
# otherwise @mdsockets/baileys (jimp ^0.16) and the bot's jimp ^1.x fail with
# ERESOLVE and the build stops.
# Toutes les dépendances s'installent en HTTPS (aucune n'utilise git), donc
# `node:20-slim` suffit : inutile d'ajouter git à l'image. `baileys-2026` est
# épinglé sur une archive tar.gz du dépôt GitHub — un build sans git échouait
# avec « spawn git ENOENT » quand il était déclaré en `github:...`.
COPY package.json package-lock.json* .npmrc* ./
RUN npm ci --omit=dev --no-audit --no-fund || npm install --omit=dev --no-audit --no-fund

COPY . .

ENV NODE_ENV=production

# Persistent data (WhatsApp sessions, pairing codes). The Railway volume must be
# mounted at /data; without it the container disk is wiped on each deploy and
# every number has to be paired again.
ENV DATA_DIR=/data
RUN mkdir -p /data/pairing

# Keeping the session is what a volume is for: the bot restarts still linked.
# Set PURGE_SESSION_ON_BOOT=1 to force a fresh pairing on every deploy.
ENV PURGE_SESSION_ON_BOOT=0

# Default port outside Railway; Railway provides its own through $PORT.
ENV PORT=3000
EXPOSE 3000

# Internal check (Railway also probes /healthz on its side).
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD ["node", "-e", "const p=process.env.PORT||3000;require('http').get('http://127.0.0.1:'+p+'/healthz',r=>process.exit(r.statusCode===200?0:1)).on('error',()=>process.exit(1))"]

CMD ["node", "server.js"]
