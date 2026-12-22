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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Portfolio architecture
- Keep the portfolio as one continuous index page with semantic section anchors because the requested experience follows a scroll-linked engineering journey.
- Keep factual content and configurable contact links in a shared data module so unprovided URLs remain unavailable rather than fabricated.
- Load the Three.js orbit lazily behind ClientOnly because its texture construction depends on browser canvas APIs.
- Keep visual roles and editorial styles in the global token-based design system so all sections share the same visual identity.
- Save validated portfolio contact messages through a server function before the browser calls the free Google Apps Script Web App; derive the stored primary key from normalized fields and the form session timestamp so concurrent requests and retries cannot insert duplicates, and show success only after the script returns {ok:true}.
- Serve the public Google Drive resume PDF through a same-origin TanStack Start server route (`/api/resume`) with `Content-Disposition: attachment` so desktop and mobile browsers download it directly as `Premchand_Resume.pdf` without redirecting to Google Drive.
