# Getting found on Google (Search Console)

Only the site owner can do this: it needs the owner's Google account. Nothing in this repo can submit the site for them. Do it once the pull requests that add `sitemap.xml`, `robots.txt` and the real 404 page are merged and deployed.

## Before you start (check in a browser)

1. `https://<your-site>/sitemap.xml` loads and lists page URLs that start with your real address (not `nowgist.com` if you are still on `*.pages.dev`). If the URLs show the wrong host, fix the `SITE_URL` variable in Cloudflare Pages (see `docs/deploy.md`) and redeploy.
2. `https://<your-site>/robots.txt` loads and contains a `Sitemap:` line with the same host.
3. `https://<your-site>/this-page-does-not-exist/` shows the site's 404 page. In the browser developer tools (Network tab) its status should be 404, not 200.
4. Page source of any subsidy page contains one `<link rel="canonical">` whose host matches the address you are about to register.

## Steps

1. Open Google Search Console and add a property. Choose **URL prefix** and enter the exact address of the site, for example `https://<project>.pages.dev/`. The property must match the host in the canonical links and the sitemap; a different host (for example `www` versus no `www`, or a later custom domain) is a different property.
2. Verify ownership. For a `*.pages.dev` address the usual choices are the HTML-tag method (add the `<meta name="google-site-verification" ...>` tag Google gives you to the `<head>` in `src/layouts/Base.astro`, deploy, then press Verify) or the HTML-file method (put the file Google gives you in `public/`). Ask for the change as a pull request; it contains only the public verification token, which is not a secret.
3. In the property, open Sitemaps, enter `sitemap.xml` and submit. Its status should show Success once Google has read it; the number of discovered pages should be close to the number of URLs in the file (see below).
4. Optionally use URL inspection on the home page and one subsidy page and choose Request indexing. This is a nudge, not a guarantee.

## What to expect and what to check later

- Indexing can take days to weeks. A new site on a shared `*.pages.dev` host may be crawled slowly.
- The Page indexing report lists pages under "Not indexed" with reasons such as "Alternate page with proper canonical tag", "Page with redirect" or "Not found (404)"; these may appear and are not necessarily problems. "Crawled - currently not indexed" means Google has seen the page and not indexed it; Google does not give a reason. Report names and labels in Search Console may change over time.
- The sitemap deliberately leaves out the 404 page, the search page and the personal checker page.
- When you move to a custom domain: set `SITE_URL`, redeploy, add the new domain as a new property, submit its sitemap, and keep the old property to watch the move. The canonical links change with `SITE_URL`.
- After each content batch, compare the sitemap URL count with Google's "Discovered" count.

## Titles and descriptions

Subsidy pages use titles of the form `<common name>｜誰能領、領多少、怎麼申請 | NowGist` and the summary as the description: the whole summary when it is 110 characters or fewer, otherwise cut at the last sentence end, or at a clause boundary with '…' (`src/lib/seo.ts`). The common name per subsidy lives in `SEARCH_NAMES`; a test requires every search name to use only words that appear in that subsidy's own name, summary or agency, with one allowlisted common name (長照服務), so adding a name never adds a claim.
