# The prompts behind the page

The [customer problems page](https://claude.ai/artifact/HxoLYofDj4r9Jw9XGrTbmC) shows these on its *Prompts* tab, in this order. Under each step: what it made, the prompt as it was typed, and an optional note. Text in square brackets is a blank to fill in. Questions, button answers and requests to save the work are left out.

## Step 1: Find and rank customer problems

Built the [Analysis](#analysis) and [Sources](#sources) tabs. The blank was the course's Google Drive folder.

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

## Step 2: Use the course map's layout

Gave the page its tabs, charts and styling, and kept the findings. The Community and Prompts tabs were added later.

### Prompt

Rebuild my "AskOne customer problems" artifact using this page as the template: https://claude.ai/artifact/8YyQBbtYBmZG5W8aX4Jvqr

It's public. If the artifact tool says "not found", fetch it as a web page.

Copy its layout, tabs, styling and interactions. Keep my findings, scores, quotes and source links, and don't carry over its numbers or text. Leave out the Community and Prompts tabs. Publish it as a new artifact.

## Step 3: Keep it up to date

Saved the research as files, made the skill that rebuilds this page at the same link, and set up the Monday check.

### Prompt

Save this research as Markdown in docs/research/: one file per problem and one per source, linked to each other.

Then create a skill that refreshes this artifact from those files. Put the artifact's template inside the skill. When I add new sources, the skill should rebuild the page and republish it at the same URL, not as a new artifact.

Then every Monday morning, check for new [interview notes in a folder or connector], [emails in an inbox or connector], [support tickets in a tool or connector] and posts in [subreddit]. Update the research and the artifact, and send me a summary in [Slack channel]: what's new, and whether the top 5 changed. Ask me before deleting a problem or a source.

### Note

**What changed on the way.** The check reads Google Drive folders. Slack was skipped, so the summary stays in the Monday run, and Reddit isn't checked.

## Step 4: Add Reddit from a file

Added three Reddit accounts as sources, and the [Community](#community) tab. The file is the course's export.

### Prompt

Analyze reddit_export.md. Add it to the problem map as a new source, and tell me whether it changes the picture.

## Step 5: Widen the value curve

Added both to the [value curve](#market), with the reasons for choosing each alternative. It also turned up two competitor features the first analysis had missed, so two scores went down.

### Prompt

I want you to add other competitors like Pigeonhole Live, Mentimeter to the Value Curve. Also, tell me what determined these to get added

## Step 6: Test the Monday check

Ran the check early. A second prompt, “test it with a new file”, sent a made-up ticket all the way to the page and back out again.

### Prompt

run the Monday check now to test it

## Step 7: Add a folder for new research

Made a Google Drive folder for new research of any kind, which the Monday check also reads. Name the folder if you run this on its own.

### Prompt

create the folder in my Drive and add it to the check

## Step 8: A Reddit skill (Parked)

Built a skill that searches Reddit, tested only against simulated replies. It has never searched Reddit.

### Prompt

Create a skill for searching Reddit using the Reddit API, so I can research what people say about our product.

### Note

**Reddit has to approve access first.** Its [policy](https://support.reddithelp.com/hc/en-us/articles/42728983564564-Responsible-Builder-Policy) requires that before any use of the API. Prompt 4 works without it.

## Step 9: Compare Reddit with everything else

Added the table under [What Reddit changes](#reddit) and the section on [what to find out before building](#decide), and fixed an incident that was counted twice.

### Prompt

Compare the Reddit research findings with our existing customer feedback and opportunity map. For each finding, determine whether it:

- Reinforces an existing customer problem.
- Reveals a previously unidentified problem.
- Challenges an existing assumption.
- Suggests an underserved customer segment.
- Provides evidence of dissatisfaction with a competing solution.

Update the opportunity map while preserving source references. Avoid double-counting the same customer experience across multiple sources.

Highlight any changes to our prioritization and explain what additional evidence we would need before making a product decision.
