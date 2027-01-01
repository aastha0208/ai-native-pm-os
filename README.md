# AI-native PM OS

A working system for doing product management with an AI agent. The agent reads, sorts, scores and keeps things up to date. The PM makes the decisions. Every claim traces back to its evidence, and nothing that can't be undone happens without a person's yes.

It is built by Aastha Singh and shown on a real product as a case study: [AskOne](https://askone.org), a live Q&A tool for talks, webinars and cohort sessions. AskOne is the example, not the point. Its code is here because the system reads it.

## Why it exists

A PM's knowledge is usually scattered: behaviour in the code, complaints in tickets, reasoning in someone's head. An AI agent can read all of it, but on its own it forgets between sessions, sounds sure when it is guessing, and can act too freely.

This system answers each of those with something kept in the repository:

| Problem | Answer |
|---|---|
| It forgets | Product knowledge lives in plain Markdown files that the agent reads and updates |
| It guesses | Claims cite a file, a line or a customer's exact words; inferences are marked; tests check the quotes and links |
| It acts too freely | Written rules say what it may do alone and what needs approval |
| The work goes stale | Skills turn a one-off analysis into something that can be run again |

## How it works

| Stage | What the agent does | What the PM decides | AskOne example | Status |
|---|---|---|---|---|
| **1. Understand** the product | Reads the code and writes cited docs | What the product is for, and what the code can't answer | [Product docs](docs/README.md), [Product Primer](https://claude.ai/artifact/AunEevBTQk9vMoULWdJfw9) | Working |
| **2. Discover** problems | Merges interviews, tickets, emails and posts into problems, with quotes | Which sources count; whether a problem may be merged or removed | [Customer research](docs/research/README.md) | Working |
| **3. Prioritize** | Scores impact, confidence and ease; compares competitors; tests how firm the order is | Whether the scores are right, and what to work on | [Analysis](docs/research/analysis.md), [Competitors](docs/research/competitors.md) | Working |
| **4. Stay current** | Adds new sources, re-scores and updates the same page | When to refresh, and what to do when the ranking moves | [Refresh skill](.claude/skills/refresh-problem-map/SKILL.md) | Working |
| **5. Measure** | Reads usage data and traces findings to the code | Which findings deserve action | [Usage snapshot](docs/product/analytics/clarity-2026-12-15.md) | One snapshot |
| **6. Specify** a solution | | | | Not built yet |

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

1. **Set the rules.** Adapt [AGENTS.md](AGENTS.md): your product overview, and what the agent must ask you about.
2. **Write the product docs.** Ask the agent to document your product from its code, citing file and line.
3. **Build the problem map.** Run the [prompts](docs/research/prompts.md) in order on your own interviews, tickets and emails.
4. **Point the refresh skill at your sources.** Change its source table and page link, and the AskOne wording in its page template.
5. **Keep the checks.** They are what make the output worth trusting.

## Limits and next steps

- **Proven on one product.** A second one is the real test.
- **Product details are built into the skills.** They should move into one setup file.
- **It stops at ranked problems.** Next is taking the top problem through to a spec, then measuring the result.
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
