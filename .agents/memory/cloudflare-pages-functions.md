---
name: Cloudflare Pages Functions publishing
description: Deployment constraint for the Sulver Pages Functions package.
---

Cloudflare Pages dashboard drag-and-drop publishing uploads static files only and does not build the `functions/` directory. For this app, publish through Git integration or use `wrangler pages deploy dist` with the `functions/` folder and Wrangler configuration present.

**Why:** Static-only publishing would leave the site's `/api/*` handlers unavailable even though the site files appear deployed.

**How to apply:** Do not tell the user to upload the ZIP through the dashboard drag-and-drop UI. Use Git integration or Wrangler, and configure the KV binding and Cloudflare secrets before deployment.
