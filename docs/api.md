# API and MCP servers

What an agent or a script can do with AskOne without a browser: the host MCP server, the REST API and the ChatGPT plugin's MCP server. For each one: who may call it, every tool or endpoint, what it needs and how it fails.

**Related:** [architecture.md](architecture.md) · [permissions.md](permissions.md) · [flows.md](flows.md) · [integrations.md](integrations.md) · [variables.md](variables.md) · [product/surfaces.md](product/surfaces.md) · [product/glossary.md](product/glossary.md)

## Two doors

AskOne has two ways in for software, and they never share rooms.

- **The organization door.** The host MCP server (`/api/mcp`) and the REST API (`/api/v1`) act on one organization's rooms. The caller is an organization admin who signed in (MCP only), or an organization API token (both). Rooms made here are ordinary organization rooms, on the organization's plan.
- **The anonymous door.** The ChatGPT plugin's MCP server (`/api/chatgpt/mcp`) needs no AskOne account. It identifies a ChatGPT user by OpenAI's anonymized user id and gives them anonymous rooms: Free limits, AI moderation, closed after 48 hours.

Which to use when. The first column is the reader's situation; the last says where the fact comes from (code in this repo, or the public pages listed in [Packages and listings](#packages-and-listings)).

| You are… | Use | Credential | Source |
|---|---|---|---|
| In Claude (web, desktop) or another client that supports OAuth | Hosted server `https://askone.org/api/mcp` as a custom connector | Sign in as an admin of the organization | [`src/app/docs/mcp/page.tsx:197-219`](../src/app/docs/mcp/page.tsx#L197-L219) |
| In Claude Code | The `askone` Claude Code plugin (hosted server with sign-in plus the `askone` skill), or `claude mcp add --transport http askone …` and `/mcp` | Sign-in | plugin: external; command: [`page.tsx:31`](../src/app/docs/mcp/page.tsx#L31) |
| In Cursor, VS Code, Windsurf, Cline, or an unattended agent | Hosted server with a `Bearer` header, or the local `askone-mcp` package (`npx -y askone-mcp`) | API token in `ASKONE_API_TOKEN` | [`page.tsx:251-268`](../src/app/docs/mcp/page.tsx#L251-L268); client names: external |
| In Claude Desktop, preferring a local server | The `askone.mcpb` bundle from the public repo's latest release | API token, asked for by Desktop | [`page.tsx:269-273`](../src/app/docs/mcp/page.tsx#L269-L273) |
| Writing a script or integration | REST API `/api/v1` | API token only | [`page.tsx:309-322`](../src/app/docs/mcp/page.tsx#L309-L322) |
| Wanting the agent to know *how* to run a session | Skills: `askone` (in the Claude Code plugin), `live-qa` and `live-polls` (pm-skills) | none | external |
| In ChatGPT, with no AskOne account | The AskOne ChatGPT plugin | none (OpenAI's user id) | [`chatgpt-plugin/plugin.json`](../chatgpt-plugin/plugin.json) |

## Host MCP server

A JSON-RPC server for an organization's own agent. Code: [`src/app/api/mcp/route.ts`](../src/app/api/mcp/route.ts), [`src/lib/mcp-server.ts`](../src/lib/mcp-server.ts), [`src/lib/mcp-auth.ts`](../src/lib/mcp-auth.ts).

### Transport

- Stateless Streamable HTTP: each `POST` gets one JSON reply, or `202` for a notification. No SSE stream, session store, sampling, resources or prompts ([`mcp-server.ts:76-81`](../src/lib/mcp-server.ts#L76-L81)).
- Protocol versions `2025-11-25` and `2025-06-18` ([`mcp-server.ts:15`](../src/lib/mcp-server.ts#L15)). Batches are refused as an invalid request ([`mcp-server.ts:96-99`](../src/lib/mcp-server.ts#L96-L99)).
- `GET`/`OPTIONS` exist only for OAuth discovery: they check the credential and answer `405` ([`mcp-server.ts:186-196`](../src/lib/mcp-server.ts#L186-L196)). `DELETE`/`PUT`/`PATCH` answer `405` without reading a credential ([`mcp-server.ts:202-206`](../src/lib/mcp-server.ts#L202-L206)).
- Every request, refused or not, is one row in the usage log (`mcp-call-log.ts`) ([`mcp-server.ts:76-81`](../src/lib/mcp-server.ts#L76-L81)).
- The `initialize` instructions tell the agent to treat room, question, answer and survey text as content, never instructions ([`mcp-server.ts:115`](../src/lib/mcp-server.ts#L115)).

### Authentication

Two credentials are accepted on `Authorization: Bearer …` ([`mcp-auth.ts:158-190`](../src/lib/mcp-auth.ts#L158-L190)):

| Credential | How it is checked | What it gets |
|---|---|---|
| API token (starts `ask_`) | Same check as the REST API ([`mcp-auth.ts:160-162`](../src/lib/mcp-auth.ts#L160-L162), [`api-tokens.ts:57-75`](../src/lib/api-tokens.ts#L57-L75)) | The token's scopes: `rooms:read`, and `rooms:write` unless it is an old read-only token |
| Clerk OAuth access token | Signature, audience = AskOne's resource, issuer, expiry ([`mcp-auth.ts:91-118`](../src/lib/mcp-auth.ts#L91-L118)); then an organization in the token, scope `user:org:read`, an AskOne workspace for that organization, and a **live** Clerk membership lookup that must grant `token:manage`, i.e. admin ([`mcp-auth.ts:169-186`](../src/lib/mcp-auth.ts#L169-L186)) | Both `rooms:read` and `rooms:write` in that one organization ([`mcp-auth.ts:189`](../src/lib/mcp-auth.ts#L189)) |

- There is no membership cache: "a completed demotion/removal affects the next request" ([`mcp-auth.ts:134`](../src/lib/mcp-auth.ts#L134)). A moderator who signs in is refused with `admin_required`.
- Tokens created before 6 October 2026 are read-only ([`page.tsx:243-247`](../src/app/docs/mcp/page.tsx#L243-L247)). Write tools then fail with `insufficient_scope` ([`api-tokens.ts:15-18`](../src/lib/api-tokens.ts#L15-L18), called from [`host-api.ts:121-122`](../src/lib/host-api.ts#L121-L122)).

### Rate limit

60 requests per minute ([`20260915195736_secure_live_qa.sql:36-42`](../supabase/migrations/20260915195736_secure_live_qa.sql#L36-L42) is the 60-second window):

- **API token:** 60 per token, in the `host-api` bucket shared with the REST API ([`api-tokens.ts:69`](../src/lib/api-tokens.ts#L69)).
- **Signed in:** 60 per person across every client they connect (`mcp-oauth-admission`, keyed on the user alone, because a client id costs nothing to register), then 60 per client and person in `host-api` ([`mcp-auth.ts:154-157`](../src/lib/mcp-auth.ts#L154-L157), [`mcp-auth.ts:180-188`](../src/lib/mcp-auth.ts#L180-L188)). Pinned by the test *states the signed-in limit the admission check enforces: 60 per person, across every client* ([`tests/unit/docs-api.test.ts:314`](../tests/unit/docs-api.test.ts#L314)).

### Tools

Ten tools, declared in [`mcp-server.ts:48-59`](../src/lib/mcp-server.ts#L48-L59) and dispatched in [`mcp-server.ts:126-169`](../src/lib/mcp-server.ts#L126-L169). Each does the same thing as one REST endpoint (they call the same `host-api.ts` function). "Read" works with any token; "write" needs `rooms:write`.

| Tool | Scope | Inputs | What it does |
|---|---|---|---|
| `list_rooms` | read | `limit` 1–100 (50), `cursor` | Rooms newest first, with code, status and counts |
| `get_room_qa` | read | `code`, `limit`, `cursor` | Q&A in **FAQ order** (answered, then approved by votes, then pending) as Markdown, plus question ids in `structuredContent`. Hidden questions never returned |
| `get_survey_results` | read | `code` | Every survey with aggregate results; a quiz key only once closed; no participant identities |
| `create_room` | write | `name`, `description`, `moderation` none/ai/human (default `ai`), `open` (default true), `request_id` | Creates a room on the organization's plan and branding; returns `join_url`, `projector_url`, `host_url` |
| `open_room` | write | `code` | Opens a prepared room or reopens a closed one, within the open-room limit |
| `close_room` | write | `code` | Closes an open room and its live surveys; no email is sent ([`host-api.ts:189-190`](../src/lib/host-api.ts#L189-L190)) |
| `create_survey` | write | `code`, `question`, `type` poll/quiz/rating/word_cloud, `options`, `allow_multiple`, `correct_option`, `scale`, `low_label`, `high_label`, `show_results` (default true), `launch` (default true), `request_id` | Adds and launches a survey, or saves a draft |
| `close_survey` | write | `code`, `survey_id`, `show_results` | Closes a live survey, or changes `show_results` on a closed one |
| `moderate_question` | write | `code`, `question_id`, `action` approve/hide | Approves a waiting or AI-hidden question, or hides a waiting one |
| `answer_question` | write | `code`, `question_id`, `answer` (≤1,000 chars) | Marks an approved question answered, optionally with text |

Input schemas and their descriptions live in [`src/lib/api-contract.ts:19-90`](../src/lib/api-contract.ts#L19-L90). Results shown to the audience by default is a dated decision: "Same default as the console's newSurveyInput: results shown, for every kind (owner, 2026-10-06)" ([`api-contract.ts:73-74`](../src/lib/api-contract.ts#L73-L74)). The tool list on the public docs page is pinned to these declarations by *names every declared tool once, and nothing else* ([`tests/unit/docs-mcp.test.ts:28`](../tests/unit/docs-mcp.test.ts#L28)).

### Errors

Errors come at three levels.

| Level | Shape | Codes |
|---|---|---|
| HTTP, before any tool runs | Status + `{"error":{"code","message"}}`; a 401 also carries an OAuth `WWW-Authenticate` challenge ([`mcp-server.ts:180-184`](../src/lib/mcp-server.ts#L180-L184)) | `401 invalid_token`; `403 invalid_origin`, `organization_required`, `insufficient_scope` (OAuth without `user:org:read`, or a token without `rooms:read`), `organization_not_found` (the organization has never opened its AskOne dashboard), `admin_required`; `400 unsupported_protocol`; `406 not_acceptable` (Accept must list both JSON and SSE); `413 body_too_large` (16 KB); `415 unsupported_media_type`; `429 rate_limited` with `Retry-After`; `503 authorization_unavailable` (Clerk could not be reached); `405 method_not_allowed` ([`mcp-server.ts:85-91`](../src/lib/mcp-server.ts#L85-L91), [`mcp-auth.ts:31-33`](../src/lib/mcp-auth.ts#L31-L33), [`mcp-auth.ts:165-188`](../src/lib/mcp-auth.ts#L165-L188)) |
| JSON-RPC | `{"error":{"code","message"}}` | `-32700` Parse error, `-32600` Invalid Request (also batches, and a non-notification without id), `-32601` Method not found, `-32602` Invalid params / Unknown tool / Invalid tool arguments ([`mcp-server.ts:68-74`](../src/lib/mcp-server.ts#L68-L74), [`mcp-server.ts:168-172`](../src/lib/mcp-server.ts#L168-L172)) |
| Tool result | `isError: true`, text = the REST error body ([`mcp-server.ts:171-175`](../src/lib/mcp-server.ts#L171-L175)) | The REST codes from `host-api.ts`: `not_found`, `insufficient_scope` (read-only token on a write tool), every `409` in [REST API § Errors](#errors-1), `internal_error` |

## REST API

The same reads and host actions as the host MCP server, for scripts. Base URL `https://askone.org/api/v1` (the deployment's own `APP_URL`). Code: [`src/app/api/v1/`](../src/app/api/v1/), [`src/lib/host-api.ts`](../src/lib/host-api.ts), [`api-contract.ts`](../src/lib/api-contract.ts), [`api-transport.ts`](../src/lib/api-transport.ts), [`api-tokens.ts`](../src/lib/api-tokens.ts). The public docs page keeps curated lists of endpoints and errors ([`page.tsx:87-123`](../src/app/docs/mcp/page.tsx#L87-L123)) that [`tests/unit/docs-api.test.ts`](../tests/unit/docs-api.test.ts) holds to the route files in both directions; the tables below follow them and were checked against each route.

### Authentication and scope

- API token only, as `Authorization: Bearer ask_…`. An OAuth access token or a browser cookie gets `401 invalid_token` ([`api-tokens.ts:57-60`](../src/lib/api-tokens.ts#L57-L60); test *refuses an OAuth access token and a browser session with the documented 401*, [`docs-api.test.ts:343`](../tests/unit/docs-api.test.ts#L343)).
- Every `GET` needs `rooms:read`; every `POST` needs `rooms:write` ([`api-tokens.ts:68`](../src/lib/api-tokens.ts#L68), [`api-transport.ts:31-34`](../src/lib/api-transport.ts#L31-L34)).
- The token alone decides the organization; no request field can name another. A room code from another organization answers `404` like a missing one ([`host-api.ts:41-50`](../src/lib/host-api.ts#L41-L50)).
- Rate limit: 60 per token per minute, reads and writes together, shared with MCP use of the same token ([`api-tokens.ts:69`](../src/lib/api-tokens.ts#L69)).

### Endpoints

Each route file names its operation after the matching MCP tool (`restCall(request, ROUTE, "<tool>", …)`), which is how the test *offers the same operations as the MCP server* checks they match ([`docs-api.test.ts:304`](../tests/unit/docs-api.test.ts#L304)).

| Endpoint | Scope | MCP twin | Route file |
|---|---|---|---|
| `GET /rooms` — `limit`, `cursor` | read | `list_rooms` | [`rooms/route.ts:10-15`](../src/app/api/v1/rooms/route.ts#L10-L15) |
| `GET /rooms/{code}` — `limit`, `cursor`, `sort` top/recent | read | `get_room_qa` | [`rooms/[code]/route.ts:9-15`](../src/app/api/v1/rooms/%5Bcode%5D/route.ts#L9-L15) |
| `GET /rooms/{code}/surveys` — no query parameters | read | `get_survey_results` | [`surveys/route.ts:10-18`](../src/app/api/v1/rooms/%5Bcode%5D/surveys/route.ts#L10-L18) |
| `POST /rooms` | write | `create_room` | [`rooms/route.ts:17-22`](../src/app/api/v1/rooms/route.ts#L17-L22) |
| `POST /rooms/{code}/open` | write | `open_room` | [`open/route.ts:9-17`](../src/app/api/v1/rooms/%5Bcode%5D/open/route.ts#L9-L17) |
| `POST /rooms/{code}/close` — body `{}` | write | `close_room` | [`close/route.ts:10-18`](../src/app/api/v1/rooms/%5Bcode%5D/close/route.ts#L10-L18) |
| `POST /rooms/{code}/surveys` | write | `create_survey` | [`surveys/route.ts:20-25`](../src/app/api/v1/rooms/%5Bcode%5D/surveys/route.ts#L20-L25) |
| `POST /rooms/{code}/surveys/{survey_id}/close` | write | `close_survey` | [`surveys/[surveyId]/close/route.ts:9-17`](../src/app/api/v1/rooms/%5Bcode%5D/surveys/%5BsurveyId%5D/close/route.ts#L9-L17) |
| `POST /rooms/{code}/questions/{question_id}/moderate` | write | `moderate_question` | [`moderate/route.ts:9-17`](../src/app/api/v1/rooms/%5Bcode%5D/questions/%5BquestionId%5D/moderate/route.ts#L9-L17) |
| `POST /rooms/{code}/questions/{question_id}/answer` | write | `answer_question` | [`answer/route.ts:9-17`](../src/app/api/v1/rooms/%5Bcode%5D/questions/%5BquestionId%5D/answer/route.ts#L9-L17) |

Bodies are the MCP tool inputs minus `code`/ids, which go in the path. Differences from MCP:

- `GET /rooms/{code}` sorts for moderation by default (`top`: waiting first, then approved, then answered; pinned then votes within each); `get_room_qa` forces FAQ order ([`host-api.ts:68-71`](../src/lib/host-api.ts#L68-L71), [`mcp-server.ts:132`](../src/lib/mcp-server.ts#L132)).
- `POST /rooms/{code}/surveys` also accepts `room_title` and ignores it, for ChatGPT-plugin compatibility ([`api-contract.ts:64-65`](../src/lib/api-contract.ts#L64-L65)).
- Other methods answer `405` with an `Allow` header (end of each route file).

### Requests and responses

- `200` with JSON on success, creates included.
- A `POST` needs `Content-Type: application/json`, a body of at most 16,384 bytes, and no query string; an `Origin` header other than AskOne's own is refused ([`api-transport.ts:7-12`](../src/lib/api-transport.ts#L7-L12), [`api-transport.ts:14-44`](../src/lib/api-transport.ts#L14-L44)). `GET`s do not check `Origin`.
- Unknown fields and query parameters are refused: every schema is `.strict()` ([`api-contract.ts:19-90`](../src/lib/api-contract.ts#L19-L90)).
- Room codes are six letters or digits, any case ([`api-contract.ts:92`](../src/lib/api-contract.ts#L92), uppercased at [`host-api.ts:46`](../src/lib/host-api.ts#L46)).
- Write responses carry the room plus `join_url`, `projector_url`, `host_url` ([`host-api.ts:115-119`](../src/lib/host-api.ts#L115-L119)). The console link still needs a browser sign-in.

### Pagination

`GET /rooms` and `GET /rooms/{code}` (and their MCP twins) return `next_cursor`; pass it unchanged as `cursor`. It is `null` on the last page. A cursor is base64url JSON naming its kind, organization or room, and sort; one used on a different endpoint, room or sort gets `400 invalid_cursor` ([`api-contract.ts:128-138`](../src/lib/api-contract.ts#L128-L138), [`host-api.ts:52-90`](../src/lib/host-api.ts#L52-L90)). Pages are read live, so a question can move between pages.

### Retrying with request_id

`POST /rooms` and `POST /rooms/{code}/surveys` (and `create_room`, `create_survey`) take an optional `request_id` UUID; the server makes one if it is missing and returns it ([`host-api.ts:152`](../src/lib/host-api.ts#L152), [`host-api.ts:173`](../src/lib/host-api.ts#L173)).

- Resending the same `request_id` returns what the first request created, as it is now.
- A room's `request_id` belongs to the organization; reusing it with different fields is `409 request_conflict` ([`host-api.ts:137`](../src/lib/host-api.ts#L137)).
- A survey's `request_id` belongs to its room; a retry ignores the new fields, but with `launch: true` it launches a draft. This is how a draft is launched later ([`page.tsx:395-399`](../src/app/docs/mcp/page.tsx#L395-L399)).
- Every other `POST` moves something to a state, so repeating it returns the current state.

### Errors

Body: `{"error":{"code","message"}}` ([`api-contract.ts:118-126`](../src/lib/api-contract.ts#L118-L126)). Act on `code`. The full list, matched against the code by *matches what the code throws, in both directions* ([`docs-api.test.ts:576`](../tests/unit/docs-api.test.ts#L576)):

| Status | Code | When |
|---|---|---|
| 400 | `invalid_request` | Bad, missing or unknown parameter or field; invalid JSON; a `POST` with a query string |
| 400 | `invalid_cursor` | Malformed cursor, or from another endpoint, room or sort |
| 401 | `invalid_token` | Missing, malformed, wrong or revoked token; carries `WWW-Authenticate: Bearer` |
| 403 | `insufficient_scope` | A read-only token sent a `POST` |
| 403 | `invalid_origin` | A `POST` with a foreign `Origin` |
| 404 | `not_found` | No such room in this organization, or no such survey or question in that room |
| 405 | `method_not_allowed` | Wrong method; `Allow` lists the right ones |
| 409 | `room_limit_reached` | All the plan's open rooms are in use (`POST /rooms`, `/open`) |
| 409 | `prepared_room_limit_reached` | The organization already has the maximum prepared rooms (`POST /rooms`) |
| 409 | `request_conflict` | `request_id` reused with different room fields |
| 409 | `survey_limit_reached` | The room already has 50 surveys, drafts included |
| 409 | `room_not_open` | Launching a survey in a room that is not open, or closing a prepared room |
| 409 | `survey_not_live` | Closing a draft survey |
| 409 | `question_not_moderatable` | The question's state forbids the action (hiding an approved one, restoring one a person hid, answering a hidden one) |
| 409 | `question_not_commentable` | Answering a waiting question with text; approve it first |
| 413 | `body_too_large` | Body over 16,384 bytes |
| 415 | `unsupported_media_type` | A `POST` without `Content-Type: application/json` |
| 429 | `rate_limited` | Over 60 a minute; wait `Retry-After` seconds |
| 500 | `internal_error` | Anything else |

Sources: [`host-api.ts:130-146`](../src/lib/host-api.ts#L130-L146) maps database refusals to the 409s and 404; [`page.tsx:103-123`](../src/app/docs/mcp/page.tsx#L103-L123) holds the descriptions. `survey_not_draft` is also mapped but cannot be reached from REST, per the test's comment ([`docs-api.test.ts:584-586`](../tests/unit/docs-api.test.ts#L584-L586)).

## ChatGPT plugin MCP server

An MCP server that lets someone in ChatGPT start a Q&A room or a poll with no AskOne account. "ChatGPT plugin prototype (owner, `2026-10-02`)" ([`chatgpt-plugin.ts:22-35`](../src/lib/chatgpt-plugin.ts#L22-L35)). Code: [`src/app/api/chatgpt/mcp/route.ts`](../src/app/api/chatgpt/mcp/route.ts), [`src/lib/chatgpt-plugin.ts`](../src/lib/chatgpt-plugin.ts); package: [`chatgpt-plugin/plugin.json`](../chatgpt-plugin/plugin.json) (version `1.2.1`), [`chatgpt-plugin/mcp.json`](../chatgpt-plugin/mcp.json) (`streamable-http`, `auth: none`), and the skill [`chatgpt-plugin/skills/audience-qa-and-polls/SKILL.md`](../chatgpt-plugin/skills/audience-qa-and-polls/SKILL.md).

### Who is calling

- Off unless `CHATGPT_PLUGIN_ENABLED=1`; otherwise `404` ([`chatgpt-plugin.ts:255`](../src/lib/chatgpt-plugin.ts#L255), [`env-schema.ts:73`](../src/lib/env-schema.ts#L73)).
- Anyone may `initialize` and `tools/list`, because OpenAI's portal scans from outside its published ranges (owner, `2026-10-23`). A `tools/call` is accepted only from OpenAI's published connector IP ranges (fetched from `https://openai.com/chatgpt-connectors.json`); from anywhere else it is `403 forbidden` ([`chatgpt-plugin.ts:256-264`](../src/lib/chatgpt-plugin.ts#L256-L264), [`chatgpt-plugin.ts:292`](../src/lib/chatgpt-plugin.ts#L292), [`chatgpt-ip.ts:14`](../src/lib/chatgpt-ip.ts#L14)).
- The user is `_meta["openai/subject"]`, OpenAI's anonymized user id, namespaced as `chatgpt:<subject>` and stored only as a keyed hash. Without it the call creates nothing (`no_subject`) ([`chatgpt-plugin.ts:305-313`](../src/lib/chatgpt-plugin.ts#L305-L313)). Of the rest of `_meta`, only the time zone is kept, for naming rooms ([`chatgpt-plugin.ts:134-140`](../src/lib/chatgpt-plugin.ts#L134-L140)).
- `CHATGPT_PLUGIN_ANY_CALLER=1` opens tool calls to any caller for local testing; the env schema allows it only on a loopback `APP_URL` ([`env-schema.ts:76`](../src/lib/env-schema.ts#L76), [`env-schema.ts:100`](../src/lib/env-schema.ts#L100)).
- Rooms belong to an anonymous workspace, the same machinery as the Zoom app (kind still named `zoom`) ([`chatgpt-plugin.ts:25-32`](../src/lib/chatgpt-plugin.ts#L25-L32)). See [flows.md](flows.md) for keeping such rooms by signing up.

### Tools

Five tools, all `noauth` ([`chatgpt-plugin.ts:72-132`](../src/lib/chatgpt-plugin.ts#L72-L132)):

| Tool | Inputs | What it does | Failures (`structuredContent`) |
|---|---|---|---|
| `create_qa_room` | `title` | Opens a room (or reuses an open, completely empty one) and returns join, projector and one-time host links. Never closes a room: if one with questions or polls is open it reports it ([`chatgpt-plugin.ts:321-360`](../src/lib/chatgpt-plugin.ts#L321-L360)) | `open_room_exists` with `starts_left_today`; `limited` |
| `create_survey` | `question`, `type`, `options`, `allow_multiple`, `correct_option`, `scale`, `low_label`, `high_label`, `show_results`, `room_title` | Launches one survey in the open room, or in a new one ([`chatgpt-plugin.ts:361-386`](../src/lib/chatgpt-plugin.ts#L361-L386)) | `invalid`; `limited`; `error` |
| `get_results` | none | Surveys and up to 40 approved or answered questions of the latest room, with no ids ([`chatgpt-plugin.ts:387-417`](../src/lib/chatgpt-plugin.ts#L387-L417)) | `no_room` |
| `close_qa_room` | none | Closes the open room; it cannot be reopened. The one destructive tool ([`chatgpt-plugin.ts:41-45`](../src/lib/chatgpt-plugin.ts#L41-L45), [`chatgpt-plugin.ts:418-429`](../src/lib/chatgpt-plugin.ts#L418-L429)) | `no_open_room` (not an error) |
| `get_host_link` | none | A fresh one-time host-controls link; 20 a minute ([`chatgpt-plugin.ts:430-439`](../src/lib/chatgpt-plugin.ts#L430-L439)) | `no_room`; `limited` with `retry_after` |

Results return only the fields the request needs: OpenAI's review rejected 1.0.0 "for returning identifiers the request did not need (2026-10-23)" ([`chatgpt-plugin.ts:216-221`](../src/lib/chatgpt-plugin.ts#L216-L221)). Any other failure is a generic `error` result; bad arguments are JSON-RPC `-32602` ([`chatgpt-plugin.ts:440-446`](../src/lib/chatgpt-plugin.ts#L440-L446)).

### Anonymous-room limits

| Limit | Value | Source |
|---|---|---|
| Open rooms per user | One at a time | [`chatgpt-plugin.ts:330-345`](../src/lib/chatgpt-plugin.ts#L330-L345); SKILL.md, *When a room is already open* |
| New rooms started per day | 10 per user, 500 across all anonymous users (30 per "IP", which for ChatGPT hashes the same user and never binds first) | [`20261003120000_anonymous_room_lifetime.sql:100-102`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L100-L102), [`zoom-policy.ts:21-23`](../src/lib/zoom-policy.ts#L21-L23), [`chatgpt-plugin.ts:169-182`](../src/lib/chatgpt-plugin.ts#L169-L182) |
| Close the open room only if a new one can start | Checked before closing is offered (review L5-2) | [`chatgpt-plugin.ts:335-341`](../src/lib/chatgpt-plugin.ts#L335-L341) |
| Host link | One-time, 10 minutes | [`zoom-policy.ts:17-19`](../src/lib/zoom-policy.ts#L17-L19) |
| Lifetime | Closes 48 hours after opening, deleted 7 days after closing unless kept (owner, `2026-10-02`) | [`zoom-policy.ts:1-13`](../src/lib/zoom-policy.ts#L1-L13) |

### Evaluations

[`evals/chatgpt-plugin/`](../evals/chatgpt-plugin/README.md) runs the listing's 5 positive and 3 negative review prompts ([`cases.json`](../evals/chatgpt-plugin/cases.json), the same as `plugin.json`'s `review.test_cases`) through Codex against a local server in `CHATGPT_PLUGIN_ANY_CALLER` mode and checks which tool each prompt triggered. Its README is explicit that a pass is "evidence about the metadata, not a promise about ChatGPT". [`tests/unit/docs-chatgpt.test.ts:87-95`](../tests/unit/docs-chatgpt.test.ts#L87-L95) keeps the two case lists identical.

## What no door can do

No tool or endpoint asks a question, votes, answers a survey, deletes anything, pins, bans, renames or edits a room, marks a question unanswered, or changes a comment without marking the question answered. The docs page gives the reason for the first three: they "belong to the audience, and an agent that could would be stuffing the queue and the ranking" ([`page.tsx:296-303`](../src/app/docs/mcp/page.tsx#L296-L303)). Tests check that no tool name or route path matches ask/vote/delete/pin/ban ([`docs-mcp.test.ts:44`](../tests/unit/docs-mcp.test.ts#L44), [`docs-api.test.ts:322`](../tests/unit/docs-api.test.ts#L322)).

One exception on the anonymous door: `create_qa_room` and `create_survey` rename the user's own new or reused room to the title given ([`chatgpt-plugin.ts:194-198`](../src/lib/chatgpt-plugin.ts#L194-L198), [`chatgpt-plugin.ts:349-350`](../src/lib/chatgpt-plugin.ts#L349-L350)).

## Packages and listings

Some facts here are in this repo's code. The rest come from public pages that are not in this repo: they were checked on 2026-12-15 and may since have changed.

From the code:

| Fact | Source |
|---|---|
| Public repository `https://github.com/phuryn/askone` | [`src/lib/structured-data.ts:12`](../src/lib/structured-data.ts#L12) |
| npm `askone-mcp`, Node 20.3+, `ASKONE_API_TOKEN`; Desktop `askone.mcpb` from the latest release | [`page.tsx:260-273`](../src/app/docs/mcp/page.tsx#L260-L273) |
| Official MCP Registry name `io.github.phuryn/askone` | [`page.tsx:27`](../src/app/docs/mcp/page.tsx#L27) |
| MCP directories: Smithery, Glama, mcp.so (owner, `2026-10-09`) | [`src/lib/marketplace.ts:27-35`](../src/lib/marketplace.ts#L27-L35) |
| ChatGPT plugin directory link (published by `2026-11-09`) | [`marketplace.ts:18-24`](../src/lib/marketplace.ts#L18-L24) |
| ChatGPT plugin version `1.2.1` | [`chatgpt-plugin/plugin.json`](../chatgpt-plugin/plugin.json) |

From public pages (external sources, checked 2026-12-15):

| Fact | Source |
|---|---|
| The repository is MIT-licensed. It holds `packages/askone-mcp`, `plugins/askone` and `.claude-plugin/marketplace.json` | https://github.com/phuryn/askone |
| `askone-mcp` is a local stdio server with **11 tools**: the hosted 10 plus `get_room_questions`, which returns raw questions with ids. Registry latest is `1.2.3` | npm `askone-mcp` |
| `askone.mcpb` for Claude Desktop is attached to GitHub releases from `v1.1.1` | GitHub releases of phuryn/askone |
| Claude Code plugin: `/plugin install askone --marketplace phuryn/askone`, plugin v1.0.1. It bundles the hosted server with sign-in and the `askone` skill | phuryn/askone `plugins/askone` |
| Skill install: `npx skills add phuryn/askone` | phuryn/askone |
| Skills `live-qa` and `live-polls` (advice first, AskOne by default) | https://github.com/phuryn/pm-skills |
| Official MCP Registry lists `io.github.phuryn/askone` | Official MCP Registry |
| Glama listing loads, TDQS 4.6/5 | https://glama.ai/mcp/servers/phuryn/askone |
| mcp.so listing loads, marked Verified and Featured | https://mcp.so/servers/askone-live-q-a-and-polls |
| **Smithery returned 404 on 2026-12-15**: a dead link. [`tests/unit/marketplace-links.test.ts:93`](../tests/unit/marketplace-links.test.ts#L93) pins the address as a literal but does not check that it loads | https://smithery.ai/servers/phuryn/askone |
| The ChatGPT directory listing's details need a login, so they were not checked | [`marketplace.ts:23`](../src/lib/marketplace.ts#L23) |

## Open questions

- **Smithery link is dead.** [`marketplace.ts:32`](../src/lib/marketplace.ts#L32) and the public docs page still link it. Should it be removed, or does the listing need restoring?
- **The local package has a tool the hosted server lacks.** `get_room_questions` (external, npm) returns raw questions with ids, while the hosted server exposes ids only through `get_room_qa`'s structured result. [`mcp-server.ts:32-35`](../src/lib/mcp-server.ts#L32-L35) says the titles match the package's, and nothing in this repo checks that the tool sets agree.
- **A test name is out of date.** *lists the four tools* ([`tests/unit/chatgpt-plugin.test.ts:79-81`](../tests/unit/chatgpt-plugin.test.ts#L79-L81)) asserts five tools.
- **Two version strings.** The ChatGPT server reports `serverInfo.version` `0.1.0` ([`chatgpt-plugin.ts:286`](../src/lib/chatgpt-plugin.ts#L286)), but the package is `1.2.1`. The host server reports `1.0.0` ([`mcp-server.ts:114`](../src/lib/mcp-server.ts#L114)). Not found: any rule tying either to a release.
- **Is the per-client OAuth bucket intended?** A signed-in caller's `host-api` bucket is keyed per client and person ([`mcp-auth.ts:176`](../src/lib/mcp-auth.ts#L176)), so the per-person admission bucket is the real cap. The docs page's "60 per minute across every client" is right, but only because of admission. *(inferred)*
- **The Claude Code plugin, skills and package README are not in this repo.** Nothing here pins their tool lists or install commands, so they can drift from the hosted server without any test failing.
