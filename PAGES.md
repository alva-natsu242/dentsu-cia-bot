# Déploiement de la page de jumelage sur Cloudflare Pages

Le bot lui-même ne peut pas tourner sur Cloudflare Pages : Pages ne sert que des
fichiers statiques, alors que le bot garde une connexion WhatsApp ouverte
(Baileys). La répartition est donc :

| Élément | Hébergé sur | Rôle |
| --- | --- | --- |
| Page de jumelage | Cloudflare Pages | affiche le code, les boutons, la session |
| Bot + API `/api/pair`, `/api/status` | Railway (`dentsu-cia-bot-production.up.railway.app`) | connexion WhatsApp |

La page est déjà prête dans `public/pairing.html` ; `npm run pages:build` la
copie dans `pages/` et ajoute la réécriture qui envoie `/api/*` vers Railway.

## 1. Construire le dossier

```sh
PAIR_API_HOST=dentsu-cia-bot-production.up.railway.app npm run pages:build
```

Cela crée `pages/` avec :

- `index.html` — la page de jumelage ;
- `_redirects` — `/api/* → https://dentsu-cia-bot-production.up.railway.app/api/:splat` (statut 200) ;
- `_headers` — en-têtes de sécurité ;
- `404.html`.

Le proxy 200 garde le navigateur sur le domaine `pages.dev` : pas de CORS, et
le `?secret=` de la page continue de fonctionner.

## 2. Créer le projet Pages

### A. Dépôt connecté à Cloudflare (Git) — configuration à vérifier

Cloudflare déploie une copie du dépôt : il faut donc que la page soit à un
endroit qu'il sert. Le dépôt contient déjà `index.html`, `404.html`,
`_redirects`, `_headers`, `pairing/` et `.assetsignore` générés.

Dans **Settings → Build & deployments** :

| Réglage | Valeur |
| --- | --- |
| Framework preset | `None` |
| Build command | *(vide)* |
| Build output directory | `/` (racine) |

Sans build command, Cloudflare publie la racine telle quelle : `/` sert
`index.html`, et `.assetsignore` limite les fichiers publics à ceux-là (le code
du bot n'est pas exposé).

> Si Cloudflare avait un build command `npm run pages:build`, c'est aussi
> correct : le script régénère `pages/` **et** les fichiers de la racine.

Après modification, **Deployments → Retry deployment** (ou un nouveau commit).
Le site répond alors sur `https://<projet>.pages.dev/`.

### B. Upload direct (sans Git)

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Upload assets**.
2. Nom du projet : `dentsu-pairing`.
3. Glisser le dossier `pages/` (ou son ZIP) puis **Deploy**.

### C. Wrangler

```sh
npx wrangler login
npm run pages:deploy
```

## 3. Le lien répond 404 ?

C'est le symptôme d'un déploiement de la racine **sans** `index.html` à la
racine. Vérifier :

- `https://<projet>.pages.dev/public/pairing` fonctionne mais `/` renvoie 404
  → la page existe, il manque juste l'index racine : appliquer la config A.
- `/` renvoie 404 et `/public/pairing` aussi → le déploiement n'a pas abouti
  (onglet Deployments : build en échec ou aucun fichier).

## 4. Vérifier

- `https://dentsu-pairing.pages.dev/` affiche la console de jumelage.
- `https://dentsu-pairing.pages.dev/api/status?number=242000000000` doit
  répondre du JSON venant de Railway (une erreur 404 « Aucun pairing… » est
  normale : c'est Railway qui répond).

## 5. Si le service ne répond pas

Railway ne met pas le service en veille, mais un déploiement en cours ou un
conteneur qui redémarre laisse la page sans réponse (« No code after 45s »).
Ouvrir une fois `https://dentsu-cia-bot-production.up.railway.app/healthz` :
si le JSON `{"ok":true}` revient, relancer le jumelage ; sinon vérifier les logs
du service sur Railway (build, crash au démarrage, volume manquant).

## 6. Si le proxy `_redirects` ne suit pas

Certains comptes Pages refusent le proxy. Dans ce cas, la page accepte une
adresse d'API explicite :

```text
https://dentsu-pairing.pages.dev/?api=https://dentsu-cia-bot-production.up.railway.app
```

On peut aussi fixer l'adresse une fois pour toutes dans
`public/pairing.html` :

```html
<meta name="pair-api" content="https://dentsu-cia-bot-production.up.railway.app">
```

Dans ce mode, la page appelle Railway en direct : il faut alors autoriser
l'origine Pages côté serveur avec la variable `PAGES_ORIGIN`
(par exemple `PAGES_ORIGIN=https://dentsu-pairing.pages.dev`). `server.js`
répond déjà aux requêtes `OPTIONS` (préflight CORS).

## 7. Mettre à jour la page plus tard

Modifier `public/pairing.html`, puis relancer :

```sh
PAIR_API_HOST=dentsu-cia-bot-production.up.railway.app npm run pages:build
```

et redéployer `pages/` (ou lancer `npm run pages:deploy`). `server.js` sert la
même page : Railway et Pages restent identiques.
