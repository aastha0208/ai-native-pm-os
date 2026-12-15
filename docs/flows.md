# Flows

The journeys in AskOne that change data, send something outside the app, or decide who may see what: who starts each one, what has to be true first, what happens step by step, where access is checked, and what gets written. It also lists every email the app sends and every scheduled job.

**Related:** [architecture.md](architecture.md) · [permissions.md](permissions.md) · [api.md](api.md) · [integrations.md](integrations.md) · [variables.md](variables.md) · [automation.md](automation.md) · [product/journeys.md](product/journeys.md) · [product/surfaces.md](product/surfaces.md) · [product/glossary.md](product/glossary.md)

## How every flow is built

Every write follows the same pattern, so the flows below only call out where one differs.

- **One write path.** Browsers never touch the database. A Server Action or route handler checks the request, then calls a Postgres function (an "RPC") with the server's secret key. The function re-checks state under a row lock. See [`src/app/actions.ts:49-54`](../src/app/actions.ts#L49-L54).
- **Origin check first.** Each mutation starts with `assertSameOrigin()`, for example [`src/app/actions.ts:129`](../src/app/actions.ts#L129).
- **Resolve, then authorize.** The room is looked up from the code or id in the request, and access is checked against the workspace that *owns that room*, not the caller's active organization ([`src/lib/authz.ts:75-85`](../src/lib/authz.ts#L75-L85), [`src/lib/rooms.ts:355-368`](../src/lib/rooms.ts#L355-L368)).
- **Two credentials, never both.** Members (hosts and moderators) pass `requireWorkspaceAccess(workspace, caller, permission)`. Audience members pass `requireVisitor(roomId)`, which proves only "the same anonymous cookie as before" ([`src/lib/visitor.ts:16-19`](../src/lib/visitor.ts#L16-L19)).
- **Refusals.** If the person can fix it, the action returns `{ error }`. If the caller is somewhere they should not be, it returns a 404 or throws ([`src/app/actions.ts:53-54`](../src/app/actions.ts#L53-L54)).
- **"Live" means polling, not push.** Room screens re-render every 5 seconds with `router.refresh()`. Polling pauses while the tab is hidden or an action is running ([`src/components/screens/AutoRefresh.tsx:7-18`](../src/components/screens/AutoRefresh.tsx#L7-L18)). The audience page, host console, rooms list, projector and Zoom panel all use it. The code has no WebSocket, server-sent events or Supabase Realtime. After its own write, a page refreshes at once and does not wait for the next poll.

### Roles

The flows refer to these permissions ([`src/lib/authz.ts:37-48`](../src/lib/authz.ts#L37-L48)). The full table is in [permissions.md](permissions.md).

| Role (Clerk) | Holds |
|---|---|
| Admin (`org:admin`) | `room:manage`, `room:read`, `question:moderate`, `survey:manage`, `participant:ban`, `billing:manage`, `token:manage` |
| Moderator (`org:moderator`) | `room:read`, `question:moderate`, `participant:ban`, `survey:manage` |

### Rate limits

Two layers limit how fast anyone can write.

| Layer | Key | Limit | Where |
|---|---|---|---|
| Netlify edge, host surface | IP + domain, POST only, every path except `/r/*`, `/embed/*`, `/api/*` | 60 a minute | [`netlify/edge-functions/host-post-limit.ts:30-40`](../netlify/edge-functions/host-post-limit.ts#L30-L40) |
| Netlify edge, audience surface | IP + domain, POST only, `/r/*` and `/embed/*` | 600 a minute (a whole hall shares one Wi-Fi IP) | [`netlify/edge-functions/audience-post-limit.ts:15-24`](../netlify/edge-functions/audience-post-limit.ts#L15-L24) |
| In-app bucket | workspace + SHA-256 of the actor (user id, visitor token hash or API token id) + surface, 60-second window | Set per action (below) | [`src/lib/rate-limit.ts:6-16`](../src/lib/rate-limit.ts#L6-L16), `consume_action_limit` in [`20260915195736_secure_live_qa.sql:22-47`](../supabase/migrations/20260915195736_secure_live_qa.sql#L22-L47) |

Both edge rules use `onError: "bypass"`, so a failed edge function lets the request through rather than taking a room down. In-app limits per minute: `ask` 12, `vote` 120, `name` 10, `answer` 30, `room` 30, `moderate` 120, `ban` 20, `surveys` 60, `email` 5, `export` 10, `tokens` 10, `host-api` 60. They are set at the call sites in `actions.ts`, `close-email.ts`, the export routes, `token-actions.ts` and `api-tokens.ts`. Unit test: `tests/unit/edge-limits.test.ts`, "60 a minute for a host, 600 for a hall, per IP, over sixty seconds".

## Sign-up and first organization

- **Actor:** a new host. **Precondition:** none. **Success:** the host is signed in, inside an organization, and can see `/rooms`.

| Step | Where | What happens |
|---|---|---|
| 1 | Browser → Clerk | `<SignUp>` is Clerk's own component ([`src/app/sign-up/[[...sign-up]]/page.tsx:23`](../src/app/sign-up/%5B%5B...sign-up%5D%5D/page.tsx#L23)). Clerk handles the account, email verification and organization creation. |
| 2 | Server | `proxy.ts` runs `clerkMiddleware`. It attaches the verified session but checks no paths ([`src/proxy.ts:7-22`](../src/proxy.ts#L7-L22)). |
| 3 | Server | `/rooms` calls `listRooms()` → `currentWorkspace()`. With no session or no organization this returns null, and the page redirects to `/sign-in` ([`src/app/rooms/page.tsx:20-23`](../src/app/rooms/page.tsx#L20-L23)). |
| 4 | DB | The first time an organization is seen, `callerWorkspace` inserts `workspaces(kind='organization', clerk_org_id)`. A unique index settles a race between two first requests ([`src/lib/rooms.ts:232-261`](../src/lib/rooms.ts#L232-L261)). This is the only place a Clerk id is written to the database. |
| 5 | Server | Plan limits come from Clerk's `has({ feature })` on the session. They are never stored in the database ([`src/lib/session.ts:30-36`](../src/lib/session.ts#L30-L36), [`src/lib/plan.ts:73-84`](../src/lib/plan.ts#L73-L84)). |

- **Authorization:** a Clerk role that maps to neither admin nor moderator gets no workspace (`currentWorkspace` returns null; [`src/lib/rooms.ts:279-282`](../src/lib/rooms.ts#L279-L282)).
- **Inferred:** the "you must belong to an organization" rule is a Clerk dashboard setting ("Membership required" is named at [`src/lib/rooms.ts:222-226`](../src/lib/rooms.ts#L222-L226)). It is not in code. The switcher hides the personal account (`hidePersonal`, [`src/components/screens/WorkspaceOrganizationSwitcher.tsx:26`](../src/components/screens/WorkspaceOrganizationSwitcher.tsx#L26)).
- **Not found:** a Clerk webhook. AskOne never hears about deleted users or organizations. The planned route is mentioned at [`netlify/edge-functions/host-post-limit.ts:27-28`](../netlify/edge-functions/host-post-limit.ts#L27-L28).

## Opening a room

- **Actor:** an admin. **Precondition:** fewer open rooms than the plan allows (Free 1, Premium 10), or fewer than 20 prepared rooms. **Success:** a room with a six-character code, in state `open` or `prepared`.

| Step | Where | What happens |
|---|---|---|
| 1 | Browser | `OpenRoomForm` offers moderation and defaults to `ai` ([`src/components/screens/OpenRoomForm.tsx:62`](../src/components/screens/OpenRoomForm.tsx#L62)). |
| 2 | Server | `openRoom`: origin check, `currentWorkspace()`, **`room:manage`** on the active workspace, then the `room` bucket at 30 a minute ([`src/app/actions.ts:128-135`](../src/app/actions.ts#L128-L135)). |
| 3 | Server → DB | `open_room` or `prepare_room` is called with the plan's `openRoomLimit`, `participantCap`, `branding` and AI allowance from the session ([`src/app/actions.ts:158-180`](../src/app/actions.ts#L158-L180)). If the new code collides with an existing one, the action retries up to 5 times. |
| 4 | DB | `open_room` locks the workspace row, counts its open rooms, and raises `room_limit_reached` at the limit ([`20260921120000_ai_moderation.sql:52-82`](../supabase/migrations/20260921120000_ai_moderation.sql#L52-L82), check at line 75). The `request_id` makes a retried request return the same room rather than create a second one. |

- **Deny cases:** a moderator fails `room:manage` and the action throws `NotAllowed`. At the limit, the host sees "close it first" ([`src/app/actions.ts:926-930`](../src/app/actions.ts#L926-L930)).
- **Related writes, same permission and bucket:** `openPreparedRoom`, `reopenRoom` (counts against the same limit, [`src/app/actions.ts:491-525`](../src/app/actions.ts#L491-L525)), `duplicateRoom`, `deletePreparedRoom`, `updateRoomName`, `updateRoomDescription`, and `updateRoomModeration`. Turning moderation off approves every waiting question at once. It requires a `pendingToken` that matches the current queue ([`src/app/actions.ts:286-311`](../src/app/actions.ts#L286-L311), `set_room_moderation` in [`20260921120000_ai_moderation.sql:120-148`](../supabase/migrations/20260921120000_ai_moderation.sql#L120-L148)).

## Joining by code or QR and asking

- **Actor:** an audience member, with no account. **Precondition:** the room is `open`, the visitor is not banned in this workspace, and the room is below its participant cap. **Success:** the question is stored. In a moderated room the asker is told it is waiting.

| Step | Where | What happens |
|---|---|---|
| 1 | Browser | The visitor opens `/r/<code>`. The page reads `public_room_snapshot` through `roomView`, using the visitor's token hash if one exists ([`src/lib/rooms.ts:402-404`](../src/lib/rooms.ts#L402-L404)). A code that matches no room is a 404. |
| 2 | Browser → Server | On first use, the page POSTs `{action:"prepare"}` to `/r/<code>/participate`. The server sets a signed, httpOnly visitor cookie and does nothing else ([`src/app/r/[code]/participate/route.ts:42-45`](../src/app/r/%5Bcode%5D/participate/route.ts#L42-L45), [`src/lib/visitor.ts:94-100`](../src/lib/visitor.ts#L94-L100)). |
| 3 | Edge | Every later POST counts toward the audience edge limit of 600 a minute per IP. |
| 4 | Server | The route checks origin, accepts only a 6-character code, and caps the body at 4 KB ([`src/app/r/[code]/participate/route.ts:20-40`](../src/app/r/%5Bcode%5D/participate/route.ts#L20-L40)). It then calls `askQuestion`. |
| 5 | Server → DB | `askQuestion`: room status must be `open`, body 1–300 characters, then `requireVisitor` → `join_room`. That function checks for a ban, creates the participant row and enforces the cap under a per-token advisory lock ([`20260919200000_temporary_bans_answered_queue.sql:52-78`](../supabase/migrations/20260919200000_temporary_bans_answered_queue.sql#L52-L78)). Then the `ask` bucket (12 a minute, keyed by token hash) applies ([`src/app/actions.ts:718-731`](../src/app/actions.ts#L718-L731)). |
| 6 | DB | `ask_question` inserts the question and the asker's own upvote in one transaction. Its status is `approved` when moderation is `none`, otherwise `pending` ([`20260921120000_ai_moderation.sql:200-231`](../supabase/migrations/20260921120000_ai_moderation.sql#L200-L231)). For AI moderation, the moderation flow below runs next. |

- **Deny cases:** no cookie ("Allow cookies…"), banned (message shows when the ban ends), room full, room closed or prepared ([`src/app/actions.ts:905-917`](../src/app/actions.ts#L905-L917)). The HTTP status is 429 when rate-limited, otherwise 400 ([`src/app/r/[code]/participate/route.ts:65-66`](../src/app/r/%5Bcode%5D/participate/route.ts#L65-L66)).
- **Trust boundary:** the browser supplies only the code, the text and a `requestId`. The participant id always comes from the cookie, through `join_room`.
- **Privacy:** no IP address is stored. Only a SHA-256 of the cookie secret is kept ([`src/lib/rate-limit.ts:5`](../src/lib/rate-limit.ts#L5), [`src/lib/visitor.ts:24-26`](../src/lib/visitor.ts#L24-L26)).
- Embedded audiences (Zoom or Meet attendees) use the same handler, re-exported at [`src/app/embed/r/[code]/participate/route.ts:3`](../src/app/embed/r/%5Bcode%5D/participate/route.ts#L3), with a partitioned `SameSite=None` cookie ([`src/lib/visitor.ts:38-47`](../src/lib/visitor.ts#L38-L47)).

## Voting

- **Actor:** an audience member. **Precondition:** an open room and a question that is `approved`. **Success:** a vote is toggled, and the response carries the new count.
- `setVote` follows the same admission steps as asking, then the `vote` bucket at 120 a minute ([`src/app/actions.ts:789-820`](../src/app/actions.ts#L789-L820)). `set_vote` refuses a question in another room or one still held back, returning the same error as for a missing question (`question_not_in_room`).

## Moderation by mode

The room's `moderation` column decides what happens after a question is inserted.

| Mode | New question | Who releases it |
|---|---|---|
| `none` | `approved` immediately | nobody |
| `manual` (Human moderation) | `pending` | a moderator |
| `ai` | `pending`, then classified while the asker's request is still open | the model, or a person when the model is unsure or unavailable |

### AI moderation, step by step

1. `ask_question` reserves one unit of the workspace's daily allowance in `ai_moderation_usage` ([`20260921120000_ai_moderation.sql:215-222`](../supabase/migrations/20260921120000_ai_moderation.sql#L215-L222)). If the allowance is spent, the question is stored as `moderation_source='person'` and waits for a human. The model is not called (unit test "does not call the provider when the transaction says the allowance was exhausted", `tests/unit/ai-moderation-actions.test.ts:110`). The console then shows `aiModerationPaused` ([`src/lib/rooms.ts:490-491`](../src/lib/rooms.ts#L490-L491)).
2. If the question contains a blocklisted word, the model is skipped and the question is held for a person ([`src/app/actions.ts:752-763`](../src/app/actions.ts#L752-L763)).
3. Otherwise the server POSTs to OpenRouter (`typesafe/jev-1.13`, 2.5-second timeout). It sends the room name, at most 300 characters of the description, and the question ([`src/lib/moderation-ai.ts:5-7`](../src/lib/moderation-ai.ts#L5-L7), [`src/lib/moderation-ai.ts:33`](../src/lib/moderation-ai.ts#L33), [`src/lib/moderation-ai.ts:234-252`](../src/lib/moderation-ai.ts#L234-L252)). The question text leaves AskOne here.
4. The result decides the status:

| Result | Status | RPC |
|---|---|---|
| Model unreachable: timeout, HTTP error or network error | stays `pending`; the allowance unit is refunded; source becomes `person` | `release_ai_moderation` ([`20260921120000_ai_moderation.sql:252-265`](../supabase/migrations/20260921120000_ai_moderation.sql#L252-L265)) |
| Malformed answer, or confidence below 0.8 | stays `pending` (the unit is spent) | `complete_ai_moderation` |
| Accept, confidence ≥ 0.8 | `approved` | `complete_ai_moderation` |
| Reject, confidence ≥ 0.8 | `hidden` with source `ai`. The asker still sees it, and moderators may approve it | `complete_ai_moderation` ([`20260921120000_ai_moderation.sql:233-250`](../supabase/migrations/20260921120000_ai_moderation.sql#L233-L250)) |

The mapping is `moderationStatus` ([`src/lib/moderation-ai.ts:205-208`](../src/lib/moderation-ai.ts#L205-L208)). Unit tests: "releases an allowance reservation and leaves $reason/$status pending", "spends a malformed model answer but holds it without invented metadata". The prompt never judges topic (owner, `2026-09-21`; [`src/lib/moderation-ai.ts:35-48`](../src/lib/moderation-ai.ts#L35-L48)).

### Display-name screening, in every room

- **Actor:** an audience member setting a name. This screening runs in every room, whatever its moderation mode ([`src/lib/moderation-ai.ts:72-75`](../src/lib/moderation-ai.ts#L72-L75)).
- **Sequence** ([`src/app/actions.ts:822-893`](../src/app/actions.ts#L822-L893)):
  1. Read any active name block for this workspace and token. This happens before validation, admission or spending rate limit.
  2. Validate (24 characters at most), admit the visitor, apply the `name` bucket (10 a minute).
  3. A blocklisted name is refused, with no sanction.
  4. Otherwise the model is called. The outcome is decided by `nameModerationOutcome` ([`src/lib/moderation-ai.ts:218-221`](../src/lib/moderation-ai.ts#L218-L221)).

| Outcome | Condition | What happens |
|---|---|---|
| Set | accept, confidence ≥ 0.9 | `set_participant_name` |
| Refuse (retype) | model unreachable, malformed answer, or confidence below 0.9 | nothing is written. Screening fails closed |
| Sanction | reject, confidence ≥ 0.9 | `sanction_participant_name`: a 24-hour name block across the workspace, and the name is cleared from every room the workspace owns ([`20260921150000_name_moderation.sql:49-69`](../supabase/migrations/20260921150000_name_moderation.sql#L49-L69)) |

Clearing a name skips the classifier. Unit test: "refuses an active workspace block before validation, admission, rate spend or classification" (`tests/unit/name-moderation-actions.test.ts:118`).

## Host actions: approve, hide, pin, answer, comment, ban

All of these are member writes on a room resolved from its code. The deny case is `NotAllowed`, thrown when the caller lacks the permission in *that room's* workspace, so a moderator of one organization can do nothing in another.

| Action | Permission | Bucket | DB call and transition | Code |
|---|---|---|---|---|
| Approve | `question:moderate` | `moderate` 120 | `set_question_status` pending or hidden → approved (from hidden only if the AI hid it) | [`src/app/actions.ts:563-565`](../src/app/actions.ts#L563-L565) |
| Hide (reject) | `question:moderate` | `moderate` 120 | pending → hidden | [`src/app/actions.ts:569-571`](../src/app/actions.ts#L569-L571) |
| Send back | `question:moderate` | `moderate` 120 | approved → pending | [`src/app/actions.ts:575-577`](../src/app/actions.ts#L575-L577) |
| Mark answered / unanswered | `question:moderate` | `moderate` 120 | approved ↔ answered (unpins) | [`src/app/actions.ts:932-966`](../src/app/actions.ts#L932-L966) |
| Pin | `question:moderate` | `moderate` 120 | `set_question_pinned`, approved questions only | [`src/app/actions.ts:967-984`](../src/app/actions.ts#L967-L984) |
| Comment (written answer) | `question:moderate` | `moderate` 120 | `save_question_answer`, up to 1,000 characters, not on pending questions, optionally marks answered | [`src/app/actions.ts:935-963`](../src/app/actions.ts#L935-L963), [`20260925090000_question_comments.sql:18-45`](../supabase/migrations/20260925090000_question_comments.sql#L18-L45) |
| Ban | `participant:ban` | `ban` 20 | `ban_participant`: a 24-hour ban on the token hash across the workspace; hides every question and word-cloud entry from that person in all the workspace's rooms, and marks them person-moderated so they leave the AI recovery list; renewing restarts the 24 hours | [`src/app/actions.ts:614-645`](../src/app/actions.ts#L614-L645), [`20260921120003_ban_reaches_hidden_rows.sql:23-62`](../supabase/migrations/20260921120003_ban_reaches_hidden_rows.sql#L23-L62) |

- If two moderators act at once, the second gets `question_not_moderatable` ("That question has already moved on."). The status change uses compare-and-set on `p_from` ([`20260925090000_question_comments.sql:50-64`](../supabase/migrations/20260925090000_question_comments.sql#L50-L64)).
- Unit tests: "refuses cross-workspace ban, pin and answer before a write" and "lets moderators pin and answer" (`tests/unit/actions-security.test.ts:42,50`).

## Projector

- **Actor:** nobody signs in. `/r/<code>/projector` is public. **Success:** the wall shows the top approved and answered questions and any live surveys, refreshing every 5 seconds.
- It reads `projectorView`, which deliberately passes **no visitor**. Even if the projector's browser holds the host's own visitor cookie, it shows approved and answered questions only (`2026-09-04`; [`src/lib/rooms.ts:406-425`](../src/lib/rooms.ts#L406-L425)).
- It writes nothing.

## Surveys

- **Actor:** an admin or moderator (`survey:manage`) creates, launches, closes and reveals. An audience member answers. **Success:** results are aggregated and shown to whoever may see them.

| Step | Who | Check | DB call | Code |
|---|---|---|---|---|
| Create or edit a draft | member | `survey:manage` in the owning workspace; refusal is a 404; `surveys` bucket 60 | `create_survey` (replay-safe through `request_id`), `update_survey`; at most 50 surveys per room | [`src/app/actions.ts:357-416`](../src/app/actions.ts#L357-L416) |
| Launch | member | same | `launch_survey`: the room must be `open`; draft → live. Several surveys may be live at once | [`20260916111649_surveys_and_report.sql:165-177`](../supabase/migrations/20260916111649_surveys_and_report.sql#L165-L177) |
| Answer (choice or rating) | visitor | admission + `answer` bucket 30 | `answer_survey`: one answer per participant; repeating the same answer is accepted, a different answer is `already_answered` | [`src/app/actions.ts:682-716`](../src/app/actions.ts#L682-L716), [`20260916111649_surveys_and_report.sql:203-241`](../supabase/migrations/20260916111649_surveys_and_report.sql#L203-L241) |
| Answer (word cloud) | visitor | same | `answer_word_cloud`, 1–40 characters, stored `approved` by default | [`src/app/actions.ts:649-680`](../src/app/actions.ts#L649-L680), [`20260919160000_word_cloud_and_private_quiz.sql:53-78`](../supabase/migrations/20260919160000_word_cloud_and_private_quiz.sql#L53-L78) |
| Hide a word | member | `survey:manage` | `hide_survey_text` | [`src/app/actions.ts:431-440`](../src/app/actions.ts#L431-L440) |
| Reveal or withhold results | member | `survey:manage` | `set_survey_results_public` | [`src/app/actions.ts:418-429`](../src/app/actions.ts#L418-L429) |
| Close | member | `survey:manage` | `close_survey`: live → closed. Nothing reopens a survey | [`20260916111649_surveys_and_report.sql:179-190`](../supabase/migrations/20260916111649_surveys_and_report.sql#L179-L190) |

**What participants can see** ([`src/lib/surveys.ts:54-92`](../src/lib/surveys.ts#L54-L92)):

| Results setting | Live survey | Closed survey |
|---|---|---|
| Private | question and the visitor's own choice only | removed from public screens |
| Public | counts **only after the visitor has answered** ("withheld" until then) | counts for everyone |

- **Quiz answer key:** a single-choice survey's correct option is serialized publicly only once the survey is **closed**, never while it is live ([`src/lib/surveys.ts:20-22`](../src/lib/surveys.ts#L20-L22), [`src/lib/surveys.ts:83-90`](../src/lib/surveys.ts#L83-L90)). The API adds `correct_option_id` only for closed choice surveys ([`src/lib/host-api.ts:107-111`](../src/lib/host-api.ts#L107-L111)). Unit test: "nests only allowlisted public aggregates after this visitor answers, never the live key" (`tests/unit/survey-dto.test.ts:29`).
- **Which surveys are shown:** public screens show every live survey. If none is live, they show the most recently closed batch ([`src/lib/surveys.ts:137-147`](../src/lib/surveys.ts#L137-L147)).
- **Word-cloud entries are not AI-moderated.** They are stored `approved` and appear at once when results are public. Only a moderator's hide or a ban removes them. Read from [`20260919160000_word_cloud_and_private_quiz.sql:19`](../supabase/migrations/20260919160000_word_cloud_and_private_quiz.sql#L19); no classifier call was found on this path.

## Closing a room

- **Actor:** an admin, from the console. The API and the MCP server can also close; see the agent flow below. **Precondition:** the room is `open`. **Success:** the room is `closed`, live surveys are closed, a close receipt and a Q&A snapshot are stored, and the closing host is emailed when email is configured.

| Step | Where | What happens |
|---|---|---|
| 1 | Server | `closeRoom`: origin check, resolve by room id, **`room:manage`** on the owning workspace, `room` bucket ([`src/app/actions.ts:463-473`](../src/app/actions.ts#L463-L473)). |
| 2 | DB | `close_room(room, recipient_hash)` runs in one transaction. It sets `status='closed'`, `closed_at`, and `purge_after = closed_at + 30 days`, and closes every live survey. Unless a receipt already exists for this `closed_at`, it inserts `close_emails` with the room name and a JSON snapshot of pending, approved and answered questions: body, written answer, display name, votes, pin. A prepared room is refused with `room_not_open` ([`20261006072323_l8_host_api_writes.sql:68-93`](../supabase/migrations/20261006072323_l8_host_api_writes.sql#L68-L93)). |
| 3 | Server → Clerk → Resend | If the receipt belongs to this host, `deliverCloseEmail` runs inside the same request (see [Email](#email)) ([`src/app/actions.ts:482-486`](../src/app/actions.ts#L482-L486)). |
| 4 | Server | The rooms list, console, audience page and projector are revalidated. |

- **Closing never fails because of email:** delivery errors are caught and the action still returns `{ ok: true }` ([`src/lib/close-email.ts:16-17`](../src/lib/close-email.ts#L16-L17)). The delivery message is discarded at this step. The host sees the receipt status on the closed console instead (below).
- **Closing stops participation and nothing else** (revised `2026-08-27`): questions stay readable at the same link, and an admin can reopen ([`src/app/actions.ts:491-494`](../src/app/actions.ts#L491-L494)). Reopening clears `closed_at` and `purge_after`.
- **Counts report:** the closed console reads `roomReportForRoom` (`room:read`, so moderators see it too) ([`src/lib/rooms.ts:467-469`](../src/lib/rooms.ts#L467-L469), [`src/lib/member-room-report.ts:14`](../src/lib/member-room-report.ts#L14)).
- **Export:** `GET /rooms/<code>/export` streams a CSV of pending, approved and answered questions, 250 rows per read. It needs **`room:manage`**, and anyone without it gets a 404. The `export` bucket allows 10 a minute ([`src/app/rooms/[code]/export/route.ts:10-42`](../src/app/rooms/%5Bcode%5D/export/route.ts#L10-L42)). `/export/surveys` uses the same check. Export works in any room state; the code does not require the room to be closed.
- **Data retention:** `purge_after` is set to 30 days, but **no job deletes closed organization rooms**. See [Scheduled work](#scheduled-work).

## Anonymous rooms from Zoom, Meet, Slides and ChatGPT

- **Actor:** a host with no AskOne account. **Success:** an open room in an anonymous workspace (`kind='zoom'` for every vendor).

**How each surface identifies the host.** In every case the identity is a keyed hash, `hashZoomUser(uid, API_TOKEN_PEPPER)`. The raw id is never stored.

| Surface | Host proof | uid | Code |
|---|---|---|---|
| Zoom | `x-zoom-app-context` decrypted with `ZOOM_CLIENT_SECRET` in `proxy.ts`, then a signed, partitioned host cookie on `/embed/zoom` | the Zoom uid | [`src/lib/zoom-host-cookie.ts:14-21`](../src/lib/zoom-host-cookie.ts#L14-L21), [`src/lib/zoom-host.ts:60-77`](../src/lib/zoom-host.ts#L60-L77) |
| Meet | Sign in with Google (ID token plus nonce), then a signed Meet host cookie | `google:<sub>` | [`src/app/embed/meet/sign-in/route.ts:40-52`](../src/app/embed/meet/sign-in/route.ts#L40-L52) |
| Slides | Google's service-account token **and** the user's ID token on every call | `google:<sub>`, the same workspace as Meet | [`src/lib/google-slides-auth.ts:17-31`](../src/lib/google-slides-auth.ts#L17-L31) |
| ChatGPT | `_meta["openai/subject"]`, accepted only from OpenAI's published IP ranges; off unless `CHATGPT_PLUGIN_ENABLED=1` | `chatgpt:<subject>` | [`src/lib/chatgpt-plugin.ts:248-263`](../src/lib/chatgpt-plugin.ts#L248-L263), [`src/lib/chatgpt-plugin.ts:311-312`](../src/lib/chatgpt-plugin.ts#L311-L312) |

**Start** (`start_zoom_room`, [`20261003120000_anonymous_room_lifetime.sql:62-122`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L62-L122)):

1. The database takes a global lifecycle lock and runs expiry for this workspace inline.
2. A replayed `request_id` returns the room it already created.
3. If the host already has an open room, a `confirmation` is returned instead of a new room. Once confirmed, the old room is closed.
4. **Daily start limits, per UTC day:** 10 per user, 30 per IP, 500 across the service ([`20261003120000_anonymous_room_lifetime.sql:100-102`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L100-L102); constants at [`src/lib/zoom-policy.ts:21-23`](../src/lib/zoom-policy.ts#L21-L23)). Only daily keyed hashes of the user and the IP are stored. For ChatGPT, the "IP" counted is the user, because every request arrives from OpenAI's servers ([`src/lib/zoom-host.ts:130-134`](../src/lib/zoom-host.ts#L130-L134)). Zoom fails closed when no client IP is available ([`src/lib/zoom-host.ts:112-113`](../src/lib/zoom-host.ts#L112-L113)).
5. The room is inserted with **Free limits and AI moderation always on**: cap 100, `moderation='ai'`, AI allowance 1,000, no branding ([`20261003120000_anonymous_room_lifetime.sql:115-117`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L115-L117)).

**Lifetime** (owner, `2026-10-02`): a room closes 48 hours after it opens and is deleted 7 days after it closes. 48 hours + 7 days + one 15-minute run must stay under Zoom's ten-day deletion requirement ([`src/lib/zoom-policy.ts:1-10`](../src/lib/zoom-policy.ts#L1-L10)). Both happen in the scheduled job and inline at every start or keep.

**Host controls in an ordinary browser:** the panel issues a one-time `/h/<code>` link that is valid for 10 minutes. The code is moved into a cookie and spent only when the person confirms on `/h` ([`src/app/h/[code]/route.ts:6-12`](../src/app/h/%5Bcode%5D/route.ts#L6-L12), [`src/app/h/actions.ts:12-18`](../src/app/h/actions.ts#L12-L18)). Host-panel writes (close, moderate, surveys) re-resolve the room *within the host's own workspace*. A foreign code and a missing code get the same not-found ([`src/lib/zoom-host.ts:88-100`](../src/lib/zoom-host.ts#L88-L100)).

## Keeping an anonymous room

- **Actor:** an anonymous host who signs up. **Precondition:** an unexpired keep ticket (1 hour) and an admin of the target organization. **Success:** the anonymous workspace's surviving rooms move into the organization, and the anonymous workspace is deleted.

| Step | Where | What happens |
|---|---|---|
| 1 | Panel → DB | `issue_zoom_keep_ticket` stores a **hash** of a random ticket that expires in 1 hour. |
| 2 | Browser → `/k/<code>` | The route checks the ticket's shape and moves it into a cookie scoped to `/keep`, then redirects to `/keep`. It never spends the ticket ([`src/app/k/[code]/route.ts:7-13`](../src/app/k/%5Bcode%5D/route.ts#L7-L13)). The older `/keep/receive?t=` link does the same ([`src/app/keep/receive/route.ts`](../src/app/keep/receive/route.ts)). |
| 3 | `/keep` | Visitors with no session are sent to `/sign-up?redirect_url=/keep`. The page shows a preview (rooms, question counts, whether the incoming open room will be closed). The GET writes nothing ([`src/app/keep/page.tsx:15-32`](../src/app/keep/page.tsx#L15-L32), [`src/lib/zoom-keep.ts:31-57`](../src/lib/zoom-keep.ts#L31-L57)). |
| 4 | Server | `confirmZoomKeep(expectedWorkspaceId)`: origin check, Clerk session, **`room:manage`** on the active organization. If the active organization differs from the one the preview showed, it refuses (`ZoomKeepTargetChanged`) ([`src/lib/zoom-keep.ts:17-27`](../src/lib/zoom-keep.ts#L17-L27), [`src/app/keep/actions.ts:9-31`](../src/app/keep/actions.ts#L9-L31)). |
| 5 | DB | `keep_zoom_rooms` takes the lifecycle lock, runs expiry, and re-checks the ticket. If the organization is already at its open-room limit, the incoming open room is closed. All rooms are moved, `request_id` is cleared, and closed rooms get `purge_after = closed_at + 30 days`. The usage counter moves too, and the anonymous workspace is deleted ([`20261001120000_anonymous_zoom_rooms.sql:245-288`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L245-L288)). |

- **Trust boundary:** the ticket proves where the rooms come from. Clerk plus `room:manage` prove where they go. The member side never accepts a Zoom or visitor cookie (unit test "does not substitute a Zoom host or visitor credential for the keep ticket", `tests/unit/zoom-keep-flow.test.ts:69`).
- **The ticket is single-use.** Deleting the anonymous workspace deletes its ticket through `on delete cascade` ([`20261001120000_anonymous_zoom_rooms.sql:36`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L36)). The `/keep` cookie is left to expire and authorizes nothing ([`src/app/keep/actions.ts:25-29`](../src/app/keep/actions.ts#L25-L29)).
- Once kept, the rooms fall under organization retention, which has no deletion job.

## An agent drafting a FAQ through MCP or REST

- **Actor:** a script holding an organization API token (REST `/api/v1`, or the host MCP server), or an agent connected to `/api/mcp` over Clerk OAuth. **Success:** the agent reads the room's Q&A, ordered for a FAQ, and writes the FAQ itself. AskOne generates no FAQ text: no FAQ generator was found, only the `faq` sort.

| Step | Where | What happens |
|---|---|---|
| 1 | Edge | `/api/*` is excluded from both edge limits ([`netlify/edge-functions/host-post-limit.ts:18-25`](../netlify/edge-functions/host-post-limit.ts#L18-L25)). |
| 2a | Server, token | `requireApiToken`: the hash must match a non-revoked token with the `rooms:read` scope, then the `host-api` bucket allows 60 a minute per token ([`src/lib/api-tokens.ts:57-75`](../src/lib/api-tokens.ts#L57-L75)). Writes also need `rooms:write` ([`src/lib/api-tokens.ts:15-18`](../src/lib/api-tokens.ts#L15-L18)). |
| 2b | Server, OAuth | `requireMcpPrincipal`: a Clerk OAuth token that includes an organization and the `user:org:read` scope. The workspace must already exist, and the user must hold **`token:manage`**, which only admins hold ([`src/lib/mcp-auth.ts:158-189`](../src/lib/mcp-auth.ts#L158-L189)). |
| 3 | Server → DB | `get_room_qa` → `apiRoomQa(…, faq=true)` → `question_feed` with sort `faq`: answered first, then approved by votes, then pending ([`src/lib/mcp-server.ts:132`](../src/lib/mcp-server.ts#L132), [`src/lib/host-api.ts:68-91`](../src/lib/host-api.ts#L68-L91)). The room is resolved inside the principal's workspace, so a foreign code and a missing code both return 404 ([`src/lib/host-api.ts:41-49`](../src/lib/host-api.ts#L41-L49)). |
| 4 | DB | Each call, refused or not, writes one row to `mcp_calls` (kept 13 months) ([`20261007160000_mcp_calls.sql:96-120`](../supabase/migrations/20261007160000_mcp_calls.sql#L96-L120)). |

- **Write tools:** `create_room`, `open_room`, `close_room`, `create_survey`, `close_survey`, `moderate_question`, `answer_question`. Plan limits come from Clerk's Backend API, not from a session ([`src/lib/host-api.ts:148-166`](../src/lib/host-api.ts#L148-L166)).
- **An API or MCP close sends no email:** it passes `p_recipient_hash: null`, so no receipt is created ([`src/lib/host-api.ts:186-194`](../src/lib/host-api.ts#L186-L194)).
- Every tool's scope and errors are in [api.md](api.md).

## Other side-effect flows

| Flow | Permission | External effect | Code |
|---|---|---|---|
| Mint or revoke an API token | `token:manage` (admin) | none; the `tokens` bucket allows 10 a minute | [`src/app/token-actions.ts:21-23`](../src/app/token-actions.ts#L21-L23) |
| Upload or remove the workspace logo | `room:manage` | stored in `workspace_logos` (256 KB at most); shown only where the room has `branding_enabled` | [`src/app/logo-actions.ts:23-49`](../src/app/logo-actions.ts#L23-L49) |
| Billing details, invoice correction, invoice now | `billing:manage` (admin). A write is refused if the active organization changed since the page loaded | HTTP calls to the invoice service ([`docs/contracts/`](contracts/invoice-service.v1.openapi.json)) | [`src/app/invoice-page-actions.ts:17-35`](../src/app/invoice-page-actions.ts#L17-L35), [`src/app/invoice-page-actions.ts:79-99`](../src/app/invoice-page-actions.ts#L79-L99) |

## Email

AskOne sends **exactly one** email of its own: the close email. Every other email (sign-up verification, organization invitations, billing) is sent by Clerk, outside this code *(inferred: Clerk's UI components handle those flows, and no other `sendMail` caller exists)*.

| Email | Trigger | Recipient | Provider path | Template inputs |
|---|---|---|---|---|
| "Q&A: <room name>" with a CSV attachment | An admin closes a room in the console, or presses **Retry Q&A email** | Only the host who closed it: their Clerk **primary, verified** address, looked up at send time ([`src/lib/organization-service.ts:4-8`](../src/lib/organization-service.ts#L4-L8)) | `fetch https://api.resend.com/emails`, 15-second timeout, `Idempotency-Key: close-room/<receipt id>` ([`src/lib/mail.ts:7-20`](../src/lib/mail.ts#L7-L20)) | the room name; a link to the console `/rooms/<code>`; a public link to `/r/<code>?view=answered`; a CSV of the question snapshot taken at close ([`src/lib/close-email.ts:30-35`](../src/lib/close-email.ts#L30-L35)) |

**Delivery** ([`src/lib/close-email.ts:15-59`](../src/lib/close-email.ts#L15-L59)):

- **No email addresses are stored.** The receipt keeps `recipient_hash = HMAC(PARTICIPANT_COOKIE_SECRET, "close-email:"+userId)` and a payload fingerprint ([`src/lib/close-email.ts:12-14`](../src/lib/close-email.ts#L12-L14), [`src/lib/close-email.ts:36-38`](../src/lib/close-email.ts#L36-L38)).
- **Before sending,** in order: the caller must be the same host, the email must not already be `sent`, `RESEND_API_KEY` and `EMAIL_FROM` must both be set, and the `email` bucket allows 5 a minute. Next, no other send may hold the lease, and the first attempt must be less than 23 hours old. Finally the host must have a verified address.
- **Claim:** `claim_close_email` sets `sending` with a 60-second lease. It refuses when the payload changed since the first attempt, for example a new address ([`20260915205500_snapshot_reads_and_delivery_identity.sql:77-92`](../supabase/migrations/20260915205500_snapshot_reads_and_delivery_identity.sql#L77-L92)).
- **On success:** `status='sent'` and `provider_id` are saved. **On failure:** the status goes back to `pending`.

**Retries and failure visibility:**

- Retries are **manual only**. The closed console shows "Q&A email sent", "Q&A email not yet confirmed" (with a **Retry** button), or "Email delivery is not configured" ([`src/components/screens/CloseEmailStatus.tsx:7-17`](../src/components/screens/CloseEmailStatus.tsx#L7-L17), [`src/app/email-actions.ts:10-28`](../src/app/email-actions.ts#L10-L28)). Only admins see it ([`src/components/screens/HostRoom.tsx:191`](../src/components/screens/HostRoom.tsx#L191)), and only the closing host can retry.
- After 23 hours, retries stop. Resend only deduplicates the same idempotency key for 24 hours, so a later retry could send a duplicate. The host is told to export instead ([`src/lib/mail.ts:6`](../src/lib/mail.ts#L6)).
- No background job retries. Failures write **no server log**: both `catch` blocks return a message and record nothing. The only trace is `close_emails.status` staying `pending`.
- Closes through the API, MCP, Zoom or the anonymous-room job send no email.
- Unit tests: "email failures never invalidate a committed close", "does not prepare or send an attachment to a different receipt recipient" (`tests/unit/close-email.test.ts`).

## Scheduled work

AskOne has **one** scheduled job. It runs in Postgres (pg_cron). No Netlify scheduled functions were found: `netlify.toml` has none, and the only GitHub workflow, `.github/workflows/gate.yml`, runs on `workflow_dispatch` only.

| Job | Schedule | Function | What it touches | Idempotency | Where to see runs |
|---|---|---|---|---|---|
| `askone-zoom-expiry` | `*/15 * * * *` ([`20261001120000_anonymous_zoom_rooms.sql:323-324`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L323-L324)) | `run_zoom_expiry()` → `expire_zoom_rooms()` (latest bodies: [`20261007160000_mcp_calls.sql:130-144`](../supabase/migrations/20261007160000_mcp_calls.sql#L130-L144), [`20261004120001_meet_sign_in_limits.sql:13-52`](../supabase/migrations/20261004120001_meet_sign_in_limits.sql#L13-L52)) | For **anonymous (`kind='zoom'`) workspaces only**, see the list below | Takes an advisory lock, then inserts a `job_runs` row for the 15-minute slot. If the slot already has a row, the run is skipped. A failed run rolls back and leaves no row | `job_runs` (kept 7 days). `GET /health/jobs` answers 503 when the newest slot is more than 60 minutes old ([`src/app/health/jobs/route.ts:21-31`](../src/app/health/jobs/route.ts#L21-L31), [`src/lib/job-health.ts:8`](../src/lib/job-health.ts#L8)). Supabase's `cron.job_run_details` *(inferred, standard pg_cron)* |

What one run of `askone-zoom-expiry` does:

- Closes open anonymous rooms that have passed `opened_at + 48h`, recording the close at that deadline, and closes their live surveys.
- Deletes anonymous rooms closed 7 or more days ago; deletion cascades to their questions, votes and survey answers.
- Deletes anonymous workspaces that have no rooms left.
- Deletes expired keep tickets, host-handoff tickets and Meet sign-in handshakes, and old `zoom_start_usage` counters.
- Deletes up to 10,000 `mcp_calls` rows older than 13 months.
- Deletes its own `job_runs` rows older than 7 days.

**Organization rooms are never deleted. This is confirmed.**

- `close_room` and `keep_zoom_rooms` set `purge_after = closed_at + 30 days` ([`20261006072323_l8_host_api_writes.sql:76`](../supabase/migrations/20261006072323_l8_host_api_writes.sql#L76), [`20261001120000_anonymous_zoom_rooms.sql:278`](../supabase/migrations/20261001120000_anonymous_zoom_rooms.sql#L278)).
- Nothing reads `purge_after` to delete. In SQL, the only room deletes are `expire_zoom_rooms` (anonymous workspaces only) and `delete_prepared_room`. In TypeScript, `purge_after` is selected but never acted on, and `purgeNote` is always `null` ([`src/lib/rooms.ts:105`](../src/lib/rooms.ts#L105): "no organization purge job runs yet"; [`src/lib/rooms.ts:689`](../src/lib/rooms.ts#L689)).
- The public pages state the gap and promise deletion on request ([`src/app/privacy/page.tsx:541-543`](../src/app/privacy/page.tsx#L541-L543), [`src/app/docs/close-a-room/page.tsx:96-101`](../src/app/docs/close-a-room/page.tsx#L96-L101)).

**Work that waits for traffic, not a schedule:**

| Work | Trigger | Code |
|---|---|---|
| Anonymous expiry for one workspace | Every anonymous start and keep calls `expire_zoom_rooms(workspace)` | [`20261003120000_anonymous_room_lifetime.sql:80-84`](../supabase/migrations/20261003120000_anonymous_room_lifetime.sql#L80-L84) |
| Demo room reset | A read of the demo room, at most once per 6 hours | [`src/lib/rooms.ts:587-603`](../src/lib/rooms.ts#L587-L603), [`20260921140000_demo_reset_restarts_the_clock.sql:33-47`](../supabase/migrations/20260921140000_demo_reset_restarts_the_clock.sql#L33-L47) |
| Close-email retry | The host presses Retry | [`src/app/email-actions.ts`](../src/app/email-actions.ts) |

**Looked for and not found:** cleanup of `action_limits` rows, of organization `ai_moderation_usage` rows, or of expired `participant_bans` and `participant_name_blocks`. Privacy says ban and block records are kept "as long as the workspace exists" ([`src/app/privacy/page.tsx:513-517`](../src/app/privacy/page.tsx#L513-L517)).

## Open questions

1. **Organization retention is promised but not enforced.** `purge_after` (30 days) is written and never acted on (see [Scheduled work](#scheduled-work)). The privacy page's retention list says organization data is "kept … for 30 days after it is closed" ([`src/app/privacy/page.tsx:505-508`](../src/app/privacy/page.tsx#L505-L508)); a later paragraph admits the job is not running. Looked in every migration and in `src/`.
2. **Close-email failures leave no trace in the logs.** Both `catch` blocks in [`src/lib/close-email.ts:52-58`](../src/lib/close-email.ts#L52-L58) swallow the error. `closeRoom` discards the delivery message ([`src/app/actions.ts:485`](../src/app/actions.ts#L485)). Is "not yet confirmed" on the console enough for operators?
3. **The moderation default differs by layer.** The form defaults to `ai` ([`src/components/screens/OpenRoomForm.tsx:62`](../src/components/screens/OpenRoomForm.tsx#L62)). The action falls back to `manual` when the field is missing ([`src/app/actions.ts:151-155`](../src/app/actions.ts#L151-L155)). The SQL column defaults to `none` ([`20260921120000_ai_moderation.sql:10`](../supabase/migrations/20260921120000_ai_moderation.sql#L10)). AGENTS.md says AI is the default (owner, `2026-09-21`). Only the form path was confirmed to produce `ai`.
4. **Word-cloud entries bypass AI moderation**, even in AI rooms and in anonymous rooms where AI is always on ([`20260919160000_word_cloud_and_private_quiz.sql:19`](../supabase/migrations/20260919160000_word_cloud_and_private_quiz.sql#L19); `answerWordCloud` makes no classifier call). Is that intended?
5. **Counter and ban tables grow without limit.** `action_limits`, organization `ai_moderation_usage`, and expired `participant_bans` and `participant_name_blocks` have no cleanup. Looked in all migrations.
6. **No Clerk webhook.** If an organization is deleted in Clerk, its workspace, rooms and tokens remain. The route is noted as planned ([`netlify/edge-functions/host-post-limit.ts:27-28`](../netlify/edge-functions/host-post-limit.ts#L27-L28)).
7. **Monitoring of `/health/jobs`** is described as a monitor's job ([`src/app/health/jobs/route.ts:5-17`](../src/app/health/jobs/route.ts#L5-L17)). Which monitor polls it is configured outside this repository and was not found.
