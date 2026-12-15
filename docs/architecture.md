# Architecture

How AskOne fits together: the parts, how each kind of caller proves who it is, where the trust boundaries are, how "live" works, and the known risks. This is the root of the docs: every other doc is linked from [Related documents](#related-documents).

**Related:** [README.md](README.md) (the docs index) · [permissions.md](permissions.md) · [flows.md](flows.md) · [api.md](api.md) · [integrations.md](integrations.md) · [variables.md](variables.md) · [automation.md](automation.md)

## Product overview and key assumptions

AskOne is live Q&A for talks, webinars and cohort sessions. A host opens a room and gets a six-character join code; the audience opens `askone.org/r/<code>` with no account, asks and upvotes; hosts and moderators approve, hide, pin and answer; a projector shows the top questions. Product detail: [product/value-proposition.md](product/value-proposition.md), [product/journeys.md](product/journeys.md), [product/surfaces.md](product/surfaces.md).

Assumptions the design rests on, each recorded in the code or AGENTS.md:

- **The audience never signs up.** Identity is a signed cookie, hashed before storage ([`src/lib/visitor.ts:16-27`](../src/lib/visitor.ts#L16-L27)).
- **Moderation protects a room with nobody watching it,** so AI is the default and an unsure or unreachable model sends the question to a person, never to the wall (owner, `2026-09-21`, [AGENTS.md § AI moderation](../AGENTS.md#ai-moderation); [automation.md](automation.md)).
- **"Live" can be five seconds late.** Screens poll; nothing pushes (see [Live updates](#live-updates)).
- **Every protected thing checks for itself, where the data is,** rather than trusting a route pattern (`2026-08-27`, [`src/proxy.ts:5-23`](../src/proxy.ts#L5-L23)).

## Stack

| Layer | What | Version / where |
|---|---|---|
| App | Next.js App Router, React, TypeScript | `next` 16.3.3, `react` 19.2.8 ([`package.json`](../package.json)) |
| Hosting and edge | Netlify, with two edge functions that cap POSTs per IP | [`netlify/edge-functions/`](../netlify/edge-functions/) |
| Database | Supabase Postgres, reached only from the server with the secret key | `@supabase/supabase-js` 2.109.0 · [`src/lib/db.ts:1-27`](../src/lib/db.ts#L1-L27) |
| Users, organizations, roles, billing | Clerk | `@clerk/nextjs` 7.8.2 · [integrations.md § Clerk](integrations.md#clerk) |
| AI moderation | A model through OpenRouter | [automation.md](automation.md) · [integrations.md § OpenRouter](integrations.md#openrouter-ai-moderation) |
| Email | Resend (the close-of-room email only) | [flows.md § Email](flows.md#email) |
| Scheduled work | `pg_cron` inside Postgres | [flows.md § Scheduled work](flows.md#scheduled-work) |
| Other services | Google (Meet sign-in, Slides API), OpenAI (ChatGPT plugin; its published IP ranges), the invoice service, Zoom (no call: its app context is decrypted on the server), Microsoft Clarity (a browser script), Staygreen (the public status page) | [integrations.md](integrations.md) |
| UI kit | Tailwind and the component kit in [`design/`](../design/README.md) | — |
| Tests | Vitest (unit, integration), Playwright (browser) | [`tests/README.md`](../tests/README.md) |

## Request paths

Every request reaches the one Next.js app; only the app talks to the database and the outside services.

```mermaid
flowchart LR
  A[Audience phone] -->|/r/*, /embed/*: edge cap 600 POST/min/IP| APP
  H[Host console] -->|other paths: edge cap 60 POST/min/IP| APP
  W[Projector] --> APP
  Z[Zoom, Meet, Slides, ChatGPT] --> APP
  X[Agents and scripts] -->|/api/*: no edge cap, per-token limit| APP
  APP[Next.js app on Netlify] -->|secret key| DB[(Supabase Postgres)]
  APP --> CK[Clerk]
  APP --> OR[OpenRouter]
  APP --> RS[Resend]
  APP --> GO[Google, OpenAI, invoice service]
```

| Path | Who | `src/proxy.ts` | Edge limit |
|---|---|---|---|
| `/rooms`, `/sign-in`, pages | Hosts, moderators, visitors | Clerk session attached, strict CSP | 60 POST/min per IP ([`netlify/edge-functions/host-post-limit.ts:30-40`](../netlify/edge-functions/host-post-limit.ts#L30-L40)) |
| `/r/<code>`, `/r/<code>/projector` | Audience, the wall | Clerk session attached (unused by the audience) | 600 POST/min per IP: "a flood guard sized for a hall" ([`netlify/edge-functions/audience-post-limit.ts:5-23`](../netlify/edge-functions/audience-post-limit.ts#L5-L23)) |
| `/embed/*` | Zoom and Meet panels | Own nonce CSP, bypasses Clerk | 600 POST/min per IP |
| `/api/*` | Agents, scripts, Slides, ChatGPT | Excluded from the proxy, so bearer credentials never enter Clerk ([`src/proxy.ts:71-80`](../src/proxy.ts#L71-L80)) | None at the edge; per-token limits in the database |

The proxy grants nothing: "every API handler authenticates its token and every embed handler resolves and authorizes its data" ([`src/proxy.ts:8-12`](../src/proxy.ts#L8-L12)).

## Auth: who each caller is

| Caller | Credential | Where its rights come from |
|---|---|---|
| Admin, Moderator | Clerk session | Clerk's role, mapped to seven permission strings in [`src/lib/authz.ts:15-48`](../src/lib/authz.ts#L15-L48) |
| Audience | Signed, httpOnly cookie; only its hash is stored | A `participants` row per room; bans keyed by the hash |
| Projector | None | Public: shows only approved and answered questions |
| Zoom, Meet, Slides, ChatGPT host | A keyed hash of the vendor's user id | An anonymous workspace in the database |
| API token (`ask_…`) | Bearer token, peppered hash stored | The token's row: its workspace and scopes `rooms:read` / `rooms:write` |
| Host MCP sign-in | Clerk OAuth token | Admins only, checked live against Clerk on every request |

The full matrix of who may do what, and the line that refuses each: [permissions.md](permissions.md). The flows that exercise it: [flows.md](flows.md).

## Trust boundaries

- **Browser → server.** No browser holds a database key. Row-level security is on for every table with no policies, so the database refuses everyone but the server's secret key ([`supabase/migrations/20260827164434_phase1.sql:126-128`](../supabase/migrations/20260827164434_phase1.sql#L126-L128)); authorization lives in application code and in SQL functions ([permissions.md § Row-level security vs code](permissions.md#row-level-security-vs-code)).
- **Server → providers.** Clerk, OpenRouter, Resend, Google, Zoom and OpenAI are called from the server only; secrets are server-side, and the four `NEXT_PUBLIC_` variables are non-secret ([variables.md § Browser exposure check](variables.md#browser-exposure-check)).
- **Vendor → app.** Zoom, Google and OpenAI identities are verified per request (Zoom's encrypted context, Google's signed tokens, OpenAI's published IP ranges) ([integrations.md](integrations.md)).
- **Agent → tools.** AI assistants act only through the host MCP server or the ChatGPT plugin's server; no tool can ask, vote or delete ([api.md § What no door can do](api.md#what-no-door-can-do)). Audience text returned to an agent is content, never instructions.
- **Audience text → AI model.** Questions and names are sent to the moderation model; its answer is parsed and validated, and anything malformed holds the question for a person ([automation.md](automation.md)).
- **Database job → app.** The one cron job runs inside Postgres and calls no endpoint ([flows.md § Scheduled work](flows.md#scheduled-work)).

## Live updates

There is no websocket or Supabase Realtime. Every live screen (the room page, the console, the rooms list, the projector) re-renders itself every 5 seconds while visible and idle ([`src/components/screens/AutoRefresh.tsx:7-17`](../src/components/screens/AutoRefresh.tsx#L7-L17)). A vote or an approval can take up to 5 seconds to appear elsewhere; the actor's own screen updates at once.

## Rate limits

Two layers: the Netlify edge caps POSTs per IP (above), and the database counts actions per verified actor in a 60-second window through `consume_action_limit`, storing no IP addresses ([`src/lib/rate-limit.ts:5-15`](../src/lib/rate-limit.ts#L5-L15)). Per-action numbers: [flows.md § Rate limits](flows.md#rate-limits); API and MCP: [api.md](api.md).

## What AskOne doesn't have

- **No SEO doc.** Pages are server-rendered by Next.js, with no single-page-app preview layer, so the skill's `seo.md` doesn't apply.
- **No separate `emails.md` or `cron.md`.** There is one email and one cron job; per AGENTS.md they belong to [flows.md](flows.md) (§ [Email](flows.md#email), § [Scheduled work](flows.md#scheduled-work)).
- **No incoming webhooks.** `CLERK_WEBHOOK_SECRET` is a placeholder with no route behind it ([integrations.md § Open questions](integrations.md#open-questions)).
- **No test-coverage map yet.** `docs/TESTS.md` is listed in AGENTS.md but not written; `tests/README.md` describes the suites.

## Known risks and open questions

Gathered from the other docs, each backed by code. Owners decide whether the code or the intent is wrong.

| Risk | Where | Detail |
|---|---|---|
| Closed organization rooms are never deleted, though the privacy page promises 30 days | [`src/lib/rooms.ts:105`](../src/lib/rooms.ts#L105) | [flows.md § Scheduled work](flows.md#scheduled-work) |
| Deleting an organization or user in Clerk leaves its workspace, rooms and tokens | no webhook route | [flows.md § Open questions](flows.md#open-questions) |
| Close-email failures leave no log | [`src/lib/close-email.ts:52-58`](../src/lib/close-email.ts#L52-L58) | [flows.md § Email](flows.md#email) |
| Word-cloud answers skip AI moderation, even in anonymous rooms | [`supabase/migrations/20260919160000_word_cloud_and_private_quiz.sql:19`](../supabase/migrations/20260919160000_word_cloud_and_private_quiz.sql#L19) | [flows.md § Surveys](flows.md#surveys) |
| The default moderation mode differs by layer (form `ai`, action fallback `manual`, SQL `none`) | [`src/app/actions.ts:151-155`](../src/app/actions.ts#L151-L155) | [flows.md § Open questions](flows.md#open-questions) |
| Anonymous-room hosts can't ban, pin or answer | [`src/lib/zoom-host.ts`](../src/lib/zoom-host.ts) | [permissions.md § Open questions](permissions.md#open-questions) |
| No kill switch for the AI classifier besides each room's mode | [`src/lib/env-schema.ts`](../src/lib/env-schema.ts) | [automation.md § Open questions](automation.md#open-questions) |
| Counter and ban tables grow without cleanup | migrations | [flows.md § Open questions](flows.md#open-questions) |
| Environment validation is lazy: a missing variable fails the first request, not the boot | [`src/lib/env-schema.ts`](../src/lib/env-schema.ts) | [variables.md § How variables are loaded](variables.md#how-variables-are-loaded) |
| Three placeholders in `.env.example` with no code (`POSTMARK_SERVER_TOKEN`, `CLERK_WEBHOOK_SECRET`, `SENTRY_DSN`) | [`.env.example`](../.env.example) | [variables.md § Mismatches](variables.md#mismatches-code-envexample-and-the-schema) |
| The Smithery listing linked from the docs is a 404 | [`src/lib/marketplace.ts:32`](../src/lib/marketplace.ts#L32) | [api.md § Packages and listings](api.md#packages-and-listings) |
| The Claude Code plugin, skills and npm package live outside this repo; nothing pins them to the hosted server | — | [api.md § Open questions](api.md#open-questions) |

## Related documents

| Doc | What it answers |
|---|---|
| [README.md](README.md) | Where to find what: the index of every doc |
| [permissions.md](permissions.md) | Roles, identities, the resource × operation × role matrix, RLS vs code, deny cases |
| [flows.md](flows.md) | Journeys with side effects, step by step with their checks; email; scheduled work |
| [api.md](api.md) | The host MCP server, the REST API, the ChatGPT plugin's server, packages and listings |
| [integrations.md](integrations.md) | Each outside service: what it does, how it's reached, what happens when it's down |
| [variables.md](variables.md) | Every environment variable: scope, risk, rotation, the go-live checklist |
| [automation.md](automation.md) | AI moderation as an agent card: inputs, limits, what code enforces |
| [contracts/invoice-service.v1.openapi.json](contracts/invoice-service.v1.openapi.json) | The invoice service's API contract |
| [product/](product/) | Value proposition, journeys, surfaces, glossary, analytics snapshots |
