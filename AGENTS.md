<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI libraries

Don't add a component, form or state library, and don't use another design system. The only exception is AG Grid for the table on `/versand`, within these limits:

- Community edition only. Never add `ag-grid-enterprise` or a licence key.
- Only on `/versand`, never on the card or any other page. Only `app/versand/Tabelle.tsx` imports it, and `VersandListe.tsx` loads that file with `next/dynamic` from 720 px.
- Register single modules, only those the table needs. Never register `AllCommunityModule`.
- Its look comes from the variables in `app/versand/versand.css`, never from a stock AG Grid theme.
