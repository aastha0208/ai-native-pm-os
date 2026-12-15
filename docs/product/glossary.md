# Glossary

Words you'll hear around AskOne, in plain language, each with where to read more.

**Related:** [../README.md](../README.md) (the docs index) · [../architecture.md](../architecture.md) · [value-proposition.md](value-proposition.md)

## Product words

| Word | Meaning | More |
|---|---|---|
| Room | One live Q&A session, with its own six-character join code | [journeys.md § 1](journeys.md#1-host-opens-a-first-room) |
| Join code | The six letters or digits the audience types or scans; also the room's address, `/r/<code>` | [surfaces.md](surfaces.md) |
| Organization, workspace | The team that owns rooms. Clerk calls it an organization; the database calls its copy a workspace. A solo host has an organization of one. | [../permissions.md](../permissions.md) |
| Admin, Moderator | The two team roles. Admins open and close rooms and hold the plan; moderators handle questions and surveys. | [../permissions.md](../permissions.md) |
| Organization room, anonymous room | Rooms a team owns, and rooms started from Zoom, Meet, Slides or ChatGPT before any account exists, which expire unless kept | [surfaces.md § Two kinds of room](surfaces.md#two-kinds-of-room) |
| Keep, keep link | Moving anonymous rooms into an organization after signing up, through `/k/<code>` → `/keep` | [journeys.md § 5](journeys.md#5-anonymous-room-kept-later) |
| Moderation mode | Each room's setting: no moderation, AI moderation (the default) or human moderation | [../automation.md](../automation.md) |
| Waiting, approved, hidden, answered | The states a question moves through | [journeys.md § 3](journeys.md#3-a-question-is-moderated) |
| Projector, the wall | The public page showing the top approved questions behind the speaker | [surfaces.md](surfaces.md) |
| Survey | A poll (choice), rating, word cloud or quiz inside a room | [../flows.md](../flows.md) |
| Host controls, host link | The browser page an anonymous room's host opens through a one-time link, `/h/<code>`, valid 10 minutes | [../api.md](../api.md) |
| Free, Premium | The two plans; they differ in capacity and branding, never in moderation | [value-proposition.md § Plans](value-proposition.md#plans) |
| AI allowance | How many AI moderation checks an organization gets a day: 1,000 on Free, 10,000 on Premium | [../automation.md](../automation.md) |

## Engineering words

| Word | Meaning | More |
|---|---|---|
| Server, backend | The AskOne web app (Next.js on Netlify) that does all the work | [../architecture.md](../architecture.md) |
| Database, Supabase, Postgres | Where everything is stored. Only the server can reach it. | [../architecture.md](../architecture.md) |
| Migration | One change to the database's structure, kept as a file in `supabase/migrations/`, oldest first | [../architecture.md](../architecture.md) |
| Polling | Screens asking "anything new?" every 5 seconds; that is what "live" means in AskOne | [journeys.md](journeys.md) |
| Cookie | The audience's pass: a small signed note the phone keeps, with no account behind it | [../permissions.md](../permissions.md) |
| Clerk | The service that handles sign-in, organizations, roles and billing | [../integrations.md](../integrations.md) |
| OpenRouter | The service AskOne reaches its AI moderation model through | [../integrations.md](../integrations.md) |
| API, REST API | A door for programs: scripts send web requests with an API token | [../api.md](../api.md) |
| MCP, MCP server | The standard way AI assistants (Claude, ChatGPT) plug into a product. AskOne has two: one for organizations, one for ChatGPT. | [../api.md](../api.md) |
| API token | A password-like key an admin creates so a program can act for the organization | [../api.md](../api.md) · [../variables.md](../variables.md) |
| OAuth, sign-in | Letting an AI app act for you after you sign in, without copying a token | [../api.md](../api.md) |
| Skill, plugin | Instructions an AI agent reads before acting (skill); a package that installs a connection and skills together (plugin) | [../api.md § Packages and listings](../api.md#packages-and-listings) |
| Cron job | A timer inside the database that closes and deletes expired anonymous rooms every 15 minutes | [../flows.md § Scheduled work](../flows.md#scheduled-work) |
| Environment variable | A setting or secret given to the app when it runs, not written in the code | [../variables.md](../variables.md) |
| Row-level security (RLS) | Database rules about who may read which rows. AskOne turns it on with no rules, so only the server gets in and the code decides. | [../permissions.md](../permissions.md) |
| Dead click, rage click | Analytics signals: a click that changed nothing; several fast clicks in one spot | [analytics/clarity-2026-12-15.md](analytics/clarity-2026-12-15.md) |
