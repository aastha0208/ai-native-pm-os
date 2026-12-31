#!/usr/bin/env node
// Read-only Reddit search for product research. No dependencies.
//
//   node reddit.mjs check
//   node reddit.mjs search "askone" [--subreddit name] [--time year] [--sort relevance] [--limit 25] [--comments 5] [--names "askone,ask one"]
//   node reddit.mjs thread <link or id> [--names "askone"]
//
// It prints and stores nothing: Reddit requires deleted posts to be removed from every copy, so the fewer copies the better.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ENV_FILE = join(dirname(fileURLToPath(import.meta.url)), "../../../.env.reddit");
const TOKEN_URL = "https://www.reddit.com/api/v1/access_token";
const API = "https://oauth.reddit.com";
const SORTS = ["relevance", "new", "top", "comments", "hot"];
const TIMES = ["hour", "day", "week", "month", "year", "all"];

export class RedditError extends Error {}

export function readCredentials(text = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "") {
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(REDDIT_[A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
  }
  const missing = ["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET", "REDDIT_USERNAME"].filter((k) => !env[k]);
  if (missing.length) throw new RedditError(`Not set in .env.reddit: ${missing.join(", ")}. See "Set up" in SKILL.md.`);
  return { id: env.REDDIT_CLIENT_ID, secret: env.REDDIT_CLIENT_SECRET, user: env.REDDIT_USERNAME.replace(/^\/?u\//, "") };
}

export function createClient(credentials, { fetch = globalThis.fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  // Reddit's required format: <platform>:<app ID>:<version> (by /u/<username>)
  const agent = `nodejs:${credentials.id}:v1.0.0 (by /u/${credentials.user})`;
  let token;
  let waitMs = 0;

  async function send(url, init) {
    try {
      return await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
    } catch (e) {
      throw new RedditError(`Couldn't reach Reddit: ${e.message}`);
    }
  }

  async function signIn() {
    const res = await send(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${credentials.id}:${credentials.secret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": agent,
      },
      body: "grant_type=client_credentials",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.access_token) {
      throw new RedditError(`Reddit refused the credentials (HTTP ${res.status}). Check .env.reddit, and that Reddit has approved the app.`);
    }
    token = body.access_token;
  }

  async function get(path, params = {}) {
    if (!token) await signIn();
    if (waitMs) await sleep(waitMs);
    waitMs = 0;
    const url = `${API}${path}?${new URLSearchParams({ ...params, raw_json: "1" })}`;
    const res = await send(url, { headers: { Authorization: `Bearer ${token}`, "User-Agent": agent } });
    const remaining = Number(res.headers.get("x-ratelimit-remaining") ?? NaN);
    const reset = Number(res.headers.get("x-ratelimit-reset") ?? NaN);
    if (res.status === 429) throw new RedditError(`Reddit's rate limit is used up. Try again in ${reset || 600} seconds.`);
    if (res.status === 401) throw new RedditError("Reddit no longer accepts the sign-in (HTTP 401). Run the command again.");
    if (res.status === 403) throw new RedditError(`Reddit refused ${path} (HTTP 403): a private community, or access Reddit hasn't approved.`);
    if (res.status === 404) throw new RedditError(`Reddit has nothing at ${path} (HTTP 404). Check the name or link.`);
    if (!res.ok) throw new RedditError(`Reddit answered HTTP ${res.status} for ${path}.`);
    if (remaining < 2 && reset > 0) {
      if (reset > 60) throw new RedditError(`Reddit's rate limit is nearly used up. Try again in ${reset} seconds.`);
      waitMs = reset * 1000;
    }
    return res.json().catch(() => {
      throw new RedditError(`Reddit sent something other than data for ${path}.`);
    });
  }

  return { signIn, get };
}

const gone = (text) => /^\s*\[\s*(deleted|removed)( by (reddit|moderator|user))?\s*\]\s*$/i.test(text ?? "");
const when = (s) => new Date(s * 1000).toISOString().slice(0, 16).replace("T", " ");
const link = (p) => `https://www.reddit.com${p}`;

// Whole words only, so "askone" is not found in "taskoner".
export function namesProduct(text, names) {
  return names.some((n) => {
    const word = n.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    return word && new RegExp(`(?<![\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}])`, "iu").test(text ?? "");
  });
}

function toPost(d) {
  const deleted = gone(d.selftext) || d.author === "[deleted]" || Boolean(d.removed_by_category);
  return {
    id: d.id, title: d.title, author: `u/${d.author}`, subreddit: `r/${d.subreddit}`, date: when(d.created_utc),
    score: d.score, replies: d.num_comments, link: link(d.permalink), text: d.selftext ?? "", deleted,
  };
}

export async function search(client, query, { subreddit, time = "year", sort = "relevance", limit = 25 } = {}) {
  const posts = new Map();
  let after;
  while (posts.size < limit) {
    const page = await client.get(subreddit ? `/r/${subreddit}/search` : "/search", {
      q: query, sort, t: time, type: "link", limit: String(Math.min(100, limit - posts.size)),
      ...(subreddit ? { restrict_sr: "1" } : {}), ...(after ? { after } : {}),
    });
    const children = page.data?.children ?? [];
    for (const c of children) if (c.kind === "t3") posts.set(c.data.id, toPost(c.data));
    if (!page.data?.after || page.data.after === after || !children.length) break;
    after = page.data.after;
  }
  const all = [...posts.values()].slice(0, limit);
  return { posts: all.filter((p) => !p.deleted), deleted: all.filter((p) => p.deleted).length };
}

export function threadId(input) {
  const m = input.match(/\/comments\/([a-z0-9]+)/i) ?? input.match(/redd\.it\/([a-z0-9]+)/i) ?? input.match(/^(?:t3_)?([a-z0-9]+)$/i);
  if (!m) throw new RedditError(`Not a Reddit thread link: ${input}`);
  return m[1].toLowerCase();
}

export async function thread(client, input) {
  const [head, tree] = await client.get(`/comments/${threadId(input)}`, { limit: "200", depth: "8", sort: "top" });
  const comments = [];
  let notLoaded = 0;
  let deleted = 0;
  (function walk(children, depth) {
    for (const { kind, data: d } of children) {
      if (kind === "more") { notLoaded += d.count; continue; }
      if (gone(d.body) || d.author === "[deleted]") deleted++;
      else if (d.author !== "AutoModerator") {
        comments.push({ author: `u/${d.author}`, date: when(d.created_utc), score: d.score, depth, text: d.body, link: link(d.permalink) });
      }
      if (d.replies?.data) walk(d.replies.data.children, depth + 1);
    }
  })(tree.data.children, 1);
  return { post: toPost(head.data.children[0].data), comments, notLoaded, deleted };
}

const quote = (text, pad = "") => text.trim().split("\n").map((l) => `${pad}> ${l}`).join("\n");

export function printThread({ post, comments, notLoaded, deleted }, names = []) {
  const where = names.length
    ? namesProduct(`${post.title}\n${post.text}`, names) ? "in the post"
      : comments.some((c) => namesProduct(c.text, names)) ? "in the comments" : "no" : null;
  const people = new Set([...(post.deleted ? [] : [post.author]), ...comments.map((c) => c.author)]);
  return [
    `## ${post.deleted ? "(deleted post)" : post.title}`,
    `${post.subreddit} | ${post.deleted ? "deleted" : post.author} | ${post.date} UTC | score ${post.score} | ${people.size} accounts | ${post.link}`,
    where && `Names the product: ${where}`,
    !post.deleted && post.text.trim() && `\n${quote(post.text)}`,
    ...comments.map((c) => `\n${"  ".repeat(c.depth - 1)}- **${c.author}** | ${c.date} UTC | score ${c.score} | ${c.link}\n${quote(c.text, "  ".repeat(c.depth))}`),
    (notLoaded || deleted) && `\nNot shown: ${notLoaded} replies Reddit didn't send, ${deleted} deleted.`,
  ].filter(Boolean).join("\n");
}

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const options = {};
  const words = [];
  for (let i = 0; i < rest.length; i++) {
    if (!rest[i].startsWith("--")) { words.push(rest[i]); continue; }
    const name = rest[i].slice(2);
    if (!["subreddit", "time", "sort", "limit", "comments", "names"].includes(name)) throw new RedditError(`Unknown option --${name}`);
    if (rest[i + 1] === undefined) throw new RedditError(`--${name} needs a value`);
    options[name] = rest[++i];
  }
  const number = (name, fallback, max) => {
    const n = options[name] === undefined ? fallback : Number(options[name]);
    if (!Number.isInteger(n) || n < 0 || n > max) throw new RedditError(`--${name} must be a whole number up to ${max}`);
    return n;
  };
  if (options.time && !TIMES.includes(options.time)) throw new RedditError(`--time must be one of ${TIMES.join(", ")}`);
  if (options.sort && !SORTS.includes(options.sort)) throw new RedditError(`--sort must be one of ${SORTS.join(", ")}`);
  const subreddit = options.subreddit?.replace(/^\/?r\//, "");
  if (subreddit && !/^\w+$/.test(subreddit)) throw new RedditError(`Not a community name: ${options.subreddit}`);
  return {
    command, words, subreddit, time: options.time, sort: options.sort,
    limit: number("limit", 25, 100), comments: number("comments", 5, 25),
    names: (options.names ?? "").split(",").map((n) => n.trim()).filter(Boolean),
  };
}

export async function main(argv, client) {
  const a = parseArgs(argv);
  const api = client ?? createClient(readCredentials());
  if (a.command === "check") {
    await api.signIn();
    return "Reddit accepted the credentials.";
  }
  if (a.command === "thread" && a.words.length === 1) return printThread(await thread(api, a.words[0]), a.names);
  if (a.command !== "search" || a.words.length !== 1) throw new RedditError('Use: check | search "<words>" | thread <link>. Options are at the top of reddit.mjs.');

  const names = a.names.length ? a.names : [a.words[0]];
  const { posts, deleted } = await search(api, a.words[0], a);
  const out = [`# Reddit: “${a.words[0]}” in ${a.subreddit ? `r/${a.subreddit}` : "all communities"}, ${a.time ?? "year"}`, `${posts.length} posts, ${deleted} deleted ones left out.`];
  for (const [i, p] of posts.entries()) {
    out.push("");
    if (i < a.comments && p.replies > 0) out.push(printThread(await thread(api, p.id), names));
    else {
      out.push(printThread({ post: p, comments: [], notLoaded: 0, deleted: 0 }, names));
      if (p.replies > 0) out.push(`\nComments not read: ${p.replies}. Read them with: thread ${p.id}`);
    }
  }
  return out.join("\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(console.log, (e) => {
    console.error(e instanceof RedditError ? e.message : e);
    process.exitCode = 1;
  });
}
