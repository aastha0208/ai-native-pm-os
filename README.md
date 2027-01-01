# AI-native PM Operating System

**An AI-native PM Operating System is about building layers of intelligence into your coding agent, one at a time.** It starts with the agent itself: the ground rules for how it works with you. Then you teach it your product, your customers, your market and how people behave, until it can help you decide what to build and learn whether it worked.

Each layer makes the next one smarter. The agent does the reading, sorting and scoring. The PM makes the decisions.

You don't need to write code. A coding agent is used because it can read files, run checks and keep its work. I built this with [Claude Code](https://claude.com/claude-code). The approach is designed to work with any coding agent that can read files and run commands.

*[AskOne](https://askone.org), a live Q&A product, is the case study. The system is the point.*

## The intelligence layers

| Layer | What you build into the agent | On AskOne |
|---|---|---|
| **1. Agent intelligence** | How it works with you: what it may do alone, what needs your approval, how it reports, and how its work is checked | [Operating rules](AGENTS.md#agency-and-approval-gates), [automatic checks](tests/unit/customer-research.test.ts) |
| **2. Product intelligence** | What the product really does, read from the code, with a source for every claim | [Product docs](docs/README.md), [Product Primer](https://claude.ai/artifact/AunEevBTQk9vMoULWdJfw9) |
| **3. Customer intelligence** | What customers struggle with, in their own words | [22 problems from 96 sources](docs/research/README.md) |
| **4. Market intelligence** | What else customers could use, and where you can stand out | [Competitor comparison](docs/research/competitors.md) |
| **5. Behaviour intelligence** | What people actually do in the product | [Usage snapshot](docs/product/analytics/clarity-2026-12-15.md) |
| **6. Decision intelligence** | What matters most, and how sure you can be | [Ranked problems, missing evidence](docs/research/analysis.md) |
| **7. Solution intelligence** | What to build, and a spec that traces back to the evidence | Not built yet |
| **8. Learning intelligence** | Whether it worked, and what to update in the layers below | Not built yet |

```mermaid
flowchart BT
  A["1. Agent intelligence: the ground rules"] --> P["2. Product"]
  A --> C["3. Customer"]
  A --> M["4. Market"]
  A --> B["5. Behaviour"]
  P --> D["6. Decision"]
  C --> D
  M --> D
  B -.-> D
  D -.-> S["7. Solution"]
  S -.-> L["8. Learning"]
```

Solid lines work today. Dotted lines are still to be built.

### What the PM decides

- **Agent:** what it may never do without asking.
- **Product:** what the product is for, and what the code can't answer.
- **Customer:** which sources count, and whether a problem may be merged or removed.
- **Market:** which segment to compare for, and where to stand out.
- **Behaviour:** which findings deserve action.
- **Decision:** whether the scores are right, and what to work on.
- **Solution:** what gets built.
- **Learning:** what to keep, change or stop.

### Why layers beat separate prompts

On its own, an AI agent forgets between sessions, sounds sure when it is guessing, and can act too freely. Here, what it learns stays in files it can read again, claims carry their evidence, and the rules say when to stop and ask. Then one layer sharpens the next:

- **Product → decisions.** How easy a problem is to fix is a rough estimate from reading the code, not a guess from the complaint.
- **Market → decisions.** When a second look showed that competitors already handled some problems better than first thought, those problems' scores went down.
- **Customers + behaviour.** Customers ask for AskOne inside Microsoft Teams, and the usage snapshot shows visits arriving from links shared in Teams. Neither settles it alone; together they make it worth sizing.

### How it has evolved

On AskOne, product intelligence came first and the ground rules two days later. Start with the rules: everything after them depends on how the agent works with you.

| When | What was added |
|---|---|
| 15 December 2026 | Product intelligence, and the first usage snapshot |
| 17 December 2026 | Agent intelligence: operating rules, and tests that check every link and code citation |
| 31 December 2026 | Customer, market and decision intelligence, and a skill that refreshes them |
| 1 January 2027 | A wider competitor comparison |
| Next | A spec for the top problem, then measuring the result |

## What it's made of

| Part | Job | Where |
|---|---|---|
| **Operating rules** | What the agent may do alone, what needs approval, how it reports | [AGENTS.md](AGENTS.md) |
| **Knowledge** | What is known about the product and its customers | [docs/](docs/README.md) |
| **Skills** | Repeatable jobs, written as instructions the agent follows | [refresh-problem-map](.claude/skills/refresh-problem-map/SKILL.md), [refresh-product-guide](.claude/skills/refresh-product-guide/SKILL.md) |
| **Checks** | Catch a misquote, a broken link or a dropped source | [customer-research.test.ts](tests/unit/customer-research.test.ts), [docs-links.test.ts](tests/unit/docs-links.test.ts) |
| **Pages** | Show the knowledge to people who won't read Markdown | [artifacts/](artifacts) |
| **Prompts** | The prompts behind the problem map, to run again or adapt | [prompts.md](docs/research/prompts.md) |

The skills are set up for both Claude Code (`.claude/skills/`) and Codex (`.agents/skills/`). A weekly check can run the refresh skill on a schedule; the schedule is set in the Claude app, not in this repository.

## Case study: AskOne

**Starting point:** a codebase with a one-page product overview, and a pile of customer feedback. The customers are simulated for a course and treated as real.

**What the system produced, as of 1 January 2027:**

- Product docs written from the code, with the file and line behind each claim, and an interactive primer
- 96 sources merged into 22 problems, ranked by impact × confidence × ease
- 207 customer quotes, each checked against its source
- A comparison with the competitors and workarounds customers use today

**What it found:** the questions that must be answered get lost in a fast, vote-ranked list. That is the top problem, raised by 28 people. The top two problems held their place in the top five when the scores were varied at random; third to sixth are close, so their order is not worth arguing over.

**What it doesn't know** is written down too: the scores are judgment, and no customer has been asked to rate them. See the [open questions](docs/research/README.md#open-questions).

## Try it on your own product

The system is still tied to AskOne, so this takes some manual work today.

1. **Set the ground rules.** Adapt [AGENTS.md](AGENTS.md): your product overview, and what the agent must ask you about.
2. **Write the product docs.** Ask the agent to document your product from its code, citing file and line.
3. **Build the problem map.** Run the [prompts](docs/research/prompts.md) in order on your own interviews, tickets and emails.
4. **Point the refresh skill at your sources.** Change its source table and page link, and the AskOne wording in its page template.
5. **Keep the checks.** They are what make the output worth trusting.

## Limits and next steps

- **Proven on one product.** A second one is the real test.
- **Only run with Claude so far.** The live pages, the weekly check and the Google Drive connection use Claude's own features and would need replacing in another agent.
- **Product details are built into the skills.** They should move into one setup file.
- **It stops at layer 6.** Nothing has gone from a ranked problem to a spec yet, and behaviour data doesn't feed the ranking.
- **Reddit search is built but not connected.** It needs Reddit's approval, so threads come in as a file.

## The AskOne code

This is a snapshot of AskOne's source, prepared for the course [AI-native PM with Claude](https://productfaculty.com/courses/ai-native-pm-with-claude/). It has no credentials and doesn't track what is live on askone.org.

You don't need to run the app. To run the checks you need Node 22, and no accounts or keys:

```
npm ci
npm run typecheck
npx vitest run tests/unit
```

Running the app itself takes your own Supabase project, Clerk instance and OpenRouter key; `.env.example` lists the variables. The stack and a map of the code are in [AGENTS.md](AGENTS.md#stack).

## Credits

- **AskOne and its source code:** Paweł Huryn (HURYN Sp. z o.o.).
- **Operating rules:** the approval gates and working rules in `AGENTS.md` are adapted from Paweł Huryn's.
- **Problem map:** its layout follows the course's example map. The competitor analysis used the `competitor-analysis` and `value-curve` skills from [phuryn/product-engineering](https://github.com/phuryn/product-engineering).
- **Vendored skills:** from [Clerk](https://github.com/clerk/skills) and [Supabase](https://github.com/supabase/agent-skills), under the MIT license, which they keep.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md). You may read, run and change this repository for learning, research and other noncommercial purposes. Commercial use is not permitted.
