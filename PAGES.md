# Déploiement de la page de jumelage sur Cloudflare Pages

Le bot lui-même ne peut pas tourner sur Cloudflare Pages : Pages ne sert que des
fichiers statiques, alors que le bot garde une connexion WhatsApp ouverte
(Baileys). La répartition est donc :

| Élément | Hébergé sur | Rôle |
| --- | --- | --- |
| Page de jumelage | Cloudflare Pages | affiche le code, les boutons, la session |
| Bot + API `/api/pair`, `/api/status` | Render (`dentsu-kill-bot.onrender.com`) | connexion WhatsApp |

La page est déjà prête dans `public/pairing.html` ; `npm run pages:build` la
copie dans `pages/` et ajoute la réécriture qui envoie `/api/*` vers Render.

## 1. Construire le dossier

```sh
PAIR_API_HOST=dentsu-kill-bot.onrender.com npm run pages:build
```

Cela crée `pages/` avec :

- `index.html` — la page de jumelage ;
- `_redirects` — `/api/* → https://dentsu-kill-bot.onrender.com/api/:splat` (statut 200) ;
- `_headers` — en-têtes de sécurité ;
- `404.html`.

Le proxy 200 garde le navigateur sur le domaine `pages.dev` : pas de CORS, et
le `?secret=` de la page continue de fonctionner.

## 2. Créer le projet Pages

**Sans ligne de commande (le plus simple) :**

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** →
   **Upload assets**.
2. Nom du projet : `dentsu-pairing`.
3. Glisser le dossier `pages/` (ou son ZIP) puis **Deploy**.
4. Le site est en ligne sur `https://dentsu-pairing.pages.dev`.

**Avec Wrangler :**

```sh
npx wrangler login
npm run pages:deploy
```

## 3. Vérifier

- `https://dentsu-pairing.pages.dev/` affiche la console de jumelage.
- `https://dentsu-pairing.pages.dev/api/status?number=242000000000` doit
  répondre du JSON venant de Render (une erreur 404 « Aucun pairing… » est
  normale : c'est Render qui répond).

## 4. Si Render dort

Le plan gratuit de Render met le service en veille. La page affiche alors
« No code after 45s » : ouvrir une fois `https://dentsu-kill-bot.onrender.com/healthz`
réveille le service, puis relancer le jumelage.

## 5. Si le proxy `_redirects` ne suit pas

Certains comptes Pages refusent le proxy. Dans ce cas, la page accepte une
adresse d'API explicite :

```text
https://dentsu-pairing.pages.dev/?api=https://dentsu-kill-bot.onrender.com
```

On peut aussi fixer l'adresse une fois pour toutes dans
`public/pairing.html` :

```html
<meta name="pair-api" content="https://dentsu-kill-bot.onrender.com">
```

Dans ce mode, la page appelle Render en direct : il faut alors autoriser
l'origine Pages côté serveur avec la variable `PAGES_ORIGIN`
(par exemple `PAGES_ORIGIN=https://dentsu-pairing.pages.dev`). `server.js`
répond déjà aux requêtes `OPTIONS` (préflight CORS).

## 6. Mettre à jour la page plus tard

Modifier `public/pairing.html`, puis relancer :

```sh
PAIR_API_HOST=dentsu-kill-bot.onrender.com npm run pages:build
```

et redéployer `pages/` (ou lancer `npm run pages:deploy`). `server.js` sert la
même page : Render et Pages restent identiques.
