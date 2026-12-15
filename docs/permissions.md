# Permissions

Who can do what in AskOne, how the server works out who each caller is, and which line of code refuses them. Everything here was read from the code. Anything marked *(inferred)* was worked out from the code but not stated in it.

**Related:** [architecture.md](architecture.md) (request paths, credentials, rate limits), [api.md](api.md) (every REST endpoint and MCP tool and its errors), [flows.md](flows.md) (opening, closing and keeping rooms), [integrations.md](integrations.md) (Clerk, Zoom, Google, OpenAI), [product/glossary.md](product/glossary.md).

## The model in one paragraph

Member permissions are seven strings. Two Clerk roles map onto them, and nothing else grants them ([`src/lib/authz.ts:15-48`](../src/lib/authz.ts#L15-L48)). Every member action first looks up the room from its URL code or id, then finds the workspace that owns the room, then checks the caller's role in *that* workspace. The caller's currently active organization is not enough ([`src/lib/authz.ts:7-9`](../src/lib/authz.ts#L7-L9)). In the code's words, the comparison at [`src/lib/authz.ts:78-82`](../src/lib/authz.ts#L78-L82) is "the whole cross-tenant boundary". The audience, the anonymous meeting hosts and API callers each use their own credential, and none of those credentials is a Clerk role. Bearer API routes and `/embed` skip Clerk entirely ([`src/proxy.ts:7-22`](../src/proxy.ts#L7-L22)).

## Roles and identities

Each kind of caller has its own credential, and its rights come from a different place. In the table, "Scope comes from" says what the server trusts to decide what the caller may do.

| Identity | Credential | Scope comes from | Checked in |
|---|---|---|---|
| **Admin** (`org:admin`) | Clerk session | Clerk's verified session claims (`userId`, `orgId`, `orgRole`) via `auth()`. Nothing else reads a claim ([`src/lib/session.ts:5-28`](../src/lib/session.ts#L5-L28)). The role maps to all seven permissions | [`src/lib/authz.ts:38-46`](../src/lib/authz.ts#L38-L46), [`:94-97`](../src/lib/authz.ts#L94-L97) |
| **Moderator** (`org:moderator`) | Clerk session | As for Admin. Gets `room:read`, `question:moderate`, `participant:ban` and `survey:manage` | [`src/lib/authz.ts:47`](../src/lib/authz.ts#L47) |
| Any other Clerk role, or no active organization | Clerk session | Nothing. "A new Clerk role is not a new capability until someone adds it" | [`src/lib/authz.ts:87-97`](../src/lib/authz.ts#L87-L97); `currentWorkspace` returns null ([`src/lib/rooms.ts:280-282`](../src/lib/rooms.ts#L280-L282)) |
| **Audience** | Signed, httpOnly visitor cookie (`askone_embed_visitor` inside embeds). Only its SHA-256 is stored | The database: one `participants` row per token hash per room. Bans are keyed by hash ([`src/lib/visitor.ts:16-27`](../src/lib/visitor.ts#L16-L27)). The cookie "proves 'same visitor as before', nothing more" | `requireVisitor` → SQL `join_room` ([`src/lib/visitor.ts:72-91`](../src/lib/visitor.ts#L72-L91)) |
| **Projector** | None | Public. Its query passes no visitor, so it shows only approved and answered questions (`2026-09-04`) | `projectorView` ([`src/lib/rooms.ts:406-425`](../src/lib/rooms.ts#L406-L425)); `ROOM_ACTIONS` marks it as the one public action ([`src/components/screens/room-actions.ts:18`](../src/components/screens/room-actions.ts#L18)) |
| **Zoom host** | Signed `askone_zoom_host` cookie holding a keyed hash of the Zoom user id, minted from Zoom's encrypted app context | The database: `workspaces.kind='zoom'` row whose `zoom_user_hash` matches the cookie ([`src/lib/zoom-host.ts:79-84`](../src/lib/zoom-host.ts#L79-L84)) | `refreshZoomHostCookie` ([`src/lib/zoom-host-cookie.ts:14-40`](../src/lib/zoom-host-cookie.ts#L14-L40)); `requireZoomHost` ([`src/lib/zoom-host.ts:86-100`](../src/lib/zoom-host.ts#L86-L100)) |
| **Meet host** | `askone_meet_host` cookie after Sign in with Google, for the hash of `google:<sub>` | The database, as for Zoom | [`src/lib/zoom-host.ts:60-66`](../src/lib/zoom-host.ts#L60-L66); [`src/app/embed/meet/sign-in/route.ts:19-25`](../src/app/embed/meet/sign-in/route.ts#L19-L25) |
| **Slides presenter** | Google's add-on system token **and** the user's ID token, verified on every call | The hash of `google:<sub>`, so it is the same anonymous workspace as Meet | `verifySlidesCaller` ([`src/lib/google-slides-auth.ts:13-30`](../src/lib/google-slides-auth.ts#L13-L30)) |
| **ChatGPT user** | OpenAI's `_meta["openai/subject"]`, trusted only on requests from OpenAI's published IP ranges | The keyed hash of `chatgpt:<subject>`, stored as a `kind='zoom'` workspace ([`src/lib/chatgpt-plugin.ts:22-34`](../src/lib/chatgpt-plugin.ts#L22-L34)) | [`src/lib/chatgpt-plugin.ts:255-311`](../src/lib/chatgpt-plugin.ts#L255-L311) |
| **API token** (`ask_…`) | Bearer token. Its id (`kid`) is looked up in `api_tokens` and its secret compared against a peppered hash | The token's database row: `workspace_id` and `scopes`. No session, cookie or caller-supplied workspace is read ([`src/lib/api-tokens.ts:54-76`](../src/lib/api-tokens.ts#L54-L76)) | `requireApiToken`; `requireApiWrite` ([`src/lib/api-tokens.ts:15-18`](../src/lib/api-tokens.ts#L15-L18)) |
| **MCP OAuth sign-in** | A Clerk OAuth access token (JWT) | Verified token claims (`sub`, `org_id`, scopes). The role is then fetched live from Clerk's membership API on every request, with no cache ([`src/lib/mcp-auth.ts:131-144`](../src/lib/mcp-auth.ts#L131-L144)). **Admins only** | `requireMcpPrincipal` ([`src/lib/mcp-auth.ts:158-190`](../src/lib/mcp-auth.ts#L158-L190)) |

### API token scopes

- There are two scopes, `rooms:read` and `rooms:write` ([`src/lib/api-contract.ts:6`](../src/lib/api-contract.ts#L6)). A new token always gets both: minting accepts only that exact pair ([`src/lib/api-contract.ts:11`](../src/lib/api-contract.ts#L11)), and the screen sends both ([`src/components/screens/ApiTokens.tsx:48-49`](../src/components/screens/ApiTokens.tsx#L48-L49)). Test: *refuses unknown/duplicate/empty scopes and invalid names at mint* ([`tests/unit/api-token.test.ts:36`](../tests/unit/api-token.test.ts#L36)).
- Every bearer call needs `rooms:read` ([`src/lib/api-tokens.ts:68`](../src/lib/api-tokens.ts#L68)). Every write needs `rooms:write` ([`src/lib/api-transport.ts:31-34`](../src/lib/api-transport.ts#L31-L34), [`src/lib/host-api.ts:121-122`](../src/lib/host-api.ts#L121-L122)).
- **Read-only tokens** hold only `rooms:read`. The public docs say they were "created before 6 October 2026" ([`src/app/docs/mcp/page.tsx:326`](../src/app/docs/mcp/page.tsx#L326)). That matches the first write migration, `20261006072323_l8_host_api_writes.sql` *(inferred from the date in its file name)*. A token's scopes can never change, because a trigger blocks any update to them ([`supabase/migrations/20260921100000_host_api_tokens.sql:19-33`](../supabase/migrations/20260921100000_host_api_tokens.sql#L19-L33)). To get write access, create a new token ([`src/components/screens/ApiTokens.tsx:70`](../src/components/screens/ApiTokens.tsx#L70)). Test: *denies all writes with a read-only token before any workspace/room read* ([`tests/unit/api-handlers.test.ts:53`](../tests/unit/api-handlers.test.ts#L53)).

### MCP OAuth sign-in

- A bearer value starting `ask_` is treated as an API token. Anything else must be a Clerk OAuth JWT ([`src/lib/mcp-auth.ts:162-165`](../src/lib/mcp-auth.ts#L162-L165)).
- The token must name an organization (`org_id`) and carry the `user:org:read` scope, and that organization must already exist as an AskOne workspace ([`src/lib/mcp-auth.ts:169-174`](../src/lib/mcp-auth.ts#L169-L174)).
- The caller must hold `token:manage` in that workspace, which only admins have. **A moderator is refused** with `403 admin_required` ([`src/lib/mcp-auth.ts:182-186`](../src/lib/mcp-auth.ts#L182-L186)).
- An admitted caller gets both scopes for that one organization ([`src/lib/mcp-auth.ts:189`](../src/lib/mcp-auth.ts#L189)). From there it is the same principal as an API token, so every tool runs through `host-api.ts`.
- Tests: *admits an admin to exactly the selected organization with both API scopes* and *rechecks removal/demotion on every request and fails closed on Clerk outages* ([`tests/unit/mcp-oauth.test.ts:48`](../tests/unit/mcp-oauth.test.ts#L48), [`:92`](../tests/unit/mcp-oauth.test.ts#L92)).

### Anonymous hosts (Zoom, Meet, Slides, ChatGPT)

- Their workspaces have no Clerk owner, so they grant no member permission "even if an inconsistent row were supplied" ([`src/lib/authz.ts:11-13`](../src/lib/authz.ts#L11-L13)). Test: *grants no Clerk permission in an anonymous Zoom workspace, even with a forged matching organization* ([`tests/unit/authz.test.ts:102`](../tests/unit/authz.test.ts#L102)).
- Slides and ChatGPT hosts reach the full host panel through a one-time `/h/<ticket>` link. Redeeming it sets the Zoom-path host cookie in the browser ([`src/app/h/actions.ts:9-19`](../src/app/h/actions.ts#L9-L19), [`src/lib/zoom-host.ts:296-309`](../src/lib/zoom-host.ts#L296-L309)).
- Their rooms are created with fixed limits in SQL, never taken from a plan: 100 participants, AI moderation, an AI allowance of 1,000, no branding ([`supabase/migrations/20261003120000_anonymous_room_lifetime.sql:115-117`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L115-L117)).

## Permission matrix

This table answers "can this caller do this, and which code says no?". Columns: **Admin** and **Mod** (moderator) are signed-in members acting in the workspace that owns the room. **Audience** uses the visitor cookie. **Token R** is a read-only API token. **Token W** is a token with `rooms:write`. **MCP** is OAuth sign-in, which behaves exactly like Token W. **Anon host** is the Zoom or Meet host panel, which Slides and ChatGPT hosts also reach through the `/h` link; their own tools are noted where they differ.

Where a cell says "No", the enforcing check is the one in the same row's "Yes" cell, unless the cell names another. `A:` is short for [`src/app/actions.ts`](../src/app/actions.ts) and `H:` for [`src/lib/host-api.ts`](../src/lib/host-api.ts).

### Rooms

| Operation | Admin | Mod | Audience | Token R | Token W / MCP | Anon host |
|---|---|---|---|---|---|---|
| See rooms list and console | Yes: `room:read` ([`src/lib/rooms.ts:312`](../src/lib/rooms.ts#L312), [`:442`](../src/lib/rooms.ts#L442)) | Yes, same | Public room page only (`public_room_snapshot`) | Yes: query scoped to the token's workspace ([H:52-66](../src/lib/host-api.ts#L52-L66)) | Yes | Own rooms only ([`src/lib/zoom-host.ts:176-200`](../src/lib/zoom-host.ts#L176-L200)) |
| Create (open now or prepare) | Yes: `room:manage` ([A:133](../src/app/actions.ts#L133)) + SQL `open_room` / `prepare_room` limits | No: `NotAllowed` thrown | No | No: `403 insufficient_scope` | Yes: [H:148](../src/lib/host-api.ts#L148) → SQL `api_create_room` | Yes, one open room at a time: `start_zoom_room` ([`src/lib/zoom-host.ts:108-150`](../src/lib/zoom-host.ts#L108-L150)); ChatGPT `create_qa_room`; Slides `start` |
| Duplicate | Yes: `room:manage` via `preparedRoomAccess` ([A:101-104](../src/app/actions.ts#L101-L104), [A:335-345](../src/app/actions.ts#L335-L345)) | No, answered as 404 | No | No endpoint | No endpoint | No |
| Open a prepared room / reopen a closed one | Yes: [A:205-208](../src/app/actions.ts#L205-L208), [A:504](../src/app/actions.ts#L504) + SQL open limit | No | No | No | Yes: [H:243](../src/lib/host-api.ts#L243) → `api_open_room` | No reopen function found; the ChatGPT code says its host "cannot reopen" ([`src/lib/chatgpt-plugin.ts:41-43`](../src/lib/chatgpt-plugin.ts#L41-L43)) |
| Close | Yes: [A:471](../src/app/actions.ts#L471) | No | No | No | Yes: [H:186](../src/lib/host-api.ts#L186) (sends no email) | Yes: `close_zoom_room` checks the hash owns the room ([`src/lib/zoom-host.ts:234-239`](../src/lib/zoom-host.ts#L234-L239)); ChatGPT `close_qa_room`; Slides `close` |
| Keep (move anonymous rooms into an organization) | Yes, as admin of the target org: [`src/lib/zoom-keep.ts:22`](../src/lib/zoom-keep.ts#L22) + SQL `keep_zoom_rooms` | No: "Choose an organization where you can manage rooms." ([`src/app/keep/actions.ts:22`](../src/app/keep/actions.ts#L22)) | No | No | No | Issues the one-time keep ticket only ([`src/lib/zoom-host.ts:251-275`](../src/lib/zoom-host.ts#L251-L275)) |
| Delete | Prepared rooms only: [A:323-330](../src/app/actions.ts#L323-L330) + SQL `delete_prepared_room` | No | No | No endpoint | No endpoint | No. Rooms are purged 7 days after closing ([`supabase/migrations/20261003120000_anonymous_room_lifetime.sql:136`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L136)) |
| Rename, schedule, moderation mode | Yes: `roomSettingsAccess` → `room:manage` ([A:313-321](../src/app/actions.ts#L313-L321)) | No, answered as 404 | No | No | Name, description and mode at creation only (`apiCreateRoomInput`) | ChatGPT renames its own new room at creation ([`src/lib/chatgpt-plugin.ts:194-198`](../src/lib/chatgpt-plugin.ts#L194-L198)) |
| Room description | Yes: [A:540](../src/app/actions.ts#L540), "nothing a moderator may open, close or rename, they may not describe either" ([A:527-531](../src/app/actions.ts#L527-L531)) | No | No | No | At creation | No |

### Questions

| Operation | Admin | Mod | Audience | Token R | Token W / MCP | Anon host |
|---|---|---|---|---|---|---|
| Ask | Only as a visitor, with a visitor cookie *(inferred)* | Only as a visitor *(inferred)* | Yes: `requireVisitor` ([A:728](../src/app/actions.ts#L728)) → SQL `ask_question` → `lock_participant` | No: "Asking questions and voting belong to the audience" ([`src/lib/mcp-server.ts:115`](../src/lib/mcp-server.ts#L115)) | No | No |
| Vote | Only as a visitor *(inferred)* | Only as a visitor *(inferred)* | Yes, on approved questions and on their own pending ones: SQL `set_vote` ([`supabase/migrations/20260915195736_secure_live_qa.sql:140-149`](../supabase/migrations/20260915195736_secure_live_qa.sql#L140-L149)) | No | No | No |
| Approve, hide, send back to queue | Yes: `question:moderate` ([A:591](../src/app/actions.ts#L591)) → SQL `set_question_status` | Yes | No | No | Approve or hide only: `api_moderate_question` ([`supabase/migrations/20261006080002_l8_host_api_lifecycle.sql:20-37`](../supabase/migrations/20261006080002_l8_host_api_lifecycle.sql#L20-L37)) | Approve or hide pending questions: `moderate_zoom_question` ([`supabase/migrations/20261001120000_anonymous_zoom_rooms.sql:198-218`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L198-L218)) |
| Pin | Yes: [A:972](../src/app/actions.ts#L972) | Yes | No | No | No tool | No function found |
| Mark answered or unanswered | Yes: via `moderate` ([A:932-934](../src/app/actions.ts#L932-L934), [A:964-966](../src/app/actions.ts#L964-L966)) | Yes | No | No | Mark answered only, never unanswered: `api_answer_question` ([H:229](../src/lib/host-api.ts#L229)) | No function found |
| Comment (written answer) | Yes: [A:945](../src/app/actions.ts#L945) → SQL `save_question_answer` | Yes | No | No | Yes, as `answer` text on `answer_question` | No |

Tests: *refuses cross-workspace ban, pin and answer before a write* and *lets moderators pin and answer* ([`tests/unit/actions-security.test.ts:42`](../tests/unit/actions-security.test.ts#L42), [`:50`](../tests/unit/actions-security.test.ts#L50)).

### Participants

| Operation | Admin | Mod | Audience | Token R | Token W / MCP | Anon host |
|---|---|---|---|---|---|---|
| Ban (24 hours, across every room the workspace owns, and hides their questions) | Yes: `participant:ban` ([A:625](../src/app/actions.ts#L625)) → SQL `ban_participant` | Yes | No | No | No tool | No |
| Set own display name | No | No | Yes, screened in every room ([A:822-893](../src/app/actions.ts#L822-L893)) | No | No | No |

### Surveys

| Operation | Admin | Mod | Audience | Token R | Token W / MCP | Anon host |
|---|---|---|---|---|---|---|
| Create, edit, launch, close, delete, show or hide results, hide a word-cloud entry | Yes: `survey:manage` via `surveyAccess` ([A:357-373](../src/app/actions.ts#L357-L373)) | Yes | No | No | Create (optionally launched) and close (optionally with `show_results`) only: [H:168](../src/lib/host-api.ts#L168), [H:202](../src/lib/host-api.ts#L202). No edit or delete tool | Yes, all of them: `zoomSurveyRoom` → `requireZoomHost(code)` ([`src/lib/zoom-host.ts:330-335`](../src/lib/zoom-host.ts#L330-L335)). ChatGPT can only create a survey and launch it at once |
| Answer | No | No | Yes: [A:649](../src/app/actions.ts#L649), [A:682](../src/app/actions.ts#L682). SQL ties the participant to the survey's room | No | No | No |
| Read results | Yes (`survey:manage`, [`src/lib/member-surveys.ts:15`](../src/lib/member-surveys.ts#L15); closed-room report `room:read`, [`src/lib/member-room-report.ts:14`](../src/lib/member-room-report.ts#L14)) | Yes | Only when the results are public | Yes: [H:94](../src/lib/host-api.ts#L94) | Yes | Yes; ChatGPT `get_results` reads the latest room |

### Organization settings

| Operation | Admin | Mod | Audience | Tokens / MCP | Anon host |
|---|---|---|---|---|---|
| Organization logo (upload, remove) | Yes: `room:manage` ([`src/app/logo-actions.ts:27`](../src/app/logo-actions.ts#L27)). It appears publicly only in rooms opened with the branding entitlement (see below) | No. Test: *refuses a moderator and scopes repeatable removal to the current workspace* ([`tests/unit/branding.test.ts:62`](../tests/unit/branding.test.ts#L62)) | No | No | No |
| API tokens (list, create, revoke) | Yes: `token:manage` ([`src/app/token-actions.ts:21`](../src/app/token-actions.ts#L21); rechecked in [`src/lib/api-tokens.ts:21`](../src/lib/api-tokens.ts#L21), [`:29`](../src/lib/api-tokens.ts#L29), [`:43`](../src/lib/api-tokens.ts#L43)) | No | No | No | No |
| Members (invite, change role, remove) | Clerk's own organization profile. No AskOne code enforces this; it relies on Clerk's own role settings *(inferred)* | Same, Clerk-side | No | No | No |
| Plan (subscribe, change) | Clerk's Billing tab ([`src/components/screens/WorkspaceOrganizationSwitcher.tsx:29`](../src/components/screens/WorkspaceOrganizationSwitcher.tsx#L29)); its visibility is Clerk's *(inferred)* | Clerk-side | No | No | No |
| Invoices page and PDFs | Yes: `billing:manage` ([`src/app/invoice-page-actions.ts:21`](../src/app/invoice-page-actions.ts#L21), [`src/app/invoices/[documentId]/pdf/route.ts:14`](../src/app/invoices/%5BdocumentId%5D/pdf/route.ts#L14)). Owner, `2026-11-18`: "only admins can see and read billing" | No | No | No | No |

The custom pages in the organization menu are shown only to those with the right permission (`canBilling`, `canManage`, `canTokens`; [`src/components/screens/WorkspaceOrganizationSwitcher.tsx:30-40`](../src/components/screens/WorkspaceOrganizationSwitcher.tsx#L30-L40)). Hiding them is a convenience: every server action checks the permission again.

### Exports and email

| Operation | Admin | Mod | Audience | Tokens / MCP | Anon host |
|---|---|---|---|---|---|
| Q&A CSV, surveys CSV | Yes: `room:manage` ([`src/app/rooms/[code]/export/route.ts:15`](../src/app/rooms/%5Bcode%5D/export/route.ts#L15), [`…/export/surveys/route.ts:18`](../src/app/rooms/%5Bcode%5D/export/surveys/route.ts#L18)) | **No**: moderators get 404 | No | No CSV. The Q&A is readable as JSON or Markdown through `get_room_qa` | No |
| Retry the closing email | Only the admin who closed the room ([`src/app/email-actions.ts:16-24`](../src/app/email-actions.ts#L16-L24)) | No | No | No (`close_room` through the API sends no email) | No |

The pin that holds this table to the code: [`tests/unit/room-action-permissions.test.ts:72-100`](../tests/unit/room-action-permissions.test.ts#L72-L100) calls the real actions and export routes and checks that each calls exactly the permission declared in `ROOM_ACTIONS`.

## Row-level security vs code

Row-level security (RLS) is a database feature that limits which rows each database user can read or change. AskOne switches it on but does not use it to decide access: the server alone talks to the database, and the rules live in application code and SQL functions.

- RLS is on for every table with **zero policies**, which denies every database key except the secret one ([`supabase/migrations/20260827164434_phase1.sql:123-130`](../supabase/migrations/20260827164434_phase1.sql#L123-L130)). No migration contains `create policy` (searched all 45 migrations).
- The server holds the only client and the secret key, and "the tenant isolation is `authz.ts`, not RLS" ([`src/lib/db.ts:6-9`](../src/lib/db.ts#L6-L9)).
- SQL functions are `security invoker`. Each is revoked from `public, anon, authenticated` and granted only to `service_role` (for example [`supabase/migrations/20261006080002_l8_host_api_lifecycle.sql:75-82`](../supabase/migrations/20261006080002_l8_host_api_lifecycle.sql#L75-L82)).

### Where authorization lives in code

| Layer | File | What it checks |
|---|---|---|
| Member permission model | [`src/lib/authz.ts`](../src/lib/authz.ts) | `roleInWorkspace`, `hasPermission`, `requireWorkspaceAccess` |
| Clerk session | [`src/lib/session.ts`](../src/lib/session.ts) | The only place Clerk claims are read |
| Workspace and room resolution | [`src/lib/rooms.ts`](../src/lib/rooms.ts) | `currentWorkspace`, `resolveRoom`, `hostRoomView`, `listRooms` |
| Member mutations | [`src/app/actions.ts`](../src/app/actions.ts), [`token-actions.ts`](../src/app/token-actions.ts), [`logo-actions.ts`](../src/app/logo-actions.ts), [`email-actions.ts`](../src/app/email-actions.ts), [`invoice-page-actions.ts`](../src/app/invoice-page-actions.ts), [`keep/actions.ts`](../src/app/keep/actions.ts) | Each one: check the Origin, look up the room, check the permission (or the visitor), then write ([A:49-54](../src/app/actions.ts#L49-L54)) |
| Audience | [`src/lib/visitor.ts`](../src/lib/visitor.ts) | `requireVisitor`, which a member route never reads |
| Bearer API | [`src/lib/api-tokens.ts`](../src/lib/api-tokens.ts), [`src/lib/api-transport.ts`](../src/lib/api-transport.ts), [`src/lib/host-api.ts`](../src/lib/host-api.ts) | Token, scope, Origin; every room lookup is filtered by `workspace_id` ([H:40-49](../src/lib/host-api.ts#L40-L49)); writes require a `kind='organization'` workspace ([H:121-127](../src/lib/host-api.ts#L121-L127)) |
| MCP OAuth | [`src/lib/mcp-auth.ts`](../src/lib/mcp-auth.ts) | JWT, organization, live admin membership |
| Anonymous hosts | [`src/lib/zoom-host.ts`](../src/lib/zoom-host.ts), [`src/lib/google-slides-auth.ts`](../src/lib/google-slides-auth.ts), [`src/lib/chatgpt-plugin.ts`](../src/lib/chatgpt-plugin.ts) | Host hash, room ownership |
| Edge | [`src/proxy.ts`](../src/proxy.ts) | Attaches Clerk and sets the Content-Security-Policy; **grants nothing**. "Every protected thing checks for itself, where the data is" (`2026-08-27`) |

### SQL functions that enforce rules themselves

These functions refuse bad requests on their own, so a mistake in application code cannot get past them.

| Function (latest definition) | Rule it enforces |
|---|---|
| `join_room` ([`…temporary_bans_answered_queue.sql:52`](../supabase/migrations/20260919200000_temporary_bans_answered_queue.sql#L52)) | Refuses banned tokens (with an expiry), rooms that are not open, and joins past the participant cap. The room row is locked while counting |
| `lock_participant` ([`…temporary_bans_answered_queue.sql:31`](../supabase/migrations/20260919200000_temporary_bans_answered_queue.sql#L31)) | The participant must belong to the room, the room must be open, and the participant must not be banned. Used by `ask_question` and `set_vote` |
| `set_vote` ([`…secure_live_qa.sql:140`](../supabase/migrations/20260915195736_secure_live_qa.sql#L140)) | Votes only on approved questions, or on the voter's own pending ones |
| `public_room_snapshot` ([`…name_moderation.sql:71`](../supabase/migrations/20260921150000_name_moderation.sql#L71)) | What the audience sees: public rows plus the caller's own pending ones; the logo only if `branding_enabled` |
| `answer_survey` ([`…surveys_and_report.sql:203`](../supabase/migrations/20260916111649_surveys_and_report.sql#L203)), `answer_word_cloud` | The survey's room must match the participant's room (`PT404` otherwise; see [A:695-698](../src/app/actions.ts#L695-L698)) |
| `open_room` ([`…ai_moderation.sql:52`](../supabase/migrations/20260921120000_ai_moderation.sql#L52)), `open_prepared_room`, `reopen_room` ([`…room_branding.sql`](../supabase/migrations/20260921110000_room_branding.sql)) | The open-room limit (`room_limit_reached`, with the workspace row locked); stamps the participant cap and `branding_enabled` |
| `prepare_room`, `duplicate_room` ([`…ai_moderation.sql:85`](../supabase/migrations/20260921120000_ai_moderation.sql#L85), [`:160`](../supabase/migrations/20260921120000_ai_moderation.sql#L160)) | The prepared-room limit (`prepared_room_limit_reached`; 20 rooms, [`src/lib/limits.ts:16`](../src/lib/limits.ts#L16)) |
| `set_question_status`, `save_question_answer` ([`…question_comments.sql:50`](../supabase/migrations/20260925090000_question_comments.sql#L50), [`:18`](../supabase/migrations/20260925090000_question_comments.sql#L18)), `set_question_pinned` | The question must be in the given room, and the status change must be allowed (`question_not_moderatable`, `question_not_commentable`) |
| `ban_participant` ([`…ban_reaches_hidden_rows.sql:23`](../supabase/migrations/20260921120003_ban_reaches_hidden_rows.sql#L23)) | The participant must be in the room; the ban is keyed by workspace and token hash |
| `api_create_room`, `api_create_survey` ([`…l8_host_api_writes.sql`](../supabase/migrations/20261006072323_l8_host_api_writes.sql)); `api_open_room`, `api_close_survey`, `api_moderate_question`, `api_answer_question` ([`…l8_host_api_lifecycle.sql`](../supabase/migrations/20261006080002_l8_host_api_lifecycle.sql)) | The room must belong to `p_workspace_id`, and that workspace must be `kind='organization'`. Otherwise `room_not_found` / `workspace_not_found` |
| `start_zoom_room`, `close_zoom_room`, `moderate_zoom_question`, `zoom_host_panel`, `issue_zoom_keep_ticket` ([`…anonymous_zoom_rooms.sql`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql), [`…anonymous_room_lifetime.sql`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql)) | The room must belong to the `kind='zoom'` workspace with this `zoom_user_hash` |
| `keep_zoom_rooms` ([`…anonymous_zoom_rooms.sql:245`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L245)) | The ticket must be single-use and unexpired; the target must be an organization; applies the target's open-room limit. It "never accept[s] a Zoom cookie on the member surface" |
| `check_api_token_immutable` ([`…host_api_tokens.sql:20`](../supabase/migrations/20260921100000_host_api_tokens.sql#L20)) | A token's scopes and workspace never change, and a revoked token stays revoked |
| `consume_action_limit` ([`…secure_live_qa.sql:22`](../supabase/migrations/20260915195736_secure_live_qa.sql#L22)) | Rate limit buckets per workspace and actor (see [architecture.md](architecture.md)) |

## Plan limits that act like permissions

What an organization's plan allows works like a permission: over the limit, the request is refused. Plan rules gate on Clerk **features**, never on plan names ([`src/lib/plan.ts:1-18`](../src/lib/plan.ts#L1-L18)). A missing or misspelled feature "can only ever *lower* what someone may do" ([`src/lib/plan.ts:27-28`](../src/lib/plan.ts#L27-L28)).

| Feature slug | Free | Premium | Enforced in |
|---|---|---|---|
| `rooms_10` → open rooms per workspace | 1 | 10 | SQL `open_room` / `open_prepared_room` / `reopen_room` / `api_open_room` / `keep_zoom_rooms`, with the limit passed from [A:179](../src/app/actions.ts#L179), [A:213](../src/app/actions.ts#L213), [A:510](../src/app/actions.ts#L510) |
| `participants_1000` → participants per room | 100 | 1,000 | Stamped on the room when it opens; checked in SQL `join_room` |
| `branding` → organization logo instead of AskOne's line | no | yes | `branding_enabled` stamped when the room opens ([`…room_branding.sql:1-2`](../supabase/migrations/20260921110000_room_branding.sql#L1-L2)). The snapshot returns the logo only when it is true ([`…name_moderation.sql:88`](../supabase/migrations/20260921150000_name_moderation.sql#L88)). Uploading a logo is not gated by plan |
| `ai_questions_10000` → daily AI classifications | 1,000 | 10,000 | Stamped as `ai_question_allowance`; never shown on screen ([`src/lib/plan.ts:41-43`](../src/lib/plan.ts#L41-L43)) |

Values: [`src/lib/plan.ts:47-63`](../src/lib/plan.ts#L47-L63). Each feature is granted on its own ([`src/lib/plan.ts:69-84`](../src/lib/plan.ts#L69-L84)). Test: *grants the rooms without the participants, and the other way round* ([`tests/unit/plan.test.ts:44`](../tests/unit/plan.test.ts#L44)).

Where the entitlements come from:

- **Members**: Clerk's `has({ feature })` on the verified session ([`src/lib/session.ts:30-36`](../src/lib/session.ts#L30-L36)).
- **API tokens and MCP**: there is no session, so the organization's subscription is read from Clerk's Backend API. On any error it falls back to Free ([`src/lib/api-entitlements.ts:69-78`](../src/lib/api-entitlements.ts#L69-L78)).
- **Anonymous rooms**: fixed Free values set in SQL (see [Anonymous hosts](#anonymous-hosts-zoom-meet-slides-chatgpt)).

Limits apply when a room opens. A room keeps the cap and branding it opened with until it is reopened, which stamps them again *(inferred from the SQL `update … set … branding_enabled` on reopen, [`…room_branding.sql:79`](../supabase/migrations/20260921110000_room_branding.sql#L79))*. A refusal at the limit reads "You already have a room open — close it first. Free is one room at a time." ([A:926-930](../src/app/actions.ts#L926-L930)), or `409 room_limit_reached` over the API ([H:129-142](../src/lib/host-api.ts#L129-L142)).

## Deny cases

The rule throughout: **a room the caller may not touch looks the same as a room that does not exist.** Header comment: "A refusal a person can act on comes back as `{ error }`; a refusal that means the caller is somewhere they should not be is a 404 or a throw" ([A:53-54](../src/app/actions.ts#L53-L54)).

| Caller and situation | What they get | Where |
|---|---|---|
| Member opens `/rooms/<code>` for another org's room, or an unknown code | 404, identical for both | [`src/app/rooms/[code]/page.tsx:16-36`](../src/app/rooms/%5Bcode%5D/page.tsx#L16-L36) |
| Member not signed in on `/rooms` or `/rooms/<code>` | Redirect to `/sign-in` | [`src/app/rooms/page.tsx:23`](../src/app/rooms/page.tsx#L23), [`src/app/rooms/[code]/page.tsx:30`](../src/app/rooms/%5Bcode%5D/page.tsx#L30) |
| Moderator or foreign member: duplicate, open prepared, rename, schedule, change moderation mode, delete, any survey action | 404 (`NotAllowed` turned into `notFound()`) | [A:335-345](../src/app/actions.ts#L335-L345), [A:357-373](../src/app/actions.ts#L357-L373) |
| Moderator or foreign member: create room, close, reopen, description, logo; foreign member: moderate, ban, pin, comment | `NotAllowed` is thrown and not caught, so the action fails with Next's generic server-action error *(inferred: no handler converts it)* | [A:133](../src/app/actions.ts#L133), [A:471](../src/app/actions.ts#L471), [A:504](../src/app/actions.ts#L504), [A:540](../src/app/actions.ts#L540), [A:591](../src/app/actions.ts#L591), [A:625](../src/app/actions.ts#L625) |
| Moderator or foreign member: export CSV | `404 Not found` with the same body as an unknown code, and no rate quota spent | [`src/app/rooms/[code]/export/route.ts:15`](../src/app/rooms/%5Bcode%5D/export/route.ts#L15); test *returns identical 404 bodies for another workspace's code and an unknown code, spending no quota* ([`tests/unit/export-routes.test.ts:25`](../tests/unit/export-routes.test.ts#L25)) |
| Non-admin on the API tokens page | "Could not complete the token change…" (a generic message); signed out: "Sign in to manage API tokens." | [`src/app/token-actions.ts:20`](../src/app/token-actions.ts#L20), [`:28-32`](../src/app/token-actions.ts#L28-L32) |
| Anyone but the closing admin retrying the close email | "Room not found." for both "not yours" and "missing"; another admin gets "Only the host who closed this room can retry its email." | [`src/app/email-actions.ts:14-24`](../src/app/email-actions.ts#L14-L24) |
| API: missing, wrong or revoked token | `401 invalid_token`, the same for all three | [`src/lib/api-tokens.ts:59-66`](../src/lib/api-tokens.ts#L59-L66) |
| API: read-only token sends a write | `403 insufficient_scope`, before any data is read | [`src/lib/api-tokens.ts:15-18`](../src/lib/api-tokens.ts#L15-L18) |
| API: another workspace's room code, survey or question id | `404 not_found`, the same as one that does not exist | [H:40-49](../src/lib/host-api.ts#L40-L49), [H:144](../src/lib/host-api.ts#L144) |
| API: browser Origin other than the app's | `403 invalid_origin` | [`src/lib/api-transport.ts:7-12`](../src/lib/api-transport.ts#L7-L12) |
| MCP OAuth: no org / no `user:org:read` / org unknown / not an admin | `403 organization_required` / `insufficient_scope` / `organization_not_found` / `admin_required` | [`src/lib/mcp-auth.ts:169-186`](../src/lib/mcp-auth.ts#L169-L186) |
| MCP OAuth: Clerk unreachable | `503 authorization_unavailable` (fails closed, never 401) | [`src/lib/mcp-auth.ts:101-106`](../src/lib/mcp-auth.ts#L101-L106), [`:140-143`](../src/lib/mcp-auth.ts#L140-L143) |
| ChatGPT plugin switched off | `404 not_found` | [`src/lib/chatgpt-plugin.ts:255`](../src/lib/chatgpt-plugin.ts#L255) |
| ChatGPT tool call from outside OpenAI's ranges | `403 forbidden`. Listing the tools stays open to anyone (owner, `2026-10-23`) | [`src/lib/chatgpt-plugin.ts:256-263`](../src/lib/chatgpt-plugin.ts#L256-L263), [`:292`](../src/lib/chatgpt-plugin.ts#L292) |
| Zoom/Meet panel without a valid host cookie | "Reload AskOne in your meeting to restore access to your rooms…" | [`src/app/embed/zoom/actions.ts:23`](../src/app/embed/zoom/actions.ts#L23) |
| Zoom/Meet panel: another host's room, or a missing one | "This room or waiting question is no longer available to you." for both | [`src/app/embed/zoom/actions.ts:24`](../src/app/embed/zoom/actions.ts#L24); test *refuses foreign and missing room codes identically* ([`tests/unit/zoom-host.test.ts:98`](../tests/unit/zoom-host.test.ts#L98)) |
| Audience: no cookie, banned, room full, closed | "Allow cookies…", a ban message with its expiry, "This room is full…", "This room is closed…" | [A:905-917](../src/app/actions.ts#L905-L917) |
| Audience votes on a question in another room, or one held in moderation | "That question is no longer accepting votes." It looks the same as a question that is not there | [A:807-813](../src/app/actions.ts#L807-L813) |

## Open questions

1. **Inconsistent refusals for members.** Some member actions turn `NotAllowed` into a 404 (`preparedRoomAccess`, `surveyAccess`), while `openRoom`, `closeRoom`, `reopenRoom`, `updateRoomDescription`, `moderate`, `banParticipant`, `setPinned`, `saveQuestionAnswer` and `saveWorkspaceLogo` let it escape ([`src/app/actions.ts`](../src/app/actions.ts), [`src/app/logo-actions.ts:27`](../src/app/logo-actions.ts#L27)). Which one is intended? I did not find what the client shows for the escaped error.
2. **Moderators cannot export.** CSV export requires `room:manage` ([`src/app/rooms/[code]/export/route.ts:15`](../src/app/rooms/%5Bcode%5D/export/route.ts#L15)), but moderators can read the same questions on screen (`room:read`). No dated decision explains this.
3. **When read-only tokens were issued.** The "before 6 October 2026" date is stated only in public docs copy ([`src/app/docs/mcp/page.tsx:326`](../src/app/docs/mcp/page.tsx#L326)). No migration rewrote old tokens, and nothing in code records when minting began to require both scopes.
4. **Members and plan changes.** These are left entirely to Clerk's organization profile. The repo does not record which Clerk system permissions `org:moderator` holds (inviting, billing). I looked in [`src/lib/authz.ts`](../src/lib/authz.ts), [`src/components/screens/WorkspaceOrganizationSwitcher.tsx`](../src/components/screens/WorkspaceOrganizationSwitcher.tsx) and `.env.example`.
5. **Pin, ban, comment and mark-answered in anonymous rooms.** None of these exist for anonymous hosts (no such function in [`src/lib/zoom-host.ts`](../src/lib/zoom-host.ts)), so a hostile participant in a Zoom or ChatGPT room cannot be banned. Is that intended?
6. **Who sees the Billing tab.** `billing:manage` guards Invoices, but the Clerk Billing tab is added for everyone ([`WorkspaceOrganizationSwitcher.tsx:29`](../src/components/screens/WorkspaceOrganizationSwitcher.tsx#L29)), and whether a moderator can see it depends on Clerk configuration that is not in the repo.
