# Deploying to Cloudflare Pages

The site is static (`npm run build` → `dist/`). Cloudflare Pages builds it from this repo.

## One-time setup (done by the repo owner in the Cloudflare dashboard)

1. Workers & Pages → Create → Pages → Connect to Git → choose `tmwf1475/nowgist`.
2. Production branch: `main`.
3. Build command: `npm run build`. Build output directory: `dist`.
4. Environment variables (Production):
   - `NODE_VERSION` = `22`
   - `SITE_URL` = the final site address, for example `https://<project>.pages.dev` (no trailing slash). It is used for canonical links. Set it once the address is known, then redeploy.
5. Save and deploy. The first build gives a `*.pages.dev` address.

## Daily rebuild

Deadlines and "expired" flags are computed at build time, so the site must be rebuilt every day.

1. In the Pages project: Settings → Builds → Deploy hooks → add a hook for `main`. Copy its URL.
2. In GitHub: repo Settings → Secrets and variables → Actions → New repository secret named `CF_PAGES_DEPLOY_HOOK`, value = the hook URL. Never commit this URL.
3. `.github/workflows/rebuild.yml` calls the hook daily at 00:10 Taiwan time. Run it once by hand (Actions → Daily rebuild → Run workflow) to check.

## Custom domain later

Pages project → Custom domains. Then change `SITE_URL` and redeploy.
