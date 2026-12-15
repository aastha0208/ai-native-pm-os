# Surfaces

Every way people and programs reach AskOne, who uses each, and how that person is identified. All surfaces reach the same rooms and the same database.

**Related:** [value-proposition.md](value-proposition.md) · [journeys.md](journeys.md) · [../api.md](../api.md) (programs and AI assistants in depth) · [../integrations.md](../integrations.md) · [../permissions.md](../permissions.md)

## Nine surfaces, three kinds of people

| Surface | Path | Who uses it | Identified by | What they do | Code |
|---|---|---|---|---|---|
| **In a browser** ||||||
| Host console | `/rooms` | Hosts and moderators | Clerk sign-in, inside an organization | Create, open and close rooms; moderate; run surveys; invite members; plan, branding and API tokens | [`src/app/rooms/`](../../src/app/rooms/) |
| Room page | `/r/<code>` | The audience | An anonymous cookie; no account | Ask, upvote, answer surveys, see answers. Five seconds from QR to question. | [`src/app/r/`](../../src/app/r/) |
| Projector | `/r/<code>/projector` | The wall behind the speaker | Nobody: it is public | Top questions, join code and QR, updating live. Shows only what moderation let through. | <code>[src/app/r/[code]/projector/](<../../src/app/r/[code]/projector/>)</code> |
| **Inside another app** ||||||
| Zoom app | `/embed/zoom` | A host inside a meeting, before any account exists; attendees join in the same panel | A keyed hash of the Zoom user id | Start an anonymous room in the side panel; get a one-time host-controls link (`/h/<code>`) and a keep link | [`src/app/embed/zoom/`](../../src/app/embed/zoom/) |
| Google Meet add-on | `/embed/meet` | The same, in Meet | Sign in with Google | The Zoom flow, for Meet | [`src/app/embed/meet/`](../../src/app/embed/meet/) |
| Google Slides add-on | `/api/slides/events` | A presenter, from their deck | Google's signed tokens on every call | Start a room and insert a join slide with the QR; update, close or keep the room from the sidebar | [`src/app/api/slides/`](../../src/app/api/slides/) · [`src/lib/google-slides.ts`](../../src/lib/google-slides.ts) |
| ChatGPT plugin | `/api/chatgpt/mcp` | Anyone in ChatGPT; no sign-in | OpenAI's anonymized user id, accepted only from OpenAI's servers | Five tools: `create_qa_room`, `create_survey`, `get_results`, `close_qa_room`, `get_host_link` | [`src/app/api/chatgpt/`](../../src/app/api/chatgpt/) · [`chatgpt-plugin/`](../../chatgpt-plugin/) |
| **For programs** ||||||
| Host MCP server | `/api/mcp` | An organization's own agent, such as Claude | Clerk OAuth as an admin, or an API token | Ten tools to run rooms and draft the FAQ | [`src/app/api/mcp/`](../../src/app/api/mcp/) · [`src/lib/mcp-server.ts`](../../src/lib/mcp-server.ts) |
| REST API | `/api/v1` | Scripts and integrations | An organization API token | The same actions as the MCP server over HTTP | [`src/app/api/v1/`](../../src/app/api/v1/) |

Source: [AGENTS.md § Surfaces](../../AGENTS.md#surfaces). Which of these an AI assistant or a script should use, and every tool, is in [../api.md](../api.md).

## Two kinds of room

| | Organization rooms | Anonymous rooms |
|---|---|---|
| Opened from | The console, the REST API or the host MCP server | Zoom, Meet, Slides or ChatGPT, before any account exists |
| Limits | The organization's plan | Free limits |
| Moderation | The organization's choice: none, AI or human | Always AI |
| Lifetime | Until the host deletes them | Closed 48 hours after opening, deleted 7 days after closing |
| Becomes the other kind | — | The host signs up and keeps them through a keep link (`/k/<code>` → `/keep`) |

Sources: <code>[src/app/k/[code]/route.ts](<../../src/app/k/[code]/route.ts>)</code> · [`src/app/keep/`](../../src/app/keep/) · [journeys.md § 5](journeys.md#5-anonymous-room-kept-later).

## Where the outside listings are

| Listing | Link in the code |
|---|---|
| Zoom App Marketplace, Google Workspace Marketplace, ChatGPT plugin directory | [`src/lib/marketplace.ts:9-25`](../../src/lib/marketplace.ts#L9-L25) |
| MCP directories (Smithery, Glama, mcp.so) | [`src/lib/marketplace.ts:31-35`](../../src/lib/marketplace.ts#L31-L35) |
| Public repository and issue tracker | [`src/lib/structured-data.ts:12`](../../src/lib/structured-data.ts#L12) |

What each listing showed when checked, and the Claude plugin and skills published outside this repo: [../api.md § Packages and listings](../api.md#packages-and-listings).

## Open questions

- **Teams has no surface.** 15 of 864 visits in three days came from links shared in Microsoft Teams ([analytics/clarity-2026-12-15.md](analytics/clarity-2026-12-15.md)), yet AskOne has no Teams integration.
- **Moderators can't bring an AI assistant.** Only admins can connect to the host MCP server; see [../permissions.md](../permissions.md).
