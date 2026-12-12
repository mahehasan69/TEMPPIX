# TEMPPIX

Temporary image hosting with Cloudflare Workers and R2.

## Features

- Public uploads, no account required
- 20 MiB maximum per image
- JPEG, PNG, WebP, GIF and AVIF
- Unique, unguessable image URLs
- Images expire 30 minutes after upload
- Every image request checks expiry before serving
- Cron cleanup physically deletes expired R2 objects every 5 minutes
- Mobile-friendly upload page

## Architecture

- GitHub: source code and version history
- Cloudflare Workers: web page, upload API and image delivery
- Cloudflare R2: temporary image objects
- Cloudflare Cron Triggers: expired-object cleanup

## Deploy

1. Install Node.js 20 or newer.
2. Install dependencies: `npm install`
3. Authenticate Wrangler: `npx wrangler login`
4. Create the R2 bucket if it does not exist:
   `npx wrangler r2 bucket create temppix-images`
5. Deploy:
   `npm run deploy`

The Worker needs an R2 bucket binding named `IMAGES`; it is configured in `wrangler.toml`.

## Test locally

`npm run dev`

Open the local address printed by Wrangler. Upload a small test image, copy its URL, and open it in a new tab.

## External image readers (including AI tools)

After upload, share the **Direct image URL** returned by the upload API:

- `/i/{id}` (also available as `/raw/{id}`) returns the original image bytes with the original image MIME type.
- The direct endpoint supports GET, HEAD, OPTIONS, CORS, and inline content disposition.
- `/page/{id}` is a human-friendly HTML preview page. It is not the preferred URL for image-reading tools.
- `/json/{id}` runs the configured Workers AI vision model and returns a cached JSON description plus readable text. This is a text fallback when a remote reader cannot inspect image bytes directly.

For a remote assistant, first provide the direct `/i/{id}` URL. If it cannot inspect the pixels, also provide the `/json/{id}` URL. The JSON description is AI-generated and may be inaccurate; verify important details against the original image.

## Expiration behavior

An uploaded object stores its absolute expiration timestamp in R2 custom metadata. The image endpoint checks this timestamp on every request. At or after 30 minutes, the endpoint refuses access and attempts to delete the object immediately. The scheduled cleanup runs every five minutes and deletes expired objects even if nobody requests their URLs.

Cron execution is periodic, not an exact 30-minute deletion guarantee: physical cleanup can occur up to roughly five minutes after expiry, while access is blocked at the 30-minute mark.

## Important operational notes

- Public upload endpoints can be abused. Before broad public promotion, add Cloudflare rate limiting and monitor R2 usage.
- The upload handler validates declared MIME type and common file signatures, but this is not a full malware scanner or image decoder.
- A public image URL is accessible to anyone who obtains it until expiration. Do not upload sensitive images.
- Browser, proxy, or recipient-side copies may outlive the R2 object; deletion cannot revoke copies already downloaded or cached elsewhere.
- Keep the R2 bucket private. Do not expose R2 credentials in browser code.

## GitHub Actions deployment

The included workflow deploys on pushes to `main`. Configure repository secrets:
- `CLOUDFLARE_API_TOKEN`: token with permission to deploy Workers and manage the R2 binding.
- `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID.

You can also deploy manually with Wrangler.
