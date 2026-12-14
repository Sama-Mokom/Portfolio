# Vercel Deployment Guide

The active portfolio application is deployed on Vercel at `https://samamokom.dev`
(apex, canonical). `https://www.samamokom.dev` redirects to the apex, and the
deployment's own `https://samamokom.vercel.app` host is 301-redirected to the apex
by `next.config.ts`.

The domain is registered at **Porkbun** and its DNS is hosted there
(nameservers `*.ns.porkbun.com`).

## Build and runtime

Vercel auto-detects the Next.js App Router configuration from `package.json` and `next.config.ts`:

- **Framework Preset:** Next.js
- **Node.js Version:** 22.x (per `engines.node` in `package.json`)
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`

This application is not a static export because it serves `POST /api/contact`, dynamic Open Graph images (`/opengraph-image`), and Next Image optimization.

## Environment variables (Production)

Configure these in **Vercel → Project → Settings → Environment Variables** scoped to **Production**:

- `SITE_URL`: `https://samamokom.dev` (bare HTTPS origin with no path, query, credentials, or fragment). Leaving `SITE_URL` unset on **Preview** deployments is intentional so preview URLs emit `noindex, nofollow`, omit canonical links, and disallow crawler indexing in `/robots.txt`.
- `CONTACT_FORM_ENDPOINT`: verified `https://formspree.io/f/<id>` endpoint used by `POST /api/contact`. Without it, the contact page falls back to preparing a `mailto:` draft.
- `NEXT_PUBLIC_UMAMI_WEBSITE_ID`: public Umami Cloud website ID (`53af9aa7-911f-4e0f-ad64-fc708e15bdb9`, stored as a Vercel `Config` variable in Production). The Umami script loads only when `VERCEL_ENV === "production"` and this variable is set.
- `GOOGLE_SITE_VERIFICATION` _(optional)_: Google Search Console HTML-tag verification token. Not needed when the property is verified by DNS TXT record.

`SITE_URL` is read at **build time**. Changing it requires a redeploy — editing
the variable alone only affects future builds.

## Custom domain setup (Porkbun → Vercel)

### 1. Add the domain in Vercel

**Vercel → Project → Settings → Domains**, add both `samamokom.dev` and
`www.samamokom.dev`. Set `samamokom.dev` as the primary domain so `www`
redirects to it. Vercel shows the exact records it wants; the expected values are
in the next step.

### 2. Replace the Porkbun parking records

A newly registered Porkbun domain points at a parking page
(`pixie.porkbun.com`). Those records must be **deleted**, not supplemented, or the
domain keeps serving the parking page and Vercel cannot issue a certificate.

In **Porkbun → Domain Management → DNS Records**, delete any existing `A` record
on the apex (typically `207.207.210.107` / `207.207.210.229`) and the `www`
`CNAME` pointing at `pixie.porkbun.com`, then add:

| Type  | Host  | Value                  | TTL  |
| ----- | ----- | ---------------------- | ---- |
| A     | `@`   | `76.76.21.21`          | 600  |
| CNAME | `www` | `cname.vercel-dns.com` | 600  |

`.dev` is on the HSTS preload list, so serving over HTTPS is mandatory — there is
no working `http://` fallback. Vercel provisions the certificate automatically
once the records above resolve.

If Vercel instead offers nameserver delegation, switching Porkbun's nameservers to
`ns1.vercel-dns.com` / `ns2.vercel-dns.com` also works, but then all DNS
(including any future email records) is managed in Vercel.

### 3. Redeploy with the new `SITE_URL`

Set `SITE_URL=https://samamokom.dev` for Production and trigger a fresh
deployment. Canonical tags, `/sitemap.xml`, `/robots.txt`, `/rss.xml` and the
Open Graph image URLs are all derived from it.

## Google Search Console for the new domain

1. Add a **Domain** property for `samamokom.dev`. Domain properties are verified
   with a `TXT` record at the apex:

   | Type | Host | Value                              |
   | ---- | ---- | ---------------------------------- |
   | TXT  | `@`  | `google-site-verification=<token>` |

   This covers `samamokom.dev`, `www.samamokom.dev`, and future subdomains. The
   existing `https://samamokom.vercel.app/` URL-prefix property stays verified by
   `public/googledae614625701565e.html` and should be kept so the old property's
   redirect behaviour remains observable.
2. Submit `https://samamokom.dev/sitemap.xml` under the new property.
3. Use **URL Inspection → Request indexing** for the homepage, then `/work` and
   `/about` on later days. Do not bulk-request every URL.
4. **Change of Address** is only needed when moving indexed content. The
   `vercel.app` property had no indexed pages, so the new property simply starts
   fresh; if Search Console offers the tool, running it does no harm.

Also update the domain in the **Umami** dashboard (website → domains) alongside
`components/analytics.tsx`, or analytics events are rejected.

## Pre-deploy verification

Run the full quality gate locally before pushing to `main`:

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run test:production
```

## Post-deploy checks

1. Confirm `https://samamokom.dev/robots.txt` allows `/` and lists `Sitemap: https://samamokom.dev/sitemap.xml`.
2. Confirm the homepage `<link rel="canonical">` resolves to `https://samamokom.dev`.
3. Confirm `https://www.samamokom.dev` and `https://samamokom.vercel.app` both 301 to `https://samamokom.dev`.
4. To exclude your own visits from Umami analytics on a browser, open the live site and run in DevTools Console:
   ```js
   localStorage.setItem("umami.disabled", "1");
   ```
