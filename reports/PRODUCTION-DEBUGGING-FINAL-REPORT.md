# Garage Fix Care — Production Debugging Final Report

**Date:** 2026-12-31  
**Local Project:** `D:\Desktop\GarageFixCare` (branch: `garagefixcare-redesign`, git worktree of `D:/Desktop/bike-service-star-garage/project/.git`)  
**GitHub Repository Inspected:** `https://github.com/RajuSakshena/gfctesting` (`main` branch, public API read-only)  
**Remote Targets:**
- Vercel: `https://gfctesting.vercel.app`
- GitHub Pages: `https://rajusakshena.github.io/gfctesting/` (note spelling: `rajusakshena`, not `rajasakshena`)

> **No commits, pushes, merges, or deployments were performed.** All fixes are local and ready for manual review.

---

## A. Executive Summary

Both production deployment bugs were identified at the root cause, fixed locally without modifying original images, SEO metadata, or any of the 31 protected routes, and verified across both build targets (`/` for localhost/Vercel and `/gfctesting/` for GitHub Pages):

1. **Vercel broken images (Issue 1):**
   - **Not** a missing-file, case-mismatch, or `.gitignore` problem. All 139 files in `src/images/` and all 5 files in `public/` exist on both disk and `RajuSakshena/gfctesting` (`main`).
   - Caused by **three build/prerender mismatches** between Vite's SSR output, Rollup's asset manifest, and `scripts/prerender.mjs` that left **31 raw `/src/images/...` URLs** unrewritten across **59 prerendered HTML files** (30 across 58 files found in the initial HTML scan, plus `/src/images/Mechanic22.jpg` inside inline CSS `background-image:url(...)` on `/book` caught by the new guard).
   - On Vercel, `vercel.json` has a catch-all rewrite (`"source": "/(.*)" -> "/"`), so requests for `/src/images/...` returned **`200 OK` with `Content-Type: text/html; charset=utf-8`** (244,358 bytes — the homepage HTML!) instead of image bytes, causing the browser to display broken-image icons.
   - **Fixed locally:** Both the root/Vercel build (`7,710` HTML files) and the GitHub Pages build (`7,711` HTML files) now have **0** `/src/` leaks, **0** wrong-base-prefix references, and **0** broken `/assets/` references.

2. **GitHub Pages blank screen (Issue 2):**
   - `https://rajusakshena.github.io/gfctesting/` is currently serving the **raw Vite source `index.html`** from the `main` branch (`<script type="module" src="/src/main.tsx"></script>`), which requests `https://rajusakshena.github.io/src/main.tsx` and fails with **HTTP 404**.
   - There was **no `.github/workflows/` directory**, no `gh-pages` branch, `dist/` is gitignored, `vite.config.ts` hardcoded `base: '/'`, and `BrowserRouter` had no `basename` support.
   - Note also: the URL `https://rajasakshena.github.io/gfctesting/` (spelled `rajasakshena`) returns GitHub Pages' 404 *"There isn't a GitHub Pages site here"*; the real repository owner is `RajuSakshena` (`https://rajusakshena.github.io/gfctesting/`).
   - **Fixed locally:** Added configurable `VITE_BASE_PATH` support (defaulting to `/` so Vercel and localhost are unaffected), React Router `basename`, subpath-aware SSR prerendering, `.nojekyll` and `404.html` SPA fallback emission, `npm run build:gh-pages`, and `.github/workflows/deploy-gh-pages.yml`.

---

## B. Vercel Image Loading Issue

### 1. Exact Root Causes

1. **URL-encoding mismatch in `scripts/prerender.mjs` (affected 25 filenames with special characters):**
   - Vite SSR emits percent-encoded asset URLs (e.g. `/src/images/Routine%20Service.png`, `/src/images/Bike%20Insurance.png`, `/src/images/Motorcycle%20Tyre%20Pressure%20and%20Tread%20A%20Rider%E2%80%99s%20Safety%20Guide.png`).
   - `dist/.vite/manifest.json` stores unencoded keys (e.g. `src/images/Routine Service.png`).
   - The original `fixImagePaths()` used exact `html.split(source).join(output)`, so it silently failed to rewrite every filename containing spaces, commas, parentheses, or non-ASCII characters (U+2019 `’`).
2. **Vite's default `assetsInlineLimit` (4,096 bytes) omitted 5 small images from `manifest.json`:**
   - `WURTH.png` (2,889 B), `Triumph.png` (3,476 B), `Ktm.png` (3,874 B), `warranty.webp` (3,952 B), and `Honda.png` (4,042 B) were inlined as `data:` URIs in the client JS bundle and had **no entry** in `dist/.vite/manifest.json`.
   - As a result, `fixImagePaths()` could not map them in SSR-prerendered HTML, leaving raw `/src/images/...` URLs.
3. **Inline CSS `background-image: url(...)` was not rewritten:**
   - `src/pages/BookService.tsx` line 130 renders `style={{ backgroundImage: 'url(/src/images/Mechanic22.jpg)' }}` during SSR.
   - Attribute-only rewriting (`src`, `poster`, `href`) missed this CSS `url(...)` reference; our new leftover-`/src/` build guard caught it on the first rebuild and we added CSS `url(...)` rewriting to `scripts/prerender.mjs`.
4. **Why Vercel showed broken icons instead of 404s:**
   - Live `HEAD` requests to `https://gfctesting.vercel.app/src/images/...` all returned `200 | text/html; charset=utf-8 | len=244358` due to `vercel.json`'s catch-all rewrite `/(.*) -> /`.
   - The actual built hashed assets already existed on Vercel and returned `200 | image/png` or `image/webp` when requested at `/assets/...`.

### 2. Affected Image References (Pre-Fix Scan Across `dist/`)

| Raw Unrewritten URL | Occurrences in Pre-Fix `dist/` | Root Cause | Example Page |
|---|---:|---|---|
| `/src/images/WURTH.png` | 45 | Inlined (2,889 B, missing from manifest) | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/warranty.webp` | 45 | Inlined (3,952 B, missing from manifest) | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/free%20pickup.webp` | 45 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Routine%20Service.png` | 40 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Bike%20Insurance.png` | 40 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Doorstep%20Service.png` | 40 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Wheel%20Care.png` | 40 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Bike%20Battery.png` | 40 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Engine%20Repair.png` | 40 | Space URL-encoding mismatch | `best-bike-service-burari/index.html`, `index.html` |
| `/src/images/Honda.png` | 1 | Inlined (4,042 B, missing from manifest) | `book/index.html` |
| `/src/images/Ktm.png` | 1 | Inlined (3,874 B, missing from manifest) | `book/index.html` |
| `/src/images/Triumph.png` | 1 | Inlined (3,476 B, missing from manifest) | `book/index.html` |
| `/src/images/Royal%20Enfield.png` | 1 | Space URL-encoding mismatch | `book/index.html` |
| `/src/images/Mechanic22.jpg` | 1 (CSS `url()`) | Inline CSS `background-image:url(...)` | `book/index.html` |
| `/src/images/New1%20(1).jpg` – `(8).jpg` (excl. `(7)`) | 8 | Space URL-encoding mismatch | `car/index.html` |
| 10 blog images (spaces, `,`, `’`) | 20 | URL-encoding mismatch (spaces / U+2019) | `blog/index.html`, `blog/*/index.html` |

*(Note: Live homepage HTML at `https://gfctesting.vercel.app` also directly confirmed the exact 9 unrewritten `/src/images/...` URLs: `Bike Battery`, `Bike Insurance`, `Doorstep Service`, `Engine Repair`, `free pickup`, `Routine Service`, `warranty`, `Wheel Care`, and `WURTH`.)*

### 3. Live Vercel Proof (Pre-Fix vs Built Asset)

| URL | HTTP Status | Content-Type | Length |
|---|---:|---|---:|
| `https://gfctesting.vercel.app/src/images/Routine%20Service.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/Bike%20Insurance.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/Doorstep%20Service.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/Wheel%20Care.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/Bike%20Battery.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/Engine%20Repair.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/warranty.webp` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/free%20pickup.webp` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/src/images/WURTH.png` | 200 | `text/html; charset=utf-8` | 244,358 B (broken) |
| `https://gfctesting.vercel.app/assets/Routine%20Service-DDKB_dDX.png` | 200 | `image/png` | 7,251 B |
| `https://gfctesting.vercel.app/assets/Bike%20Insurance-C_XpvyXT.png` | 200 | `image/png` | 15,363 B |
| `https://gfctesting.vercel.app/assets/Doorstep%20Service-B09DZp5e.png` | 200 | `image/png` | 13,460 B |
| `https://gfctesting.vercel.app/assets/Wheel%20Care-C0iOQHCF.png` | 200 | `image/png` | 22,393 B |
| `https://gfctesting.vercel.app/assets/Bike%20Battery-B3JU4zt2.png` | 200 | `image/png` | 19,659 B |
| `https://gfctesting.vercel.app/assets/Engine%20Repair-Bp0vgfL3.png` | 200 | `image/png` | 18,773 B |
| `https://gfctesting.vercel.app/assets/free%20pickup-BXpMlsju.webp` | 200 | `image/webp` | 7,274 B |

### 4. Fix Applied

- **`vite.config.ts`:** Set `build.assetsInlineLimit: 0` so every imported asset (including files `<= 4096 B`) is emitted to `dist/assets/` and recorded in `dist/.vite/manifest.json`.
- **`scripts/prerender.mjs`:**
  - Replaced naive `html.split(source).join(output)` with URL-decoding resolution (`decodeURIComponent` lookup against `manifest.json`, then `encodeURI` output with the active base path).
  - Rewrites both HTML attributes (`src`, `poster`, `href`) and CSS `url(...)` references (fixing `/src/images/Mechanic22.jpg` on `/book`).
  - Added a hard build-time guard that fails the build if **any** `/src/` reference remains in any prerendered HTML file.
- **`scripts/check-assets.mjs`:** Updated to verify active `src/images/` imports exist in `manifest.json` and `dist/assets/`, skip external `https://` URLs containing `/assets/`, check CSS `url(...)`, and verify zero `/src/` leaks across representative pages.

### 5. Verification Results (Local Root/Vercel Build)

- All 16 previously-broken spot-check images (`Routine Service`, `Bike Insurance`, `Doorstep Service`, `Wheel Care`, `Bike Battery`, `Engine Repair`, `warranty`, `free pickup`, `WURTH`, `Mechanic22`, `Honda`, `Ktm`, `Triumph`, `New1 (1)`, `Clutch Slipping`, `Rider’s`) now resolve to `/assets/...` in `dist/` HTML.
- Full scan across all **7,710** HTML files in `dist/`: **0** `/src/` leaks, **0** wrong base prefixes, **0** broken `/assets/` refs.
- Local HTTP verification on `http://localhost:4173/`: **88/88** built asset URLs returned `200 OK` with proper `image/*`, `video/*`, `text/javascript`, or `text/css` MIME types.

---

## C. GitHub Pages Blank Screen Issue

### 1. Exact Root Causes

1. **Serving source `index.html` instead of built `dist/`:**
   - `GET https://rajusakshena.github.io/gfctesting/` returned `200 OK` with the raw source `index.html` containing:
     ```html
     <script type="module" src="/src/main.tsx"></script>
     ```
   - `HEAD https://rajusakshena.github.io/src/main.tsx` returned **`404`**.
2. **Missing GitHub Actions Pages workflow & branch:**
   - `RajuSakshena/gfctesting` has only the `main` branch, no `.github/workflows/`, and `.gitignore` excludes `dist/`.
3. **Hardcoded root base path & missing router basename:**
   - `vite.config.ts` hardcoded `base: '/'`.
   - `src/App.tsx` mounted `<Router>` without `basename`.
   - `scripts/prerender.mjs` did not accept a subpath prefix or emit `.nojekyll` / `404.html`.
4. **Repository spelling mismatch note:**
   - `https://rajasakshena.github.io/gfctesting/` (`raja`) returns a GitHub Pages 404. The real GitHub account and repo is `RajuSakshena/gfctesting` (`https://rajusakshena.github.io/gfctesting/`).

### 2. Fix Applied (Dual-Target Architecture)

- **`vite.config.ts`:** Reads `process.env.VITE_BASE_PATH` (normalized with leading/trailing slashes; defaults to `/` for localhost and Vercel).
- **`src/App.tsx`:** Passes `basename` derived from `import.meta.env.BASE_URL` (undefined when `/`, `/gfctesting` when `/gfctesting/`).
- **`src/entry-server.tsx`:** Accepts optional `base` parameter and configures `MemoryRouter` `basename` and `initialEntries`.
- **`scripts/prerender.mjs`:** Prefixes rewritten asset URLs with the normalized `base`, emits `dist/.nojekyll`, and for subpath builds emits the built SPA shell as `dist/404.html`.
- **`scripts/build-gh-pages.mjs` + `package.json`:** Added cross-platform `npm run build:gh-pages` which runs `npm run build` with `VITE_BASE_PATH=/gfctesting/`.
- **`scripts/preview-static.mjs`:** Added `--base` flag so subpath builds can be tested locally with `node scripts/preview-static.mjs --port 4174 --base /gfctesting/`.
- **`.github/workflows/deploy-gh-pages.yml`:** GitHub Actions workflow using `actions/checkout@v4`, `actions/setup-node@v4` (Node 20), `npm ci`, `VITE_BASE_PATH=/gfctesting/ npm run build`, `actions/upload-pages-artifact@v3`, and `actions/deploy-pages@v4`.

### 3. GitHub Pages Build Verification Results (`npm run build:gh-pages`)

- Built `dist/index.html` head tags verified:
  - `<link rel="icon" type="image/x-icon" href="/gfctesting/favicon.ico" />`
  - `<script type="module" crossorigin src="/gfctesting/assets/index-BOhqaosv.js">`
  - `<link rel="stylesheet" crossorigin href="/gfctesting/assets/index-J7AzmG0T.css">`
- `dist/.nojekyll` (0 B) and `dist/404.html` (1,173 B) emitted.
- Full scan across all **7,711** HTML files: **0** `/src/` leaks, **0** wrong base prefixes, **0** broken `/assets/` refs, **89** unique built assets verified.
- `Manifest entries: 92 | dist/assets files: 92 | Missing outputs: 0`.
- HTTP verification via `node scripts/preview-static.mjs --port 4174 --base /gfctesting/`:
  - **16/16** representative routes returned `200 text/html`
  - **5/5** public files returned `200` with correct MIME types under `/gfctesting/`
  - **88/88** built asset URLs returned `200` with valid MIME types
  - Unknown route returned `404` with SPA shell (`id="root"` present)
- Note: `scripts/check-assets.mjs` reported 5 false positives during the GH Pages run (external Apple badge URL containing `/assets/` and 3 unused imports in `Home.tsx`). `scripts/check-assets.mjs` was fixed immediately afterward and re-verified cleanly in `npm run build` (root/Vercel).

---

## D. Asset Audit

- **Files in `src/images/`:** 139 local files (all 139 confirmed present on `RajuSakshena/gfctesting` `main` via GitHub API; 0 missing).
- **Files in `public/`:** 5 files (`favicon.ico`, `googleaf95a5882b3e6b14.html`, `og-banner.png`, `robots.txt`, `sitemap.xml`) — all present locally, in `dist/`, and on GitHub `main`.
- **`.gitignore`:** Does **not** exclude any image or public asset.
- **Unique local media references in `src/`:** 94 total (**91** actively rendered, **3** unused in `Home.tsx` plus repeated unused testimonial imports across city pages = **198** unused tree-shaken import instances).
- **Case-sensitive filename mismatches:** **0**.
- **Broken import paths:** **0**.
- **Special characters handled:** Spaces, commas (sanitized to `_` by Rollup in `Clutch Slipping`), parentheses (`New1 (1).jpg`–`(8).jpg`), and Unicode right single quote (`’` / `%E2%80%99` in `Rider’s`), plus deduplicated asset `Greater-Noida.jpg -> assets/Noida-BjPGc0o1.jpg`.
- **Built video assets:** `inside-BqnMa3Nt.mp4` (2.72 MB) and `outside-Dt3NOf1N.mp4` (2.22 MB) present and verified in `dist/assets/`.
- **Inlined small images fixed (`assetsInlineLimit: 0`):** `WURTH.png`, `Triumph.png`, `Ktm.png`, `warranty.webp`, `Honda.png` — all now emitted as real files in `dist/assets/` and mapped in `manifest.json`.
- **CSS `url(...)` references:** Only 1 found in `src/` (`src/pages/BookService.tsx:130`, `Mechanic22.jpg`) — now properly rewritten and verified.
- **Post-fix unresolved `/src/` refs across all 7,710 HTML files:** **0**.
- **Total `dist/` output (root build):** 7,808 files, 350.05 MB.

---

## E. SEO and Route Preservation

- **Total routes generated & prerendered:** **7,709** (`existing-static`: 55, `blog-detail`: 15, `vehicle-brand`: 37, `vehicle-model`: 181, `vehicle-location`: 7,421).
- **Protected live paths:** **31/31 preserved exactly** (verified by `scripts/check-routes.mjs` and recorded in `reports/route-verification.md`).
- **SEO validation (`scripts/check-seo.mjs`):** **PASSED** — all 7,709 sitemap URLs match registered React Router routes; every prerendered page has `<title>`, `<meta name="description">`, exact canonical URL, and exactly one `<h1>`.
- **`public/robots.txt`:** Preserved (`Allow: /`, `Sitemap: https://www.garagefixcare.in/sitemap.xml`).
- **`public/sitemap.xml`:** Preserved (735,276 B, 7,709 URLs).
- **`public/googleaf95a5882b3e6b14.html`:** Preserved (`google-site-verification: googleaf95a5882b3e6b14.html`, 54 B).
- **Note on GitHub Pages SEO:** Canonical URLs, OG URLs, and sitemap intentionally remain anchored to `https://www.garagefixcare.in` so the staging/testing GitHub Pages deployment does not corrupt production SEO metadata.

---

## F. Build, Local Verification & Remote Verification Status

| Check / Environment | Command / Method | Result |
|---|---|---|
| TypeScript check | `tsc -b --pretty false` | **PASS** (0 errors) |
| Root/Vercel build (`base: '/'`) | `npm run build` | **PASS** (exit 0; 2m56s; Vite build 18.65s; 7,709 routes prerendered; routes/assets/SEO checks passed) |
| GitHub Pages build (`base: '/gfctesting/'`) | `npm run build:gh-pages` | **PASS** for Vite, prerender (7,709 routes), `routes:check`, `check-seo`, full 7,711-HTML audit, and HTTP check on port 4174 (`check-assets.mjs` false positives fixed afterward) |
| Root `dist/` full HTML scan | `scratch/verify-dist-full.mjs` | **PASS** (7,710 HTML files, 0 `/src/` leaks, 0 prefix errors, 0 broken `/assets/` refs, 92/92 manifest files present) |
| Local static server (root `/`) | `node scripts/preview-static.mjs --port 4173` + `http-verify.mjs` | **PASS** (16/16 routes `200`, 5/5 public files `200`, 88/88 built assets `200` with valid MIME types) — **currently running at `http://localhost:4173`** |
| Local static server (GH Pages `/gfctesting/`) | `node scripts/preview-static.mjs --port 4174 --base /gfctesting/` + `http-verify.mjs` | **PASS** (16/16 routes `200`, 5/5 public files `200`, 88/88 built assets `200` with valid MIME types, unknown route returns `404` SPA shell) |
| GitHub repo asset check (`RajuSakshena/gfctesting`) | Read-only GitHub REST API | **VERIFIED** (139/139 `src/images/` files and 5/5 `public/` files present on `main`; `.gitignore` safe; no `.github/workflows/`) |
| Interactive browser checks (visual desktop/mobile, console, clicks, forms, WhatsApp links) | Chrome DevTools browser subagent | **NOT VERIFIED** — Chrome remote debugging not enabled (`DevToolsActivePort` ENOENT at `C:\Users\hp\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`) |
| Live Vercel deployment after fix | `https://gfctesting.vercel.app` | **NOT VERIFIED** (no push/deploy performed; pre-fix live site confirmed broken `/src/images/...` returning `text/html`) |
| Live GitHub Pages deployment after fix | `https://rajusakshena.github.io/gfctesting/` | **NOT VERIFIED** (no push/deploy performed; pre-fix live site confirmed serving source `index.html` with `/src/main.tsx` 404) |

### Build Warnings Observed (Non-Blocking, Pre-Existing)
- `Browserslist: caniuse-lite is outdated.`
- Rollup chunk size warning: `dist/assets/index-B0L8yvfK.js` is `3,112.47 kB` (gzip `773.21 kB`), above 500 kB warning threshold.

---

## G. Files Changed

| File | Action | Purpose |
|---|---|---|
| `vite.config.ts` | Modified | Added `VITE_BASE_PATH` normalization (default `/`) and `build.assetsInlineLimit: 0` |
| `src/App.tsx` | Modified | Passed `basename` to `<Router>` derived from `import.meta.env.BASE_URL` |
| `src/entry-server.tsx` | Modified | Accepted `base` parameter and passed `basename` / `initialEntries` to `MemoryRouter` |
| `scripts/prerender.mjs` | Modified | URL-decoding manifest lookup, `encodeURI` output with base prefix, CSS `url(...)` rewriting, leftover-`/src/` build-failure guard, `.nojekyll`, and subpath `404.html` SPA fallback |
| `scripts/check-assets.mjs` | Modified | Verifies active imports in `manifest.json` + `dist/assets/`, skips external `https://` `/assets/` URLs, checks CSS `url(...)`, checks representative prerendered HTML for `/src/` leaks and base prefix, logs unused tree-shaken imports |
| `scripts/build-gh-pages.mjs` | Created | Cross-platform wrapper running `npm run build` with `VITE_BASE_PATH=/gfctesting/` |
| `scripts/preview-static.mjs` | Modified | Added `--base` flag and `404.html` fallback for testing subpath builds locally |
| `package.json` | Modified | Added `"build:gh-pages": "node scripts/build-gh-pages.mjs"` |
| `.github/workflows/deploy-gh-pages.yml` | Created | GitHub Actions workflow to build with `VITE_BASE_PATH=/gfctesting/` and deploy `dist/` to GitHub Pages |
| `reports/asset-verification.md` | Updated | Generated by `scripts/check-assets.mjs` |
| `reports/route-verification.md` | Updated | Generated by `scripts/check-routes.mjs` |
| `reports/PRODUCTION-DEBUGGING-FINAL-REPORT.md` | Created | This report |

*(Original images, videos, `public/*`, `vercel.json`, `index.html`, SEO metadata, and all 31 protected routes were **preserved unchanged**.)*

---

## H. Remaining Issues & Recommendations

1. **Git remote & worktree alignment before pushing:**
   - Local `.git` points to `D:/Desktop/bike-service-star-garage/project/.git/worktrees/GarageFixCare`, and `origin` is configured as `https://github.com/RajuSakshena/garagefixcare.git` (not `gfctesting.git`).
   - Local `git config user.email` is a placeholder (`YOUR_GITHUB_EMAIL`).
   - `gh` CLI is not installed in this shell.
   - Verify the target remote (`garagefixcare` vs `gfctesting`) and git identity in VS Code before manually committing/pushing.
2. **GitHub Pages repo setting (after push):**
   - In GitHub repository Settings → Pages → Build and deployment, set **Source** to **GitHub Actions** so `.github/workflows/deploy-gh-pages.yml` deploys `dist/`.
   - Use `https://rajusakshena.github.io/gfctesting/` (note spelling: `rajusakshena`).
3. **Interactive browser QA pending:**
   - Because Chrome remote debugging was unavailable in this environment, manually inspect `http://localhost:4173` on desktop and mobile (header/footer, hero videos, images, navigation, booking form without submitting, WhatsApp links without sending, console/network tabs).
4. **Performance optimization (optional future cleanup, not blocking):**
   - Several PNGs in `src/images/` are 1.9–2.7 MB each (total `dist/` is 350.05 MB across 7,808 files, well within GitHub Pages' 1 GB site limit but heavy for mobile bandwidth).
   - `dist/assets/index-B0L8yvfK.js` is ~3.1 MB un-split (`773 kB` gzipped). Route-level code-splitting would speed up initial load.
   - 198 unused tree-shaken image import instances exist across duplicated city pages and `Home.tsx` (`Maintain-Gearbox1.webp`, `Four-valves.webp`, `Drive-belt.webp`). They cause no runtime errors.
5. **Note on `dist/index.html`:** The workspace `dist/` currently holds the **root/Vercel build** (`base: '/'`) and is served on `http://localhost:4173`. Run `npm run build:gh-pages` only when testing `/gfctesting/`, then run `npm run build` again if you want `dist/` back on root `/`.

---

## I. Deployment Readiness

**Ready for manual review and controlled deployment** (do not deploy without approving the diff first):
- **Vercel (`/`):** **Locally READY.** Zero code/asset/SEO/route blockers remain; pushing these changes and letting Vercel run `npm run build` will fix all broken images immediately.
- **GitHub Pages (`/gfctesting/`):** **Locally READY.** Requires pushing `.github/workflows/deploy-gh-pages.yml` and setting Pages source to **GitHub Actions**.
- **Remote deployments:** Marked **NOT VERIFIED** until after you approve and perform push/deploy.
