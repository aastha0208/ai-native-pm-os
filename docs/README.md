# AskOne docs

Facts about AskOne, read from the code. Each claim cites the file and line it comes from, and anything worked out rather than read is marked *(inferred)*. If a doc and the code disagree, the code wins: fix the doc.

Start with [architecture.md](architecture.md) for how the parts fit, or with [product/value-proposition.md](product/value-proposition.md) for who the product is for.

## Find a fact

| Question | Go to |
|---|---|
| Who is AskOne for, what jobs does it do, and what's unique? | [product/value-proposition.md](product/value-proposition.md) |
| What does a host, a member of the audience or a moderator actually do, screen by screen? | [product/journeys.md](product/journeys.md) |
| What are the ways in (console, room page, projector, Zoom, Meet, Slides, ChatGPT, MCP, API)? | [product/surfaces.md](product/surfaces.md) |
| What does a word mean (room, workspace, kept, anonymous room, scope…)? | [product/glossary.md](product/glossary.md) |
| What do customers struggle with, and what matters most? | [research/](research/README.md) (problems, sources, [analysis](research/analysis.md), [competitors](research/competitors.md)) |
| How do users behave? | [product/analytics/](product/analytics/clarity-2026-12-15.md) (dated snapshots) |
| How do the parts fit, what are the trust boundaries, and what are the known risks? | [architecture.md](architecture.md) |
| Who may do what, and which line refuses them? | [permissions.md](permissions.md) |
| What happens, step by step, when a room is opened, closed, kept; what email is sent; what runs on a schedule? | [flows.md](flows.md) |
| What can an AI assistant or a script do, and how does it connect? Which plugins and listings exist? | [api.md](api.md) |
| How does AI moderation decide, and what stops it going wrong? | [automation.md](automation.md) |
| Which outside services are used, and what happens when one is down? | [integrations.md](integrations.md) |
| Which environment variables exist, and which are secret? | [variables.md](variables.md) |
| The invoice service's API | [contracts/invoice-service.v1.openapi.json](contracts/invoice-service.v1.openapi.json) |
| What do the tests cover? | [`tests/README.md`](../tests/README.md) (a `TESTS.md` coverage map isn't written yet) |

## How the docs are organized

- **System docs** (this folder) follow the table in [AGENTS.md § Documentation](../AGENTS.md#documentation): one topic per file, written for engineers and PMs alike.
- **Product docs** ([product/](product/)) describe the product from the user's side. They link down into the system docs and the code.
- **Analytics snapshots** ([product/analytics/](product/analytics/)) are dated, because behaviour changes. Add a new file per snapshot; don't overwrite the old one.
- **Customer research** ([research/](research/README.md)) has one file per problem and per source. The customer problems page is built from it with the `refresh-customer-problems` skill.
- Every doc ends with **Open questions**: what the code doesn't answer. That's the place to start when talking to the owner.

## The product primer

The interactive [AskOne Product Primer](https://claude.ai/artifact/AunEevBTQk9vMoULWdJfw9) (a claude.ai artifact) shows these docs as seven tabs: Value proposition, User journeys, Surfaces, System, simply, System, in depth, Usage data, and Agents and API. Its source and refresh steps are in [`artifacts/product-primer/`](../artifacts/product-primer/README.md). To refresh it, ask Claude Code to *refresh the product primer*.

## Keeping the docs true

- When the code changes behaviour, change the doc in the same commit.
- Cite file and line; quote dated owner decisions (for example *owner, `2026-09-21`*); mark inferences.
- Don't add an "updated on" line: git history records it.
- A new doc gets a row in [AGENTS.md § Documentation](../AGENTS.md#documentation) and in the table above.
- `npx vitest run tests/unit/docs-links.test.ts` checks that every link between docs and every code citation still resolves, and that no doc is unreachable from this index. It can't tell whether a cited line still says what the doc claims: re-read it when you touch that code.
