# AdSense readiness: consolidate and deepen Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Every article on the site is merged with its near-duplicates and deep enough to be useful on its own, so the site can pass AdSense review.

**Architecture:** A repeatable merge script (kept in the scratchpad) combines guide JSON, English text and diagrams from a merge map, and writes 301 redirects for live URLs that disappear. Deepening then adds worked examples, steps, mistakes and questions from official sources.

**Tech Stack:** Astro, zod schema in src/lib/guide-schema.ts, Cloudflare Pages `_redirects`.

## Global Constraints
- Never invent a number, date or rule. Every new claim cites an official source with a verbatim quote.
- Never claim human review or official status that does not exist.
- Every removed URL that is live on origin/main gets a zh and en 301.
- zh and en change together. `npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist` pass before each push.
- No merge of the PR without the owner's say.

## Tasks
- [x] 1. Site pages: fuller About with a contact section, plain-text email that Cloudflare does not hide, footer "Contact us" link, privacy policy describing AdSense cookies and opt-out, shorter disclaimers.
- [x] 2. Merge near-duplicate articles (about 206 to about 100); redirects, journeys, popular lists and tests updated.
- [ ] 3. Deepen life guides that are still under 700 Chinese characters.
- [ ] 4. Deepen travel guides that are still under 700 Chinese characters.
- [ ] 5. Full checks, browser look at key pages, PR. Report what is still thin.

## Status after the first pass (2026-12-16)
- Tasks 1 and 2 done. 206 articles are now 77.
- Tasks 3 and 4 partly done: 17 articles deepened; 31 are still under 600 Chinese characters (median 644, 7 at 1,000 or more).
- Task 5: validate, test, typecheck, build and smoke pass; redirects have no chains or missing targets. No browser check (libgbm missing on this machine). Nobody has proofread the articles.
- Next: deepen the remaining short ones (entry-visa and Japan payment pages need their official sites fetched again).
