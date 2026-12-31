import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const skill = join(process.cwd(), ".claude/skills/search-reddit");
const reddit = await import(/* @vite-ignore */ pathToFileURL(join(skill, "reddit.mjs")).href);

const post = (id: string, over = {}) => ({
  kind: "t3",
  data: { id, title: `Post ${id}`, author: "host1", subreddit: "events", created_utc: 1765700000, score: 3, num_comments: 2, permalink: `/r/events/comments/${id}/x/`, selftext: "We use AskOne.", ...over },
});
const comment = (author: string, body: string, replies: unknown = "") => ({
  kind: "t1",
  data: { author, body, created_utc: 1765700100, score: 1, permalink: "/r/events/comments/a1/x/c/", replies },
});
const listing = (children: unknown[], after: string | null = null) => ({ data: { children, after } });

/** A stand-in for Reddit: signs in, then answers each request with the next reply. */
function fakeReddit(replies: { status?: number; body?: unknown; headers?: Record<string, string> }[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const waits: number[] = [];
  const fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url.includes("access_token")) return Response.json({ access_token: "tok" });
    const r = replies.shift() ?? { status: 500 };
    return Response.json(r.body ?? {}, { status: r.status ?? 200, headers: r.headers });
  };
  const client = reddit.createClient({ id: "app", secret: "s3cret", user: "tester" }, { fetch, sleep: async (ms: number) => void waits.push(ms) });
  return { client, calls, waits };
}

describe("search-reddit", () => {
  it("names the missing credentials without printing the ones that are set", () => {
    expect(() => reddit.readCredentials("REDDIT_CLIENT_ID=abc\nREDDIT_CLIENT_SECRET=\n")).toThrow(/REDDIT_CLIENT_SECRET, REDDIT_USERNAME/);
    expect(() => reddit.readCredentials("REDDIT_CLIENT_ID=abc")).not.toThrow(/abc/);
    expect(reddit.readCredentials('REDDIT_CLIENT_ID="a"\r\nREDDIT_CLIENT_SECRET=b=c\r\nREDDIT_USERNAME=u/me')).toEqual({ id: "a", secret: "b=c", user: "me" });
  });

  it("sends the secret only to the sign-in address and identifies itself on every request", async () => {
    const { client, calls } = fakeReddit([{ body: listing([post("a1")]) }]);
    await reddit.search(client, "askone", { limit: 1 });
    const secret = Buffer.from("app:s3cret").toString("base64");
    expect(calls.map((c) => [new URL(c.url).host, JSON.stringify(c.init.headers).includes(secret)])).toEqual([["www.reddit.com", true], ["oauth.reddit.com", false]]);
    for (const c of calls) expect((c.init.headers as Record<string, string>)["User-Agent"]).toBe("nodejs:app:v1.0.0 (by /u/tester)");
  });

  it("reads further pages, drops duplicates and leaves out deleted posts", async () => {
    const { client, calls } = fakeReddit([
      { body: listing([post("a1"), post("a2", { selftext: "[removed]" })], "t3_a2") },
      { body: listing([post("a2", { selftext: "[removed]" }), post("a3")]) },
    ]);
    const found = await reddit.search(client, "askone", { subreddit: "events", limit: 10 });
    expect(found.posts.map((p: { id: string }) => p.id)).toEqual(["a1", "a3"]);
    expect(found.deleted).toBe(1);
    expect(calls[1].url).toContain("/r/events/search?");
    expect(calls[1].url).toContain("restrict_sr=1");
    expect(calls[2].url).toContain("after=t3_a2");
  });

  it("prints nested comments with a link, and says what it left out", async () => {
    const { client } = fakeReddit([{ body: [
      listing([post("a1", { selftext: "Any tips?" })]),
      listing([comment("mod2", "Try AskOne", listing([comment("host1", "Thanks")])), comment("x", "[ Removed by Reddit ]"), comment("AutoModerator", "Read the rules"), { kind: "more", data: { count: 7 } }]),
    ] }]);
    const text = await reddit.main(["thread", "https://www.reddit.com/r/events/comments/a1/x/", "--names", "askone"], client);
    expect(text).toContain("Names the product: in the comments");
    expect(text).toContain("2 accounts");
    expect(text).toContain("  - **u/host1**");
    expect(text).toContain("7 replies Reddit didn't send, 1 deleted");
    expect(text).not.toMatch(/Removed by Reddit|Read the rules/);
  });

  it("matches the product's name as a whole word", () => {
    expect(reddit.namesProduct("I like ASKONE.", ["askone"])).toBe(true);
    expect(reddit.namesProduct("ask  one works", ["ask one"])).toBe(true);
    expect(reddit.namesProduct("a taskoner", ["askone"])).toBe(false);
  });

  it("stops at the rate limit, or waits when the wait is short", async () => {
    const limited = fakeReddit([{ status: 429, headers: { "x-ratelimit-reset": "300" } }]);
    await expect(reddit.search(limited.client, "a")).rejects.toThrow(/300 seconds/);
    const nearly = fakeReddit([
      { body: listing([post("a1")], "t3_a1"), headers: { "x-ratelimit-remaining": "1", "x-ratelimit-reset": "20" } },
      { body: listing([post("a2")]) },
    ]);
    await reddit.search(nearly.client, "a");
    expect(nearly.waits).toEqual([20_000]);
  });

  it("explains a refusal", async () => {
    await expect(reddit.search(fakeReddit([{ status: 403 }]).client, "a")).rejects.toThrow(/private community, or access Reddit hasn't approved/);
  });

  it("refuses wrong options", () => {
    for (const bad of [["--time", "decade"], ["--limit", "5000"], ["--subreddit", "a/../b"], ["--nope", "1"], ["--limit"]]) {
      expect(() => reddit.parseArgs(["search", "x", ...bad])).toThrow(reddit.RedditError);
    }
  });

  it("gives Codex the same instructions as Claude", () => {
    expect(readFileSync(".agents/skills/search-reddit/SKILL.md", "utf8")).toBe(readFileSync(join(skill, "SKILL.md"), "utf8"));
  });
});
