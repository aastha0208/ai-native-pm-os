---
name: refresh-product-guide
description: Refresh the AskOne Product Primer (formerly the product guide), the interactive claude.ai artifact (value proposition, user journeys, surfaces, system simply, system in depth, usage data, agents and API), from the docs and code, and republish it over the same artifact. Use when asked to refresh, update or republish the product primer, the product guide or "the artifact", or to add or change one of its tabs.
---

# Refresh the AskOne Product Primer

The primer's source is `artifacts/product-primer/index.html`; its facts come from `docs/`, which cites the code. The template's README, `artifacts/product-primer/README.md`, is the reference: read it first. It maps every tab to its markup, its data blocks and its source doc, and gives the artifact's slug.

## Steps

1. **Scope the refresh.** Ask nothing if the request names what changed. Otherwise list what moved in `src/` and `supabase/` since the primer's folder last changed (`git log`), and re-read the code lines the matching docs cite. The code wins over the docs, and the docs over the page.
2. **Update the doc before the page.** A fact on the page with no doc behind it drifts silently. Follow `AGENTS.md`: cite file and line, mark inferences, quote dated owner decisions.
3. **Edit `index.html`.** Change the data blocks and markup the README maps. Keep every fact's source chip (`class="src"`, `class="src inf"` when inferred) and the honest "what I don't know" sections. Update `<meta name="claude:search">` when tabs change. Keep the style: AskOne's tokens, no outside requests.
4. **Redraw only drawings whose facts changed,** with the README's diagram steps (`fetch-libs.sh`, `serve.py`, `gen.html` / `mm.html` in a browser, then `splice.py`). Stop the server you started.
5. **Check before publishing.** `npx vitest run tests/unit/docs-links.test.ts` must pass: it resolves every doc link and code citation. Then, in the browser pane at about 375 px and 1280 px: every tab opens on its own, no horizontal overflow outside scroll frames, no script errors, and each picker responds when its buttons are clicked one at a time (they redraw themselves, so re-query after each click). Say what you could not check, such as the copy buttons where the clipboard is blocked.
6. **Republish over the same artifact**: `get_artifact` on the slug for the live version and read mode, then `publish_files` with that slug and `base_version`, `shared_live` set to the read mode when it isn't `owner` (plus `artifact_title` when it is `public`), and `index.html` from this folder. Confirm with `list_files` that the live sha256 matches the local file. Never create a new artifact for a refresh. If the version conflicts, someone changed the artifact: read it and reconcile before republishing.
7. **Report** what changed on which tab, which docs changed with it, what was checked and what wasn't. Don't commit unless asked.
