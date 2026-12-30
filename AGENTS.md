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

## Architecture

- Screens reach data only through the `HealthServices` interfaces in `src/services/types.ts` (via `useServices()`). Why: a Java Spring Boot backend can replace `src/services/cloud/` without touching screens.
- The first URL segment picks the implementation: `/app/*` uses `services/cloud`, `/demo/*` uses `services/demo`. Why: one set of screens, and sample data can never mix with real records.
- Sign-in goes through `src/services/auth.ts` on Lovable Auth; passwords are entered on the hosted page. Why: the app never handles credentials.
- Model calls live in `*.server.ts` / server functions / `src/routes/api/chat.ts` and require a signed-in user. Why: they bill the workspace.
- Emergency detection is rule-based in `src/lib/emergency.ts` and overrides the model's urgency. Why: safety must not depend on a model reply.
