# Sulver Design on Cloudflare Pages

This package uses Cloudflare Pages Functions and the `SULVER_KV` binding.
The admin password and Gemini key belong in Cloudflare secrets, not in source
code or the ZIP.

## Required Cloudflare setup

1. Create a Pages project with the repository root as its root directory.
2. Create a KV namespace (for example with `npx wrangler kv namespace create SULVER_KV`)
   and copy its namespace ID into `wrangler.toml`, or add a KV
   namespace binding named `SULVER_KV` in the Pages dashboard.
3. Add `ADMIN_PASSWORD` as a Cloudflare secret. Use a new password with at
   least 14 characters. There is no default admin password.
4. Add `GEMINI_API_KEY` as a Cloudflare secret to enable Gemini responses.
   Without it, Ana uses a safe fixed response that stays within Sulver Design's
   services and sends visitors to the quote form.
5. Deploy using Wrangler, or connect the repository to Pages:
   - Build command: `pnpm run build:cloudflare`
   - Build output directory: `dist`

The KV dashboard binding must use the exact name `SULVER_KV`. KV stores quotes,
chat transcripts, and daily aggregate event counts. Visitor analytics do not
store IP addresses, visitor identifiers, query strings, or chat contents.
KV counters are eventually consistent and can be approximate during concurrent
bursts.

## Direct upload

Cloudflare's drag-and-drop upload does not compile a `functions/` directory.
For a Direct Upload deployment that includes the API, unzip the package and run
Wrangler from the extracted directory:

```sh
npx wrangler pages deploy dist --project-name sulver-design
```

The `functions/` directory and `wrangler.toml` must remain alongside `dist/`.
Create or select the Pages project and configure its KV binding before
deploying. For Git integration, keep the repository root as the project root
so Wrangler can see `functions/` and the workspace lockfile.

## Local development

Set local `ADMIN_PASSWORD` and `GEMINI_API_KEY` values in a private
`.dev.vars` file, then run `npx wrangler pages dev dist`. Never commit
`.dev.vars`. If no Gemini key is set, Ana's safe fallback remains available.
