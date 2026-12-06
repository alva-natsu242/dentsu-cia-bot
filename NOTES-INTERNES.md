# Notes internes — dentsu-bug-v17

> Fichier de travail, hors README : le README reste la vitrine publique.

## Identité du bot (2026-12-06)

- Nom affiché : `⃟D҇e҇n҇t҇s҇u҇-҇B҇u҇g҇🩸҇⃝♞`
- Version : `V17.0` (`package.json` : `17.0.0`, paquet : `dentsu-bug-v17`)
- Le README n'est jamais modifié par ces changements d'identité.

### Où le nom apparaît

| Fichier | Usage |
|---|---|
| `setting/config.js` | `global.BOT_NAME`, `botName`, `botname`, `footer`, `mess.on`, `packname` |
| `lib/menu.js` | `MENU_BOT_NAME` (en-tête), `BOT_NAME`, `BOT_VERSION` |
| `case.js` | statut, logs console, cartes `externalAdReply`, réponses mode public/privé, exif sticker |
| `index.js` | bannière de connexion |
| `pair.js` | bannière de code de jumelage + confirmation de connexion |
| `public/pairing.html` | titre de la page + sous-titre de version |
| `package.json` / `package-lock.json` | nom et version du paquet |

## Menu et fiches développeurs

- `lib/menu.js` contient `THANKS` (VARNOX TECH, CID ERROR 404, TRASHCORE,
  LIMULE HUNUGERA) avec, pour chacun, `id` (`.credit_varnox`, `.credit_cid`,
  `.credit_trashcore`, `.credit_limule`), `text` exact et `url` de la chaîne.
- Le bouton « ⤵️ THANK TO » ouvre la liste ; chaque ligne porte SON id, donc le
  clic ouvre la fiche de la personne (avant, toutes les lignes renvoyaient
  `.thanks`).
- Chaque fiche part avec le bouton `📢 CHANNEL` (chaîne du bot) et `⤵️ BACK`
  vers la liste.
- `case.js` route `credit_*` avant les sous-menus et accepte aussi le titre
  (« VARNOX TECH ») si le client ne renvoie pas l'id.

## Vérifications

- `npm test` (node --check sur 10 fichiers) passe.
- Rendu contrôlé : en-tête du menu, bannière `index.js`, fiches des 4 noms.
- Alignement des cadres console : recalculé après le changement de nom ; les
  emojis (🩸) comptent pour 2 colonnes.

## Rappel

Le nom du bot se change dans les 7 fichiers ci-dessus ; le README garde son
propre texte.
