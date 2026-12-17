# AskOne Product Primer: the artifact template

`index.html` is the source of the **AskOne Product Primer** (called the product guide before 16 Dec 2026), an interactive page published as a claude.ai artifact. This folder is the template for refreshing it: change the facts here, check them, and republish over the same artifact so its link keeps working.

To refresh it, ask Claude Code to *"refresh the product primer"*: the project skill [`.claude/skills/refresh-product-guide`](../../.claude/skills/refresh-product-guide/SKILL.md) runs the steps below.

| | |
|---|---|
| Artifact title | AskOne Product Primer |
| Artifact slug | `5040cd21-6e81-4d95-8d77-7756d79d11e4` |
| Link | https://claude.ai/artifact/AunEevBTQk9vMoULWdJfw9 |
| Who can open it | Set in claude.ai, not here. It was public (anyone with the link) on 17 Dec 2026; `get_artifact` reports the current setting as `read` |
| Published from | this folder's `index.html`, as the artifact's `index.html` |
| Facts come from | the docs in [`docs/`](../../docs/README.md), which cite the code; the code wins where they disagree |

## What's in the page, and where each tab's facts live

One self-contained HTML file: no outside requests except Google Fonts (the artifact's rules block outside loads; the page falls back to system fonts). Styling copies AskOne's own tokens from [`design/tokens.css`](../../design/tokens.css). Tabs switch by URL hash (`#value`, `#journeys`, …).

| Tab (hash) | Markup | Data in the page's script | Source of truth |
|---|---|---|---|
| Value proposition (`#value`) | `id="v-value"` | `MODES`, `Q` (sample room), `SEG`, `JOBS`, `FEATS`, `PL`, `U`, `G` | [docs/product/value-proposition.md](../../docs/product/value-proposition.md) |
| User journeys (`#journeys`) | `id="v-journeys"` | `J` (steps and screen sketches), `OQ` | [docs/product/journeys.md](../../docs/product/journeys.md) |
| Surfaces (`#surfaces`) | `id="v-surfaces"` | `WHO`, `GROUPS`, `S` | [docs/product/surfaces.md](../../docs/product/surfaces.md) |
| System, simply (`#simple`) | `id="v-simple"`: a switch (`#drawtool`) shows `#tool-x` (six Excalidraw SVGs) or `#tool-m` (six Mermaid SVGs); old `#mermaid` links open it on Mermaid | `<script id="x-<key>">` and `<script id="m-<key>">` copy data | [diagrams/scenes.js](diagrams/scenes.js), [diagrams/mm.html](diagrams/mm.html) |
| System, in depth (`#system`) | `id="v-system"`, plus the static "Who holds which key" table | `N`, `E`, `F` (map and flows), `FACTS`, `LIM`, `ENT` | [docs/architecture.md](../../docs/architecture.md), [docs/flows.md](../../docs/flows.md), [docs/permissions.md](../../docs/permissions.md), [docs/integrations.md](../../docs/integrations.md) |
| Usage data (`#usage`; old `#insights` links still work) | `id="v-usage"` (static HTML) | `D` (dead-click chart) | [docs/product/analytics/](../../docs/product/analytics/) |
| Agents and API (`#mcp`; old `#ai` links still work) | `id="v-mcp"` (cards and notes are static HTML) | `SC` (when to use which), `M` (what each door can do), `L` (listings) | [docs/api.md](../../docs/api.md) |

Every fact on the page carries a source chip (`<span class="src">`, or `class="src inf"` when inferred). Keep that when you change a fact.

Tab names and order follow the course's reference primer. The `<meta name="claude:search">` description must list the tabs as they are: update it when a tab is added, removed or renamed, and keep old hashes working through `OLD` in the router.

## Refreshing

1. **Find what changed.** Start from the change you were asked to reflect. Otherwise list what moved in the code since the page was last changed (`git log --stat <last commit touching this folder>..HEAD -- src supabase`), re-read the code lines the matching docs cite, and correct the docs. Update the doc first, then the page.
2. **Edit `index.html`.** Change the data blocks or the static markup listed above. Keep facts, source chips and the "what I don't know" sections in step with the docs.
3. **Redraw only if a drawing's facts changed.** Edit the scene in [diagrams/scenes.js](diagrams/scenes.js) (Excalidraw) or the source in [diagrams/mm.html](diagrams/mm.html) (Mermaid), keeping the six keys `big, ask, live, keys, plan, tidy`, then:

   ```sh
   sh artifacts/product-primer/diagrams/fetch-libs.sh          # once: pinned Excalidraw 0.17.6, Mermaid 11.4.1, React 18.3.1
   python artifacts/product-primer/diagrams/serve.py 8765      # serves the folder; POST /save writes out/<name>.svg
   ```

   Open `http://127.0.0.1:8765/gen.html` (Excalidraw) and `http://127.0.0.1:8765/mm.html` (Mermaid) in a browser and wait for "done", then:

   ```sh
   python -I artifacts/product-primer/diagrams/splice.py artifacts/product-primer/index.html artifacts/product-primer/diagrams/out
   ```

   `splice.py` replaces the twelve figures and the copy buttons' data, keeping each figure's label. Run on unchanged renders it reproduces the page byte for byte. Stop the server afterwards.
4. **Check it in a browser** at about 375 px and 1280 px wide: every tab opens on its own, nothing spills sideways (wide diagrams and tables scroll inside their frame), no script errors, and every picker responds (click buttons one at a time: they redraw themselves).
5. **Check the links, then republish over the same artifact.** `npx vitest run tests/unit/docs-links.test.ts` fails on any doc link or code citation that no longer resolves. Then, with the claude-artifacts tools: `get_artifact` for the live version and its read mode, then `publish_files` with the slug above, `base_version` set to that version, `shared_live` set to the read mode when it isn't `owner` (and `artifact_title` too when it is `public`), and `files: [{as: "index.html", path: <absolute path to this index.html>}]`. Never create a new artifact for a refresh: the link would change. Afterwards `list_files` should show the same sha256 as this `index.html`.
6. **Commit** `index.html`, any changed tool and the docs together, so the page and its sources move as one.
