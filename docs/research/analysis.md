---
artifact: "https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC"
analysed: "2026-12-31"
---

# What the research says

The words around the numbers on the [customer problems page](https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC). A name in double braces is filled in when the page is built, so counts, ranks and percentages always match the files. The words are written by hand: re-read them whenever the ranking changes.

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

## Firmness: The first two are solid; third to fifth are close

I changed my scores at random 10,000 times to see which problems stayed in the top five.

### What the trials show

- **Problems 1 and 2 hold.** They stayed in the top five in {{in_top5:1}}% and {{in_top5:2}}% of trials.
- **Problems 3, 4 and 5 are close to level.** Their priorities are {{score:answer-reaches-asker}}, {{score:right-person}} and {{score:repeat-questions}}, and they made it in {{in_top5:answer-reaches-asker}}%, {{in_top5:right-person}}% and {{in_top5:repeat-questions}}% of trials. Don't read much into their order.
- **The sixth could replace one of them.** Surprise plan limits made it in {{in_top5:surprise-limits}}%.

Each trial moved importance and satisfaction increase by up to 0.15 and every other score by up to 1 point.

### What I left out

- **Part of the Reddit export.** Repeated texts count once, for whoever posted first. Two comments by u/PawelHuryn are left out because the account appears to belong to the course team.
- **The class session export** in the same folder. It holds questions from a real class, not customer feedback.
- **Two spam messages** ([T-1024](sources/T-1024.md), [E-22](sources/E-22.md)).
- **Venue Wi-Fi, Zoom freezes and how to cancel.** These aren't AskOne problems, or they are simple questions.

## Reddit: Reddit backs the top five and adds no new problems

I added three Reddit threads after the first ranking. Read them on the [Community](#community) tab.

### What changes in the ranking

- **The top five keep their order.** Must-answer questions go from 25 to 28 people and stay far ahead.
- **More people describe four of the others.** Waiting time goes from 14 to 16, answers reaching the asker from 16 to 19, the right person from 13 to 15 and repeated questions from 13 to 16.
- **One low problem moves up.** Quizzes without a winner go from #21 to #{{rank:no-winner}}, because one comment lifts it over the six-person line for confidence. Don't read much into it.

### What Reddit adds

- **“Important” also means urgent.** It isn't only who asks: a question about a broken video stream needed an answer within a minute and had two votes ([R-03](sources/R-03.md)).
- **A disagreement.** One comment, with a score of 7, says votes should decide and the tool isn't at fault ([R-03](sources/R-03.md)).
- **Drafts, not automatic answers.** The top comment on repeated questions refuses a bot that answers by itself but accepts a draft a mentor approves ([R-01](sources/R-01.md)).

### How far to trust it

Three accounts wrote almost everything, and each speaks as several different people. Four texts appear twice, word for word, and Reddit removed 9 of the 35 comments. Each account counts as one person, so Reddit adds detail more than weight.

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
