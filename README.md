<div align="center">

# Dentsu CIA Bot

**V17.84** · Bot WhatsApp multi-appareils

`Node.js` · `Baileys` · `Pairing code` · `Railway ready`

Développé par **NatsuTech's** & **Alva'sDev 🇨🇬**

</div>

---

## Présentation

**Dentsu CIA Bot** est un bot WhatsApp complet, écrit en **Node.js** et propulsé
par **[Baileys](https://github.com/WhiskeySockets/Baileys)**. Il se connecte en
**multi-appareils** avec un simple **code de jumelage**, sans scanner de QR code.

Toutes les commandes vivent dans un seul `switch (command)` dans [`case.js`](case.js) :
aucune couche cachée, ce que tu lis est ce qui s'exécute. Le bot gère les
groupes, les médias, les stickers, les téléchargements, la modération et bien
plus encore.

> ⚠️ Certaines commandes sont lourdes. Utilise un numéro dédié, jamais ton
> numéro personnel.

---

## Ce que le bot sait faire

| Domaine | Détails |
|---|---|
| **Groupes** | administration, anti-lien, anti-suppression, anti-démotion, mentions groupées |
| **Médias** | stickers (image, vidéo, texte), conversions, miniatures, logos |
| **Téléchargements** | audio et vidéo depuis les plateformes courantes |
| **Outils** | photos IA, traductions, informations, utilitaires quotidiens |
| **Connexion** | jumelage par code, multi-sessions, reconnexion automatique |
| **Menu** | en-tête fixe + commandes publiées sur la chaîne officielle |

La liste exacte des commandes est publiée sur la chaîne et s'affiche dans le
menu du bot : elle se met à jour sans redéploiement.

---

## Démarrage

```sh
npm install
npm start
```

Puis, sur l'URL du service :

1. Saisis le numéro WhatsApp **avec l'indicatif pays** (ex. `242…`).
2. Sur le téléphone : **Appareils connectés** → **Connecter un appareil** →
   **Lier avec un numéro de téléphone**.
3. Recopie le code à 8 chiffres affiché sur la page.

Le code est disponible en quelques secondes et s'écrit dans
`DATA_DIR/pairing/pairing.json`, que la page lit automatiquement.

---

## Le menu

Le menu est envoyé en **un seul message** : la photo du bot, l'en-tête, le texte
et deux boutons.

- **L'en-tête est toujours affiché** : nom du bot, version, mode, état et lien
  de la chaîne. Rien ne peut le faire disparaître.
- **Les commandes viennent de la chaîne officielle** : le dernier message texte
  publié devient le corps du menu. Un texte de secours s'affiche si la chaîne
  est vide ou injoignable.
- **📋 ALL MENU** affiche toutes les commandes, **🩸 BUG MENU** seulement la
  section dédiée.

---

## Le fichier des commandes

Toutes les commandes sont regroupées dans [`case.js`](case.js), chargé par
`index.js`. Ce fichier est publié **minifié et obfusqué** : c'est la version
que le bot exécute réellement, pas un extrait de démonstration.

La version lisible n'est pas publiée. Elle reste chez les développeurs, qui
régénèrent `case.js` à chaque mise à jour ; seul le fichier exécutable est
versionné ici.

Pour ajouter une commande, il faut donc passer par l'équipe. Le `switch`
unique et l'export `module.exports = async (rich, m, chatUpdate, store)`
restent la seule structure attendue.

---

## Sessions et sécurité

Aucune session n'est écrite dans le dépôt : une session contient les clés de
l'appareil, elle reste sur le disque du service de déploiement.

| Priorité | Emplacement | Cas |
|---|---|---|
| 1 | `$DATA_DIR` | dès que la variable est définie |
| 2 | `/var/data/dentsu` | disque persistant monté |
| 3 | `<projet>/.data` | repli local, ignoré par Git |

Au démarrage, les sessions sont purgées et le bot redemande un code : il repart
toujours propre, sur la version déployée. Pour conserver la session, définis
`PURGE_SESSION_ON_BOOT=0`.

---

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `PORT` | port HTTP fourni par l'hébergeur |
| `DATA_DIR` | dossier des sessions (ex. `/var/data`) |
| `WHATSAPP_NUMBER` | numéro à jumeler automatiquement au démarrage |
| `PAIR_SECRET` | protège `/api/pair` et `/api/status` |
| `PURGE_SESSION_ON_BOOT` | `0` conserve la session (image Railway), `1` purge |
| `PAYLOAD_MAX_MB` | taille maximale d'un message envoyé (défaut `4`) |
| `PAYLOAD_HEADROOM` | part de la mémoire du conteneur utilisable (défaut `0.7`) |
| `CONTAINER_MEMORY_MB` | force la limite mémoire si cgroup n'est pas lisible |

---

## Déploiement

Le dépôt fournit un `Dockerfile` prêt à l'emploi (Node 20 + ffmpeg) :

```sh
npm ci --omit=dev
node server.js
```

### Railway (recommandé)

`railway.json` et le `Dockerfile` sont prêts : Railway ne demande aucun réglage
de build.

1. **Deploy from GitHub repo** → `alva-natsu242/dentsu-cia-bot`, branche `main`.
2. **Variables** : `OWNER_PASSWORD` (mot de passe de `/owner`, défaut `alvali`),
   `PAIR_SECRET` si tu veux protéger `/api/pair`, `MAX_CONNECTIONS` (défaut 80).
3. **Volume** : monte-le sur `/data`. L'image définit déjà `DATA_DIR=/data` et
   `PURGE_SESSION_ON_BOOT=0`, donc les sessions WhatsApp survivent aux
   redéploiements et le bot redémarre connecté.
4. **Networking** → *Generate domain* pour obtenir l'adresse du site de
   jumelage.

Healthcheck Railway : `GET /healthz` (300 s de marge au premier démarrage).

```sh
./scripts/check-railway.sh https://<ton-service>.up.railway.app
```

Le script vérifie `/healthz`, la page de jumelage et `/owner`, et sort en erreur
si l'un d'eux ne répond pas.

Pour retrouver le comportement Render (re-jumelage à chaque déploiement),
définis `PURGE_SESSION_ON_BOOT=1`.

### Render

New → Web Service → choisis le dépôt, Render détecte le `Dockerfile`. Monte un
disque sur `/var/data` et ajoute `DATA_DIR=/var/data`. Render purge la session à
chaque redémarrage : `PURGE_SESSION_ON_BOOT=1` y est le défaut de l'image, mets
`0` si tu veux la conserver.

Vérification de santé : `GET /healthz`

```json
{ "ok": true, "bot": true, "ready": true, "connected": true }
```

---

## Vérification publique des numéros

`GET /api/check-ban?number=242065141056` répond si un numéro est encore un
compte WhatsApp enregistré (`onWhatsApp`). C'est la seule information que
WhatsApp expose : ni motif de bannissement, ni catégorie, ni date.

Protections : cache de 10 minutes par numéro, 20 appels / 10 minutes / IP.
`CHECK_SECRET` rend le secret obligatoire côté appelant.

---

## Garde-fou d'envoi

Un message trop lourd ne renvoie pas d'erreur : Node alloue, l'encodage proto
déplie tout, le relay ajoute le base64, et le noyau tue le processus (code 137,
aucun log). Les 80 jumelages tombent avec lui.

`lib/payload-guard.js` refuse avant d'en arriver là :

- mémoire déjà au-dessus du seuil de sécurité ;
- message estimé au-delà de `PAYLOAD_MAX_MB` ;
- un seul envoi lourd à la fois, pour que plusieurs appels ne s'additionnent pas.

Le refus est renvoyé sous la forme `{ ok: false, refused: true, error: "..." }` :
la commande répond la raison exacte, et le bot reste en ligne. L'état est visible
dans `GET /healthz` (champ `memory`).

Pour envoyer un message depuis une nouvelle commande, passer par le garde-fou :

```js
const payloadGuard = require("./lib/payload-guard");

const result = await payloadGuard.send(rich, target, () =>
  generateWAMessageFromContent(target, proto.Message.fromObject({ conversation: "..." }),
    { userJid: rich.user.id })
);
if (!result.ok) return reply(`Refusé : ${result.error}`);
```

---

## Structure du projet

```
case.js             toutes les commandes, un seul switch
lib/menu.js         en-tête fixe + commandes lues sur la chaîne
lib/menuButtons.js  photo + deux boutons
lib/paths.js        DATA_DIR, sessions, purge au démarrage
lib/baileys.js      chargement unique de Baileys
pair.js             socket, jumelage, autojoin, reconnexion
server.js           page de jumelage, /healthz, /api/*
public/pairing.html page de jumelage
```

---

## Communauté

| Lien | Description |
|---|---|
| [Chaîne WhatsApp](https://whatsapp.com/channel/0029VayOeIbGufIvDPhi6m1X) | annonces, mises à jour, commandes du menu |
| [Groupe de support](https://chat.whatsapp.com/EdSZ4qo8tcw0vb5N5KG6G6) | entraide, questions, signalements |
| [WhatsApp direct](https://wa.me/242053323191) | contact développeur |

Chaîne technique suivie par le bot : `120363373387302754@newsletter`.

---

## Développeurs

<div align="center">

**NatsuTech's** · **Alva'sDev 🇨🇬**

*Dentsu Project*

</div>

---

## Licence

MIT — voir [LICENSE](LICENSE).

<div align="center">

`𖣘 Made with ❤️ By NatsuTech's`

</div>
