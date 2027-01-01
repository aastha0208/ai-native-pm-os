# Customer research

What AskOne's customers struggle with: one file per [problem](#problems-by-priority) and one per [source](#sources), linked both ways. The sources are simulated for the AskOne course and treated as real.

- [analysis.md](analysis.md): what the ranking means, how scoring works and what was left out.
- [competitors.md](competitors.md): the value curve and the alternatives customers use.
- [prompts.md](prompts.md): the prompts that made the page, for its *Prompts* tab.
- [community.json](community.json): the three Reddit threads, shown on the page's Community tab.
- The [customer problems page](https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC) shows all of it. To update it, ask Claude Code to *refresh the customer problems*; the steps are in the [skill](../../.claude/skills/refresh-customer-problems/SKILL.md).

The two lists below, and "Raised in" in each source, are written by the skill's build. Edit the problem and source files, not the lists.

## Problems by priority

<!-- ranking:start -->
| # | Problem | People | Impact | Confidence | Ease | Priority |
|---|---|---|---|---|---|---|
| 1 | [The questions that must be answered get lost in a fast, vote-ranked list](problems/must-answer.md) | 28 | 4.50 | 5 | 4 | 90.0 |
| 2 | [Nobody can tell when a question was asked or how long it has waited](problems/waiting-time.md) | 16 | 2.14 | 5 | 5 | 53.5 |
| 3 | [Answers don’t reach the person who asked, and askers want to stay anonymous](problems/answer-reaches-asker.md) | 19 | 2.88 | 4 | 3 | 34.5 |
| 4 | [Getting each question to the right person means sorting by hand, and hosts don’t know which topics to use](problems/right-person.md) | 15 | 2.18 | 5 | 3 | 32.6 |
| 5 | [The same practical questions, already answered elsewhere, eat live time](problems/repeat-questions.md) | 16 | 2.42 | 4 | 3 | 29.1 |
| 6 | [Hosts find out about plan limits when people are locked out](problems/surprise-limits.md) | 7 | 1.65 | 4 | 4 | 26.4 |
| 7 | [People far from the screen can’t scan the code or read the wall](problems/back-row.md) | 11 | 1.21 | 4 | 5 | 24.1 |
| 8 | [Harmless questions are hidden without a reason](problems/hidden-questions.md) | 9 | 1.44 | 4 | 4 | 23.1 |
| 9 | [Hosts and audiences can’t trust the vote count](problems/vote-trust.md) | 14 | 2.17 | 5 | 2 | 21.7 |
| 10 | [Turning a finished session into something to send takes manual work](problems/after-session.md) | 8 | 1.61 | 4 | 3 | 19.3 |
| 11 | [Companies that live in Microsoft Teams have to leave their meeting](problems/inside-teams.md) | 6 | 2.26 | 4 | 2 | 18.1 |
| 12 | [Invoices and payment don’t fit local rules](problems/invoices.md) | 7 | 1.37 | 4 | 3 | 16.4 |
| 13 | [The same question in different words splits the votes](problems/split-votes.md) | 5 | 1.68 | 3 | 3 | 15.2 |
| 14 | [Co-moderators can’t see who is handling what](problems/who-has-it.md) | 4 | 1.61 | 3 | 3 | 14.4 |
| 15 | [Connecting an AI assistant is confusing: people don’t know what access to give](problems/agent-access.md) | 4 | 1.01 | 3 | 4 | 12.1 |
| 16 | [An English-only interface leaves out part of the audience](problems/language.md) | 8 | 1.51 | 4 | 2 | 12.1 |
| 17 | [Quizzes end without a winner](problems/no-winner.md) | 6 | 0.92 | 4 | 3 | 11.0 |
| 18 | [Real names are refused, and one joke blocks naming for a day](problems/real-names.md) | 7 | 0.67 | 4 | 4 | 10.8 |
| 19 | [Rooms don’t open at the time the host set](problems/start-time.md) | 4 | 0.89 | 3 | 4 | 10.7 |
| 20 | [Company buyers can’t get AskOne past security and procurement](problems/procurement.md) | 7 | 2.42 | 4 | 1 | 9.7 |
| 21 | [Rooms are closed or changed and nobody knows who did it](problems/who-changed-it.md) | 4 | 0.98 | 3 | 3 | 8.8 |
| 22 | [A series of sessions needs a new room and link every time](problems/recurring.md) | 2 | 0.97 | 2 | 3 | 5.8 |
<!-- ranking:end -->

## Sources

<!-- sources:start -->
**Interviews:** [I-01](sources/I-01.md), [I-02](sources/I-02.md), [I-03](sources/I-03.md), [I-04](sources/I-04.md), [I-05](sources/I-05.md), [I-06](sources/I-06.md), [I-07](sources/I-07.md), [I-08](sources/I-08.md), [I-09](sources/I-09.md), [I-10](sources/I-10.md), [I-11](sources/I-11.md), [I-12](sources/I-12.md), [I-13](sources/I-13.md), [I-14](sources/I-14.md), [I-15](sources/I-15.md), [I-16](sources/I-16.md), [I-17](sources/I-17.md), [I-18](sources/I-18.md), [I-19](sources/I-19.md), [I-20](sources/I-20.md), [I-21](sources/I-21.md), [I-22](sources/I-22.md), [I-23](sources/I-23.md), [I-24](sources/I-24.md), [I-25](sources/I-25.md), [I-26](sources/I-26.md), [I-27](sources/I-27.md)

**Tickets:** [T-1001](sources/T-1001.md), [T-1002](sources/T-1002.md), [T-1003](sources/T-1003.md), [T-1004](sources/T-1004.md), [T-1005](sources/T-1005.md), [T-1006](sources/T-1006.md), [T-1007](sources/T-1007.md), [T-1008](sources/T-1008.md), [T-1009](sources/T-1009.md), [T-1010](sources/T-1010.md), [T-1011](sources/T-1011.md), [T-1012](sources/T-1012.md), [T-1013](sources/T-1013.md), [T-1014](sources/T-1014.md), [T-1015](sources/T-1015.md), [T-1016](sources/T-1016.md), [T-1017](sources/T-1017.md), [T-1018](sources/T-1018.md), [T-1019](sources/T-1019.md), [T-1020](sources/T-1020.md), [T-1021](sources/T-1021.md), [T-1022](sources/T-1022.md), [T-1023](sources/T-1023.md), [T-1024](sources/T-1024.md), [T-1025](sources/T-1025.md), [T-1026](sources/T-1026.md), [T-1027](sources/T-1027.md), [T-1028](sources/T-1028.md), [T-1029](sources/T-1029.md), [T-1030](sources/T-1030.md)

**Emails:** [E-01](sources/E-01.md), [E-02](sources/E-02.md), [E-03](sources/E-03.md), [E-04](sources/E-04.md), [E-05](sources/E-05.md), [E-06](sources/E-06.md), [E-07](sources/E-07.md), [E-08](sources/E-08.md), [E-09](sources/E-09.md), [E-10](sources/E-10.md), [E-11](sources/E-11.md), [E-12](sources/E-12.md), [E-13](sources/E-13.md), [E-14](sources/E-14.md), [E-15](sources/E-15.md), [E-16](sources/E-16.md), [E-17](sources/E-17.md), [E-18](sources/E-18.md), [E-19](sources/E-19.md), [E-20](sources/E-20.md), [E-21](sources/E-21.md), [E-22](sources/E-22.md), [E-23](sources/E-23.md), [E-24](sources/E-24.md), [E-25](sources/E-25.md), [E-26](sources/E-26.md), [E-27](sources/E-27.md), [E-28](sources/E-28.md), [E-29](sources/E-29.md), [E-30](sources/E-30.md), [E-31](sources/E-31.md), [E-32](sources/E-32.md), [E-33](sources/E-33.md), [E-34](sources/E-34.md), [E-35](sources/E-35.md), [E-36](sources/E-36.md)

**Reddit:** [R-01](sources/R-01.md), [R-02](sources/R-02.md), [R-03](sources/R-03.md)
<!-- sources:end -->

## Open questions

- How important is each problem to customers, and how satisfied are they today? The scores are judgment; nobody has been asked to rate them.
- Would hosts choose a tool because must-answer questions are never missed, or do they only expect it?
- How many anonymous askers would accept a private way to hear back?
