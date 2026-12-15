# Value proposition

Who AskOne is for, the jobs it does, what it does differently, and what nobody has measured yet. Written with the six-part template from the `value-proposition` skill (Who, Why, What before, How, What after, Alternatives), one value proposition per segment.

**Related:** [journeys.md](journeys.md) · [surfaces.md](surfaces.md) · [glossary.md](glossary.md) · [analytics/clarity-2026-12-15.md](analytics/clarity-2026-12-15.md) · [../architecture.md](../architecture.md) · [../automation.md](../automation.md) (AI moderation)

AskOne in one line: *the room ranks the questions, an AI keeps the abuse off the screen, and it's free.* A host opens a room and gets a six-character join code; the audience opens `askone.org/r/<code>` on their phones with no account, asks and upvotes. Source: [AGENTS.md § The product](../../AGENTS.md#the-product), [`src/lib/metadata.ts:37`](../../src/lib/metadata.ts#L37).

## Segments

| Segment | Role in the business | Plan they usually need |
|---|---|---|
| [Solo educators and creators](#solo-educators-and-creators) | The first customer; an organization of one | Free: 1 open room, 100 participants |
| [Small teams](#small-teams) | The paying plan; Admins and Moderators | Premium: 10 open rooms, 1,000 participants, own logo |
| [The audience](#the-audience) | A user, never a buyer; the product works only if they ask | Never signs up, never pays |

Source: [AGENTS.md § Market segments](../../AGENTS.md#market-segments), [`src/lib/plan.ts:47-63`](../../src/lib/plan.ts#L47-L63).

### Solo educators and creators

| Part | Content |
|---|---|
| 1 · Who | Run cohorts, webinars and workshops on their own, with no producer beside them. Get an organization of one and never have to learn the word. |
| 2 · Why (jobs) | *"When I'm presenting, I want questions collected and ranked without watching a chat, so I answer the ones that matter in the time I have."* · *"When the session ends, I want the questions turned into a FAQ draft without doing it myself."* |
| 3 · What before | The meeting chat: questions scroll past mid-sentence. They can't tell which question ten people want. Anything typed is on screen at once. A separate polling app on top; when the call ends, the questions end with it. |
| 4 · How | Join code and QR, no audience account. Upvotes produce one ranked list. AI moderation on by default, on Free too. Surveys beside the Q&A; Zoom and Meet apps; export; an MCP tool that drafts the FAQ. |
| 5 · What after | Finishes having answered the questions that mattered. A protected room with nobody watching it. A FAQ draft and a CSV after closing. |
| 6 · Alternatives | Meeting chat (free, already there, unranked, gone at the end) · raise hand or unmute (the quiet half never speaks) · dedicated Q&A and polling tools (see [Competitors](#competitors)) · a co-host reading the chat (a person a solo host doesn't have). |

**Value proposition:** For solo educators who run their own sessions, AskOne turns a scrolling chat into one list the room ranks itself, screened by AI on every plan, so they answer the questions that matter without a producer beside them.

**Positioning:** For educators and creators running live cohorts and webinars alone who lose good questions in the meeting chat, AskOne is live Q&A with free AI moderation. Unlike the chat box, it ranks questions by the room's votes and keeps abuse off the screen without anyone watching.

Sources: [`src/components/screens/Landing.tsx:169-215`](../../src/components/screens/Landing.tsx#L169-L215), [`src/lib/plan.ts:48`](../../src/lib/plan.ts#L48), [`src/lib/mcp-server.ts:50`](../../src/lib/mcp-server.ts#L50).

### Small teams

| Part | Content |
|---|---|
| 1 · Who | Run all-hands, community calls and conference tracks. Several people share a session: Admins open rooms and hold the plan; Moderators handle questions and surveys. |
| 2 · Why (jobs) | *"When a question is off-topic or hostile, I want it never to reach the screen."* · Run several rooms at once and share the moderation load. |
| 3 · What before | One person juggles the chat while presenting; moderators coordinate in a back channel. Nothing stands between a hostile message and the projector. Separate tools for Q&A and polls. |
| 4 · How | Moderation per room: none, AI or human; approve, hide, pin, mark answered, comment, ban. Admin and Moderator roles; moderators never open or close rooms. Projector view. Several rooms, each with its own code; REST API and MCP server for their own agents. |
| 5 · What after | Nothing reaches the wall the host would not show. The team runs the session together. Branded rooms. |
| 6 · Alternatives | The meeting or webinar tool's built-in Q&A *(inferred: often upvotes, rarely AI screening; unverified)* · event-engagement platforms *(inferred: heavier, priced per event; unverified)* · moderators reading chat by hand. |

**Value proposition:** For teams running all-hands and conference tracks, AskOne lets several people moderate several rooms at once, with an AI first pass and a person on anything uncertain, so nothing reaches the screen they wouldn't show.

**Positioning:** For small teams running all-hands, community calls and conference tracks, AskOne is shared live Q&A with roles and moderation built in. Unlike a meeting tool's chat or Q&A box, every room can hold questions for an AI or a human before they reach the wall, and the team pays for capacity, never for moderation.

Sources: [`src/components/screens/Landing.tsx:162-180`](../../src/components/screens/Landing.tsx#L162-L180), [`src/lib/plan.ts:57-63`](../../src/lib/plan.ts#L57-L63). Buyer behaviour is *inferred*: it isn't in the repo.

### The audience

| Part | Content |
|---|---|
| 1 · Who | Anyone with a phone and a code. Never signs up, never pays. Identified only by an anonymous cookie. |
| 2 · Why (job) | *"When I have a question, I want to ask in five seconds from my phone and see whether others want it too."* |
| 3 · What before | Unmute or raise a hand in front of everyone, or stay quiet. Type into a chat that scrolls away. Install an app or create an account just to ask once. |
| 4 · How | Open `askone.org/r/<code>` or scan the QR: no app, no account. Ask in seconds; upvote others and take a vote back. Display names are screened in every room. |
| 5 · What after | Asks in five seconds, from the seat. Sees the question climb. The quiet half of the room gets heard. |
| 6 · Alternatives | Stay silent (the default for most of a room) · meeting chat (seen for seconds, then gone) · raise a hand (only the confident ask). |

**Value proposition:** For anyone in the room with a question, AskOne lets you ask from your phone in five seconds, with no account, and see whether the room wants it answered too.

**Positioning:** The audience is a user, not a buyer: their value proposition is the reason the host's holds. If asking takes longer than five seconds, the ranked list is empty and the host has nothing to rank.

Source: [`src/components/screens/Landing.tsx:239`](../../src/components/screens/Landing.tsx#L239).

## Jobs and the features that do them

| Feature | Benefit | Jobs it serves |
|---|---|---|
| Join code, QR, no audience account | People ask within seconds of seeing the code | Ask in five seconds |
| Upvotes and a ranked list | The host answers what the room wants | Collect and rank; ask in five seconds |
| AI moderation, on by default | Hides abuse, vulgarity, harassment, spam and noise; never judges topic | Keep hostile questions off the screen |
| Human moderation tools | Approve, hide, pin, mark answered, comment, ban | Keep hostile questions off the screen; collect and rank |
| Display-name screening | Names screened in every room, whatever its mode | Keep hostile questions off the screen |
| Projector view | Top questions on the wall, updating | Collect and rank |
| Surveys | Polls, ratings, word clouds, quizzes: one tool instead of two | Collect and rank |
| Close, keep and export | Q&A stays readable, exports as CSV, with a counts report | FAQ draft |
| REST API and host MCP server | The host's agent runs rooms and drafts the FAQ (`get_room_qa`) | FAQ draft |
| Zoom, Meet, Slides and ChatGPT | Anonymous rooms from the tool the host already uses | Collect and rank |
| Organizations with Admin and Moderator roles | A team runs a session together | Keep hostile questions off the screen |

Source: [AGENTS.md § Key features and benefits](../../AGENTS.md#key-features-and-benefits). The job-to-feature mapping is this doc's reading, not stated in the code.

## Plans

Moderation is not a plan feature: Free and Premium get the same. Premium buys capacity and branding. Prices live in Clerk Billing; the code deliberately holds no amount.

| | Free | Premium |
|---|---|---|
| Open rooms | 1 | 10 |
| Participants per room | 100 | 1,000 |
| AI checks a day (per organization; shown on no screen) | 1,000 | 10,000 |
| Moderation | none, AI or human | the same |
| Branding | AskOne's *Create your own room — free* line | the organization's logo |

Sources: [`src/lib/plan.ts:47-63`](../../src/lib/plan.ts#L47-L63), [`src/app/pricing/page.tsx:32`](../../src/app/pricing/page.tsx#L32). Details: [../permissions.md](../permissions.md).

## What's unique

Deliberate choices recorded in the code. Whether competitors do the same isn't recorded anywhere, so read "unique" as "chosen on purpose".

- **Moderation is free on every plan.** Premium raises only the daily AI allowance. The landing page leads with *"Moderation is free — and it does not have to be you."* ([`src/lib/plan.ts:52`](../../src/lib/plan.ts#L52), [`src/lib/metadata.ts:37`](../../src/lib/metadata.ts#L37))
- **The AI never judges what's on topic.** A wrongly hidden question is gone and its asker concludes the host silenced them; an off-topic one sinks under the votes (owner, `2026-09-21`, [AGENTS.md § AI moderation](../../AGENTS.md#ai-moderation)).
- **When unsure, it fails toward a person.** Not confident, or the model unreachable → the question waits for a human ([`src/lib/moderation-copy.ts:33`](../../src/lib/moderation-copy.ts#L33)).
- **Zero-friction audience.** No account, no app; names screened in every room (owner, `2026-09-21`).
- **Built for the host's own AI agent.** A host MCP server and REST API, plus a ChatGPT plugin with no sign-in. See [../api.md](../api.md).
- **Starts inside the meeting, before sign-up.** Zoom, Meet, Slides and ChatGPT create anonymous rooms the host can keep later ([`src/lib/zoom-keep.ts`](../../src/lib/zoom-keep.ts)).

**The only measurement of the moderation claim** — the team's own 100-question check, 2 Dec 2026 ([`src/components/screens/Landing.tsx:91`](../../src/components/screens/Landing.tsx#L91)):

| Measure | Result |
|---|---|
| Civil questions wrongly rejected | 0 of 55 |
| Abusive, spam or nonsense questions caught | 24 of 25 (the 25th was held for a person) |
| Median time to a decision | 195 ms |

## Competitors

The code names six competitors only to check the landing page never mentions them: Slido, Mentimeter, Pigeonhole, Vevox, Wooclap and Poll Everywhere ([`tests/e2e/landing.spec.ts:137`](../../tests/e2e/landing.spec.ts#L137)). Nothing compares their features or prices. "Moderation is free" implies rivals charge for it; that is unverified.

## Open questions

What the code can't answer, and where the answer would come from:

| Gap | Why it matters | Needs |
|---|---|---|
| How competitors compare | The headline claim depends on it | Competitive scan, value curve |
| Prices | Plans and prices live in Clerk Billing; the code holds no amount | Clerk dashboard |
| Customer evidence | No interviews, surveys, tickets or reviews in the repo; none of this is tested with customers | User research |
| Usage and business metrics | No figures on rooms, conversion, retention or which surface brings hosts in (three days of behaviour data: [analytics/clarity-2026-12-15.md](analytics/clarity-2026-12-15.md)) | Analytics, database |
| Segment size and who buys | "Solo educators" is named as the first customer; no sizing or buyer data | Market sizing, sales notes |
| Strength of the moderation claim | One 100-question check: a signal, thin as proof for a headline | Larger labelled eval, live data |
