---
artifact: "https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC"
analysed: "2026-12-31"
---

# What the research says

The words around the numbers on the [Problem/Opportunity Map](https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC). A name in double braces is filled in when the page is built, so counts, ranks and percentages always match the files. The words are written by hand: re-read them whenever the ranking changes.

## Headline: Hosts keep losing the questions that matter most

I read {{sources}} interviews, support tickets, emails and Reddit accounts and merged what people said into {{problems}} problems, ranked by impact × confidence × ease. Problems {{rank:must-answer}}, {{rank:waiting-time}} and {{rank:right-person}} are one story: moderators run a second system in spreadsheets and chats because the list doesn't show what matters, what has waited longest or who should take it.

> **Simulated sources, treated as real.** The customers were invented for the AskOne course. The page describes problems and doesn't evaluate solutions.

## Figures

- **{{people}}** people behind the scored problems, from {{usable}} usable sources
- **{{problems}}** problems after merging
- **{{top_people}}** people describe the top problem
- **{{top_premium}}** of those {{top_people}} are on Premium teams

## Top five: Problems to solve first

Work on these five next, in this order. Explore solutions for {{rank:must-answer}}, {{rank:waiting-time}} and {{rank:right-person}} together.

### Two problems need a separate decision

Missing security paperwork ([procurement](problems/procurement.md)) and no [Microsoft Teams app](problems/inside-teams.md) rank low because they are hard to fix. But they are behind a blocked renewal ([I-23](sources/I-23.md)), a cancellation ([E-27](sources/E-27.md)) and a stalled rollout to about 2,000 people ([E-25](sources/E-25.md)). This ranking can't settle whether AskOne wants to sell to large companies.

## Firmness: The first two are solid; third to sixth are close

I changed my scores at random 10,000 times to see which problems stayed in the top five.

### What the trials show

- **Problems 1 and 2 hold.** They stayed in the top five in {{in_top5:1}}% and {{in_top5:2}}% of trials.
- **Problems 3, 4 and 5 are close to level.** Their priorities are {{score:answer-reaches-asker}}, {{score:right-person}} and {{score:repeat-questions}}, and they made it in {{in_top5:answer-reaches-asker}}%, {{in_top5:right-person}}% and {{in_top5:repeat-questions}}% of trials. Don't read much into their order.
- **Fifth place is the least certain.** Surprise plan limits are sixth with {{score:surprise-limits}} and made it in {{in_top5:surprise-limits}}%. A newer tool already answers repeated questions, which narrows the lead ([what competitors do](#market)).

Each trial moved importance and satisfaction increase by up to 0.15 and every other score by up to 1 point.

### What I left out

- **Part of the Reddit export.** Repeated texts count once, for whoever posted first. Two comments by u/PawelHuryn are left out because the account appears to belong to the course team.
- **The class session export** in the same folder. It holds questions from a real class, not customer feedback.
- **Two spam messages** ([T-1024](sources/T-1024.md), [E-22](sources/E-22.md)).
- **Venue Wi-Fi, Zoom freezes and how to cancel.** These aren't AskOne problems, or they are simple questions.

## Reddit: Reddit backs the top five and adds no new problem

I compared each finding from three Reddit threads with the interviews, tickets and emails. Reddit adds detail and some useful doubt, but it doesn't change the order. The threads are on the [Community](#community) tab.

### What it does to the priorities

- **Same top five, same order.** Without Reddit, the five score 90.0, 53.0, 33.6, 32.2 and 28.1, and the sixth 27.2 (checked on 31 December 2026).
- **More people behind each.** Reddit adds three people each to problems {{rank:must-answer}}, {{rank:answer-reaches-asker}} and {{rank:repeat-questions}}, and two each to {{rank:waiting-time}} and {{rank:right-person}}.
- **One low problem leans on it.** Quizzes without a winner are #{{rank:no-winner}} with Reddit and #21 without, because of one comment.

### What I counted once

- **One hidden question, two sources.** The “kill a feature” question is in [E-35](sources/E-35.md) and [R-01](sources/R-01.md). It now counts once. R-01 still counts for another hidden question; if both sources are the same person, that problem has 8 people instead of 9 and keeps its place.
- **One account, one person.** The three accounts each speak as several different people, and four texts appear twice, word for word.
- **Similar, but kept apart.** Two board chairs' stories ([R-02](sources/R-02.md), [T-1013](sources/T-1013.md)) and two six-week courses ([R-02](sources/R-02.md), [T-1016](sources/T-1016.md)) differ in audience size and in what happened. I can't rule out that they overlap.

### How far to trust it

Three accounts wrote almost everything within half an hour, and Reddit removed 9 of the 35 comments. Read it as three voices, not a community.

## Findings: Each Reddit finding against the map

| Finding | What it does | Compared with other feedback | Sources |
|---|---|---|---|
| A CEO's, a sponsor's and a board chair's questions were missed or answered late | Reinforces #{{rank:must-answer}} | 25 people say the same elsewhere. Pinning is again too public to help | [R-01](sources/R-01.md), [R-02](sources/R-02.md), [R-03](sources/R-03.md) |
| A question about a broken video stream needed an answer within a minute and had two votes | Reinforces #{{rank:must-answer}} | “Important” also means urgent, as with a customer's outage in [I-13](sources/I-13.md) | [R-03](sources/R-03.md) |
| Nobody can tell how old a question is | Reinforces #{{rank:waiting-time}} | 14 people elsewhere, from both sides of the room | [R-02](sources/R-02.md), [R-03](sources/R-03.md) |
| Askers don't learn that they were answered, so one asked again in the chat | Reinforces #{{rank:answer-reaches-asker}} | 16 people elsewhere. New detail: silence creates duplicates | [R-01](sources/R-01.md), [R-02](sources/R-02.md), [R-03](sources/R-03.md) |
| Teams sort by topic by hand and don't know which topics to use | Reinforces #{{rank:right-person}} | 13 people elsewhere, with the same spreadsheet | [R-01](sources/R-01.md), [R-02](sources/R-02.md) |
| 70% of one course's questions are logistics | Reinforces #{{rank:repeat-questions}} | Others say 40–60% | [R-02](sources/R-02.md) |
| Hidden harmless questions, doubtful votes, a code too small to scan, quizzes without a winner | Reinforces #{{rank:hidden-questions}}, #{{rank:vote-trust}}, #{{rank:back-row}} and #{{rank:no-winner}} | One Reddit voice each. The doubt about votes is partly hearsay | [R-01](sources/R-01.md), [R-02](sources/R-02.md) |
| Votes should decide, and a fast list is by design | Challenges an assumption: some questions should beat the votes | It scored 7, but the same account has a moderator who only watches for VIPs | [R-03](sources/R-03.md) |
| A person watching for names works better than any setting | Challenges an assumption: hosts need the product to solve this | Others did this and still missed some ([R-02](sources/R-02.md), [I-24](sources/I-24.md)) | [R-03](sources/R-03.md) |
| The CEO was just “Guest”, so nobody spotted the question | Challenges an assumption: names show who matters | [T-1010](sources/T-1010.md) and [E-03](sources/E-03.md) also can't tell who asked | [R-02](sources/R-02.md) |
| No bot should answer by itself; a draft someone approves is fine. A pinned document halved the repeats | Challenges an assumption: hosts want automatic answers | Some ask for them ([E-17](sources/E-17.md), [T-1016](sources/T-1016.md)); several fear a wrong one | [R-01](sources/R-01.md), [R-03](sources/R-03.md) |
| Asking for an email would stop half the askers | Challenges an assumption: hosts can simply collect contacts | A host and an asker agree here; [E-30](sources/E-30.md) wants the emails | [R-02](sources/R-02.md), [R-03](sources/R-03.md) |
| Member events with a board and sponsors, 600–800 people | Suggests an underserved segment: associations | [E-16](sources/E-16.md) and [T-1013](sources/T-1013.md) run the same kind of event and had the same miss. A lead, not proof | [R-01](sources/R-01.md), [R-02](sources/R-02.md) |
| Someone took the moderation lists for topic sorting | Possible new problem, not added | One person, who accepted the correction. A problem needs two | [R-03](sources/R-03.md) |
| No competing product is named | No evidence on competitors | The complaints are about workarounds: sheets are “ugly but works”. What the map says about Slido and Teams comes from other sources | [R-01](sources/R-01.md), [R-02](sources/R-02.md), [R-03](sources/R-03.md) |

## Decide: What to find out before building anything

The ranking says where to look next, not what to build. No customer has rated these problems, no engineer has checked the ease scores, and all the sources are simulated.

| Problem | What we don't know | Evidence to get | It would change my mind if |
|---|---|---|---|
| #{{rank:must-answer}} Must-answer questions | How often it happens, and whether a person watching is enough | The last three large sessions of 6–8 moderators: which questions had to be answered and which were missed. From usage data, how many rooms have 300+ people and several moderators | Teams with a dedicated watcher miss almost nothing, or such rooms are rare |
| #{{rank:waiting-time}} Waiting time | Whether seeing the age changes what gets answered | A test of the list with and without times, with moderators and with askers | Moderators choose the same questions, or hosts don't want the room to see long waits |
| #{{rank:answer-reaches-asker}} Answers reaching the asker | How many anonymous askers want to hear back, and on what terms | Ask at the end of real sessions, stating exactly what the organizer can see | Most askers decline even when they stay anonymous |
| #{{rank:right-person}} The right person | Whether topics are the real need, or only who should answer | Five real exports, each sorted by two people from the same team | The two people sort them differently, or nobody uses the groups afterwards |
| #{{rank:repeat-questions}} Repeated questions | How big the share really is, and how much a pinned document already solves | Count the repeats in about ten sessions, half of them with a pinned document | The pinned document removes most of them |
| Associations as a segment | Whether there are enough of them, and whether they pay | How many current customers are associations, plus five interviews | There are few, or they run one event a year and stay on Free |

### Before choosing between them

- **Ask customers to rate the top seven** for importance and for how well they manage today. Three to five are too close to separate on my scores.
- **Get an engineer's estimate** for the top five. Ease is a third of the ranking.

### How sure the first place is

Must-answer questions stay first even if solving them helped half as much as I assumed. That makes it the safest one to investigate first, not yet a decision to build.

## Method: How the scores work

**Impact (0–5)** is the average of customer value and business impact.

- **Customer value** is people × importance × expected satisfaction increase, scaled so the highest problem ({{max_formula}}) gets 5.
- **Business impact** is the average of revenue signals (renewals, cancellations, upgrades) and the gap competitors leave open.

**Confidence (0–5).** 5 means at least 10 people across interviews, tickets and emails (Reddit can add to them but not replace them), describing what they do about it. 4 means at least 6 people and two source types. I took a point off where the evidence pulls both ways.

**Ease (0–5)** is a rough guess from reading AskOne's code at the smallest step that would clearly help. It isn't an engineering estimate, and it will change once there are solutions to compare.

“People” is how many raised a problem, not how many users have it. One person counts once per problem and can count in several. A Reddit account counts as one person, however much it posts. Importance, satisfaction increase and business impact are my judgment from what people said. A short survey on the top seven would replace most of the guesswork.

## Notes: Single requests and praise

**Raised once, not scored.** A view for the speaker on stage ([E-01](sources/E-01.md)). Attendees replying to each other ([E-04](sources/E-04.md)). Asking one question without a name while otherwise named ([E-12](sources/E-12.md)). The promotional line on Free rooms ([E-15](sources/E-15.md)).

**Already there, but hard to find.** Approving questions before they show ([E-23](sources/E-23.md)).

**Praise.** Two notes were mostly thanks ([E-21](sources/E-21.md), [T-1022](sources/T-1022.md)). AI moderation is also praised in [I-22](sources/I-22.md) and [E-27](sources/E-27.md).
