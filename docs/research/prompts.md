# The prompts behind the page

The [Problem/Opportunity Map](https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC) shows these on its *Prompts* tab. The steps and layout follow the course map's tab (Aastha, `2027-01-01`). Prompts 1, 2, 3b and 4 are as Aastha typed them; 0 and 3 were never run here and are written for this page. Under each step: what it makes, the prompt, and an optional note. Text in square brackets is a blank to fill in.

## Step 0: Optional: install the product pack

Adds the competitor-analysis and value-curve skills to your project, so Claude can pick them up by itself. Not needed: this page was made without it, and Claude read both from GitHub.

### Prompt

Install the skills from phuryn/product-engineering on GitHub for this project only, and keep them up to date.

## Step 1: Find and rank customer problems

Builds [Analysis](#analysis) and [Sources](#sources).

### Prompt

I want to understand my customers' problems before we think about solutions. Analyze the interviews, emails and support tickets in [folder or connector]. They're simulated for this course but treat them as real.

Merge and deduplicate what people say into problems to solve. Keep them solution-agnostic where you can: a description may mention example solutions, but don't analyze solutions yet. For each problem, give:

- Persona
- Problem or opportunity
- Current solutions and alternatives
- Impact (0–5): (number of people × importance × expected satisfaction increase) + business impact, normalized to 0–5
- Confidence (0–5)
- Ease (0–5)

Prioritize by Impact × Confidence × Ease and recommend the top 5. For business impact, use the competitor-analysis and value-curve skills from phuryn/product-engineering on GitHub.

Present it as an artifact. I need to check where every finding came from. Shorten customers' surnames to an initial.

## Step 2: A Reddit skill

Builds a skill that searches Reddit. Here it is built but has never searched Reddit, which has to approve access first.

### Prompt

Create a skill for searching Reddit using the Reddit API, so I can research what people say about our product.

### Note

**First, get access from Reddit.**

1. Ask Reddit to approve your use of its API, as its [policy](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy) requires.
2. Once approved, create a **script** app at [reddit.com/prefs/apps](https://www.reddit.com/prefs/apps).
3. Reddit then shows a Client ID and a Secret. Save them in the file Claude names, never in the chat.

No access? Use prompt 3b, which reads the threads from a file.

## Step 3: What Reddit adds (Skipped)

Needs the Reddit skill from prompt 2 to be connected, so it wasn't run here. Prompt 3b did the job instead.

### Prompt

Search Reddit with the skill you made and find what people say about our product in [subreddit]. Add it to the problem map as a new source, and tell me whether it changes the picture.

## Step 3b: Optional: from the export file

Replaces prompt 3 without Reddit, and is the one used here. Get [reddit_export.md](https://drive.google.com/file/d/1mZGXemE0VK4q4UK7U_1lrZLkJ5fyueAO/view) from the course's Google Drive first. It made [What Reddit changes](#reddit) and the [Community](#community) tab.

### Prompt

Analyze reddit_export.md. Add it to the problem map as a new source, and tell me whether it changes the picture.

## Step 4: Keep it up to date

Saves the research as files and makes a skill that rebuilds this page at the same link, then checks for new sources every Monday. Here the check reads Google Drive, and its summary stays in the Monday run instead of Slack.

### Prompt

Save this research as Markdown in docs/research/: one file per problem and one per source, linked to each other.

Then create a skill that refreshes this artifact from those files. Put the artifact's template inside the skill. When I add new sources, the skill should rebuild the page and republish it at the same URL, not as a new artifact.

Then every Monday morning, check for new [interview notes in a folder or connector], [emails in an inbox or connector], [support tickets in a tool or connector] and posts in [subreddit]. Update the research and the artifact, and send me a summary in [Slack channel]: what's new, and whether the top 5 changed. Ask me before deleting a problem or a source.
