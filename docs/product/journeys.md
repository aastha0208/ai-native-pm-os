# User journeys

Five journeys, step by step: what the person does and what the system does behind it. For the security and side-effect view of the same journeys (authorization checks, writes, emails), see [../flows.md](../flows.md).

**Related:** [value-proposition.md](value-proposition.md) · [surfaces.md](surfaces.md) · [glossary.md](glossary.md) · [../flows.md](../flows.md) · [../permissions.md](../permissions.md)

| # | Journey | Who | Trigger |
|---|---|---|---|
| 1 | [Host opens a first room](#1-host-opens-a-first-room) | A solo host, new to AskOne | "Start free" on the landing page |
| 2 | [Audience asks and upvotes](#2-audience-asks-and-upvotes) | Anyone in the room with a phone | Scans the QR or types the code |
| 3 | [A question is moderated](#3-a-question-is-moderated) | The AI first, then the host or a moderator | A question arrives |
| 4 | [Host closes and keeps the Q&A](#4-host-closes-and-keeps-the-qa) | The host or an admin | The session ends |
| 5 | [Anonymous room, kept later](#5-anonymous-room-kept-later) | A meeting host with no account | Starts a room in Zoom, Meet, Slides or ChatGPT |

"Live" everywhere below means each screen asks again every 5 seconds ([`src/components/screens/AutoRefresh.tsx`](../../src/components/screens/AutoRefresh.tsx)).

## 1. Host opens a first room

| Step | The person | The system | Code |
|---|---|---|---|
| Sign up | Creates an account with Clerk's form | Clerk creates the user. The app works only inside a Clerk organization; on the first visit it creates the matching workspace on the Free plan. | <code>[src/app/sign-up/[[...sign-up]]/page.tsx:18-27](<../../src/app/sign-up/[[...sign-up]]/page.tsx#L18-L27>)</code> · [`src/lib/rooms.ts:232-261`](../../src/lib/rooms.ts#L232-L261) |
| Land on an empty dashboard | Sees no rooms yet and one clear action | No session → `/sign-in`. Rooms are grouped Live, Upcoming, Past. | [`src/components/screens/HostRooms.tsx:83-90`](../../src/components/screens/HostRooms.tsx#L83-L90) |
| Name the room, pick moderation | Types a name, keeps AI moderation (pre-selected), presses Open now | `open_room` locks the workspace, counts open rooms against the plan, stamps the participant cap and AI allowance on the room. A join-code clash is retried up to 5 times. At the limit: *"Close the open room first — Free is one room at a time"*. | [`src/components/screens/OpenRoomForm.tsx:59-162`](../../src/components/screens/OpenRoomForm.tsx#L59-L162) · [`src/app/actions.ts:128-201`](../../src/app/actions.ts#L128-L201) |
| Run it from the console | Shows the QR, copies the link, watches people join | Meters for active people, questions and the cap | [`src/components/screens/HostRoom.tsx:103-155`](../../src/components/screens/HostRoom.tsx#L103-L155) · [`src/components/screens/JoinQr.tsx:46-49`](../../src/components/screens/JoinQr.tsx#L46-L49) |
| Put the wall up | Opens the projector view on the screen behind them | The wall reads without any cookie, so even the host's own waiting question can't leak onto it | <code>[src/app/r/[code]/projector/page.tsx:11-14](<../../src/app/r/[code]/projector/page.tsx#L11-L14>)</code> · [`src/components/screens/ProjectorScreen.tsx:153-209`](../../src/components/screens/ProjectorScreen.tsx#L153-L209) |

## 2. Audience asks and upvotes

| Step | The person | The system | Code |
|---|---|---|---|
| Open the room | Scans the QR; the room opens in the browser | The code must be six letters or digits, or the page is a 404. The page sets a signed anonymous cookie; that alone admits no one. | <code>[src/app/r/[code]/page.tsx:22-42](<../../src/app/r/[code]/page.tsx#L22-L42>)</code> · <code>[src/app/r/[code]/participate/route.ts](<../../src/app/r/[code]/participate/route.ts>)</code> |
| Ask a question | Types up to 300 characters and taps Ask | Admitted inside a database transaction that checks the participant cap and bans; 12 asks a minute. The question and the asker's own upvote are saved together. Full room: *"This room is full — it has reached the number of people the plan allows."* | [`src/app/actions.ts:718-787`](../../src/app/actions.ts#L718-L787) · [`src/lib/visitor.ts:67-84`](../../src/lib/visitor.ts#L67-L84) |
| See it waiting | Sees their question marked private until reviewed | In a moderated room it waits for the AI or a person. If the AI rejects it, only the asker sees *"Not accepted in this room."* | [`src/components/screens/RoomPage.tsx:496-506`](../../src/components/screens/RoomPage.tsx#L496-L506) |
| Upvote others | Switches Top and Recent; taps ▲ | The vote shows at once and is a toggle. 120 a minute; one vote per person per question. Answered questions can't be voted on (the button is disabled). | [`src/app/actions.ts:789-820`](../../src/app/actions.ts#L789-L820) · [`src/components/screens/RoomPage.tsx:406-428`](../../src/components/screens/RoomPage.tsx#L406-L428), [`:516`](../../src/components/screens/RoomPage.tsx#L516) |
| Add a name (optional) | Types a display name, or stays a guest | Names are screened in every room, at a stricter 0.9 confidence. Clear abuse: *"That name breaks the rules. Naming is unavailable for 24 hours."* | [`src/app/actions.ts:854-873`](../../src/app/actions.ts#L854-L873) · [`src/lib/moderation-ai.ts:32`](../../src/lib/moderation-ai.ts#L32) |

## 3. A question is moderated

| Step | The person | The system | Code |
|---|---|---|---|
| The room's mode decides | Nothing: it happens as the question arrives | No moderation: approved at once. AI or human: it starts as waiting. | [`src/app/actions.ts:733-741`](../../src/app/actions.ts#L733-L741) |
| The AI classifies it | Nothing, unless the AI is unsure | A blocklisted word skips the model and goes to a person. 0.8 confidence or more approves or hides; below that, or a timeout after 2.5 s, it waits for a person. When the day's allowance runs out the console says so. | [`src/app/actions.ts:750-783`](../../src/app/actions.ts#L750-L783) · [`src/lib/moderation-ai.ts`](../../src/lib/moderation-ai.ts) · [../automation.md](../automation.md) |
| A person reviews the queue | Approves or rejects what is waiting | Approve moves waiting or AI-hidden questions to approved. A person's reject is final. AI-rejected questions sit in a list only moderators see. | [`src/components/screens/ModeratedQuestions.tsx`](../../src/components/screens/ModeratedQuestions.tsx) · [`src/components/screens/HostRoom.tsx:181`](../../src/components/screens/HostRoom.tsx#L181) |
| Pin, answer, comment | Pins the next question, writes a short answer, marks it answered | One database call each, with a permission check; 120 a minute. Two moderators at once: *"That question has already moved on."* | [`src/app/actions.ts:563-612`](../../src/app/actions.ts#L563-L612) |
| Ban if needed | Bans a participant from the menu | Banned from every room in the workspace for 24 hours; their questions hidden in the same transaction | [`src/components/screens/ModeratedQuestions.tsx:155-171`](../../src/components/screens/ModeratedQuestions.tsx#L155-L171) · [`src/app/actions.ts:617-645`](../../src/app/actions.ts#L617-L645) |
| Everyone sees the result | Nothing: the wall and phones catch up | The console refreshes at once; phones and the projector on their next 5-second refresh | [`src/app/actions.ts:919-924`](../../src/app/actions.ts#L919-L924) · [`src/components/screens/AutoRefresh.tsx`](../../src/components/screens/AutoRefresh.tsx) |

## 4. Host closes and keeps the Q&A

| Step | The person | The system | Code |
|---|---|---|---|
| Close the room | Presses Close room and confirms | The room closes, live surveys close with it, a snapshot is taken for the email. Nothing is deleted; it can be reopened, which counts against the plan again. | [`src/components/screens/room-actions.ts:43-52`](../../src/components/screens/room-actions.ts#L43-L52) · [`src/app/actions.ts:463-525`](../../src/app/actions.ts#L463-L525) |
| Get the email | Finds the Q&A in their inbox | Sent through Resend only when email is configured; the console shows whether it went and offers a retry | [`src/lib/close-email.ts:31-32`](../../src/lib/close-email.ts#L31-L32) · [`src/components/screens/CloseEmailStatus.tsx`](../../src/components/screens/CloseEmailStatus.tsx) |
| Read the report | Sees counts for participants, questions and surveys | Figures are live, so moderation after closing can change them | [`src/components/screens/RoomReport.tsx:18-54`](../../src/components/screens/RoomReport.tsx#L18-L54) · [`src/components/screens/HostRoom.tsx:121-164`](../../src/components/screens/HostRoom.tsx#L121-L164) |
| Export | Downloads the Q&A or survey results as CSV | Admins only (`room:manage`). Hidden questions are never exported. 10 exports a minute. | <code>[src/app/rooms/[code]/export/route.ts](<../../src/app/rooms/[code]/export/route.ts>)</code> |
| The audience can still read it | Reopens the link later | The ask box is disabled; the queue stays readable | [`src/components/screens/RoomPage.tsx:528-549`](../../src/components/screens/RoomPage.tsx#L528-L549) |
| Draft the FAQ with an agent | Asks their agent (e.g. Claude) for a FAQ | `get_room_qa` returns Markdown: answered first, then approved by votes, then waiting. Hidden questions never appear. | [`src/lib/mcp-server.ts:50`](../../src/lib/mcp-server.ts#L50) · [../api.md](../api.md) |

## 5. Anonymous room, kept later

| Step | The person | The system | Code |
|---|---|---|---|
| Start in the meeting panel | Presses Start in the Zoom side panel | An anonymous room is created; the host is a hashed Zoom or Google id (OpenAI's id from ChatGPT). Up to ten rooms a day per host. | [`src/components/screens/ZoomHostPanel.tsx:147`](../../src/components/screens/ZoomHostPanel.tsx#L147) · [`src/lib/zoom-host.ts:108-150`](../../src/lib/zoom-host.ts#L108-L150) |
| Run the room | Approves anything the AI held; may open host controls in a browser | Always AI moderation. The host-controls link (`/h/<code>`) works once, within 10 minutes. | [`src/components/screens/ZoomHostPanel.tsx:240`](../../src/components/screens/ZoomHostPanel.tsx#L240) · [`src/app/h/page.tsx`](../../src/app/h/page.tsx) |
| The room expires | Nothing: it closes on its own | A database job every 15 minutes closes the room 48 hours after it opened and deletes it 7 days after it closed | [`supabase/migrations/20261003120001_anonymous_room_48_hours.sql`](../../supabase/migrations/20261003120001_anonymous_room_48_hours.sql) · [../flows.md § Scheduled work](../flows.md#scheduled-work) |
| Open the keep link | Opens the link or scans its QR in a browser | A one-time ticket, valid one hour, carried to `/keep` in a cookie | [`src/components/screens/ZoomHostPanel.tsx:112-119`](../../src/components/screens/ZoomHostPanel.tsx#L112-L119) · <code>[src/app/k/[code]/route.ts](<../../src/app/k/[code]/route.ts>)</code> |
| Sign up | Creates an account | The sign-up page switches its heading for keepers | <code>[src/app/sign-up/[[...sign-up]]/page.tsx:18-21](<../../src/app/sign-up/[[...sign-up]]/page.tsx#L18-L21>)</code> |
| Confirm | Picks an organization and presses Keep | All rooms move into the organization; codes and links stay the same; today's AI usage moves with them. At the organization's open-room limit, the incoming open room is closed; the screen warns about this before the host confirms. | [`src/components/screens/ZoomKeep.tsx:20-38`](../../src/components/screens/ZoomKeep.tsx#L20-L38) · [`supabase/migrations/20261001120000_anonymous_zoom_rooms.sql:245-290`](../../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L245-L290) |

## Open questions

- **Do new hosts drop off at the "create an organization" step?** Every new user must create or pick an organization before the app works: Clerk's `force_organization_selection` setting requires it, and a session without one counts as signed out (`2026-09-20`, [`WorkspaceOrganizationSwitcher.tsx:17-25`](../../src/components/screens/WorkspaceOrganizationSwitcher.tsx#L17-L25)). How many solo hosts give up there needs sign-up funnel data, which cookieless Clarity can't provide.

## Known and planned

- **Closed organization rooms aren't deleted yet.** `close_room` sets `purge_after` 30 days out, but no job deletes organization rooms. This is known, planned work, not an open question: "Organization retention is planned; no organization purge job runs yet" ([`src/lib/rooms.ts:105`](../../src/lib/rooms.ts#L105)), and the help page tells hosts the team deletes on request until then ([`src/app/docs/close-a-room/page.tsx:97-101`](../../src/app/docs/close-a-room/page.tsx#L97-L101)). See [../flows.md § Scheduled work](../flows.md#scheduled-work).

## Settled while checking

- **The keep-limit warning is on the `/keep` screen.** Before the host confirms, the screen warns that keeping will close their open room if the organization is at its limit ([`src/components/screens/ZoomKeep.tsx:30-32`](../../src/components/screens/ZoomKeep.tsx#L30-L32)).
