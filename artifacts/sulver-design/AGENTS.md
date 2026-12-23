<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Quote requests are validated by the shared zod schema in `src/lib/quote.schema.ts` and inserted server-side via a `createServerFn` using the admin client; the `quote_requests` table has RLS on with no public policies so visitors can never read submissions.
- Site chrome (header, footer, fixed tech background, chat widget) lives in `src/routes/__root.tsx`; each page is its own route file (`/`, `/solucoes`, `/orcamento`) for per-page SEO.
- The floating chat is a scripted simulation in the browser (no backend); keep it that way unless a real chat provider is requested.
- Landing-page conversion sections and segmented galleries are browser-safe components; demo interactions stay local with fictitious data so testing never submits real orders or bookings.
- Commercial commitments and contact links use shared constants to keep landing copy and outbound links consistent and covered by focused tests.
