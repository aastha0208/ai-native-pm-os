// Builds the "AskOne customer problems" page from docs/research/ and this folder's template.html.
// No dependencies. Usage, from the repository root:
//   node .claude/skills/refresh-customer-problems/build.mjs            sync the links and tables in docs/research, check, write the page
//   node .claude/skills/refresh-customer-problems/build.mjs --check    check only, write nothing (the unit test runs this)
//   node .claude/skills/refresh-customer-problems/build.mjs --published record the ranking that is now live, after publishing
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../..");
const DIR = join(ROOT, "docs/research");
const OUT = join(ROOT, "artifacts/customer-problems/index.html");
const CHECK = process.argv.includes("--check");
const PUBLISHED = process.argv.includes("--published");
const errors = [], warnings = [];
const read = (p) => readFileSync(join(DIR, p), "utf8").replace(/\r\n/g, "\n");

// ---------- reading the files
function parse(path) {
  const text = read(path);
  const m = text.match(/^---\n([\s\S]*?)\n---\n/);
  const meta = {};
  for (const line of (m?.[1] ?? "").split("\n")) {
    const kv = line.match(/^(\w+): (.*)$/);
    if (!kv) { if (line.trim()) errors.push(`${path}: can't read "${line}"`); continue; }
    try { meta[kv[1]] = JSON.parse(kv[2]); } catch { meta[kv[1]] = kv[2].trim(); }
  }
  const body = text.slice(m?.[0].length ?? 0);
  const sections = {};
  for (const part of body.split(/^## /m).slice(1)) {
    const nl = part.indexOf("\n");
    const head = part.slice(0, nl).trim(), i = head.indexOf(": ");
    const name = (i < 0 ? head : head.slice(0, i)).toLowerCase().replace(/\s+/g, "-");
    sections[name] = { title: i < 0 ? head : head.slice(i + 2), body: part.slice(nl + 1).trim() };
  }
  return { meta, sections, body, title: body.match(/^# (.*)$/m)?.[1] ?? "" };
}
const files = (d) => readdirSync(join(DIR, d)).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort();
// Links to a source or a problem read as plain words on the page, which adds its own links.
const plain = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
const norm = (t) => t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\*\*/g, "").replace(/\s+/g, " ");
const bullets = (t) => t.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim());
const human = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const PREFIX = { I: "Interview", T: "Ticket", E: "Email", R: "Reddit" };
const PLURAL = { Interview: "Interviews", Ticket: "Tickets", Email: "Emails", Reddit: "Reddit" };
const WORDS = { I: "interview", T: "support ticket", E: "email", R: "Reddit account" };
const order = (a, b) => "ITER".indexOf(a[0]) - "ITER".indexOf(b[0]) || a.localeCompare(b);

const S = {};
for (const id of files("sources").sort(order)) {
  const f = parse(`sources/${id}.md`), m = f.meta;
  if (!/^[ITER]-\d{2,4}$/.test(id)) errors.push(`sources/${id}.md: the name must look like I-28, T-1031, E-37 or R-01`);
  for (const k of ["type", "who", "role", "date", "subject", "original"]) if (!m[k]) errors.push(`sources/${id}.md: "${k}" is missing`);
  if (m.type !== PREFIX[id[0]]) errors.push(`sources/${id}.md: type should be ${PREFIX[id[0]]}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date ?? "")) errors.push(`sources/${id}.md: date must be YYYY-MM-DD`);
  if (!/^https:\/\//.test(m.original ?? "")) errors.push(`sources/${id}.md: original must be an https link`);
  // "Seo-yeon C.", "Pieter v. D." or a Reddit account; a full surname must not reach the page.
  if (id[0] !== "R" && !/\s\p{Lu}\.$/u.test(m.who ?? "")) errors.push(`sources/${id}.md: shorten the surname in "who" to an initial`);
  if (/[\w.+-]+@[\w-]+\.\w+/.test(f.body)) errors.push(`sources/${id}.md: remove the email address`);
  if (/[\w.+-]+@[\w-]+\.\w+/.test(Object.values(m).join(" "))) errors.push(`sources/${id}.md: remove the email address from the header`);
  S[id] = { ...m, id, person: m.person ?? id, text: norm(f.sections["original-text"]?.body ?? ""), cites: [] };
}

const P = files("problems").map((id) => {
  const f = parse(`problems/${id}.md`), at = `problems/${id}.md`;
  const sec = (n) => { const s = f.sections[n]?.body; if (!s) errors.push(`${at}: section "${n}" is missing`); return s ?? ""; };
  for (const [k, max] of [["importance", 1], ["satisfaction_increase", 1], ["revenue", 5], ["competitor_gap", 5], ["confidence", 5], ["ease", 5]])
    if (typeof f.meta[k] !== "number" || f.meta[k] < 0 || f.meta[k] > max) errors.push(`${at}: ${k} must be a number from 0 to ${max}`);
  const ev = bullets(sec("evidence")).map((l) => {
    const m = l.match(/^\[([ITER]-\d{2,4})\]\(\.\.\/sources\/\1\.md\): “(.*)”$/);
    if (!m) { errors.push(`${at}: evidence line isn't "[ID](../sources/ID.md): “quote”": ${l}`); return null; }
    if (!S[m[1]]) errors.push(`${at}: no source file for ${m[1]}`);
    else if (!S[m[1]].text.includes(norm(m[2]))) errors.push(`${at}: the quote from ${m[1]} isn't in its source: “${m[2]}”`);
    return [m[1], m[2]];
  }).filter(Boolean);
  if (new Set(ev.map((e) => e[0])).size !== ev.length) errors.push(`${at}: a source is listed twice under Evidence`);
  const why = Object.fromEntries(bullets(sec("why-these-scores")).map((l) => { const m = l.match(/^\*\*(.+?):\*\* (.*)$/); return m ? [m[1], plain(m[2])] : [l, ""]; }));
  for (const k of ["Customer value", "Business impact", "Confidence", "Ease"]) if (!why[k]) errors.push(`${at}: "${k}" has no reason`);
  if (!ev.some((e) => e[0] === f.meta.card_quote)) errors.push(`${at}: card_quote must be one of its evidence sources`);
  const n = new Set(ev.map((e) => S[e[0]]?.person ?? e[0])).size;
  const said = why.Confidence?.match(/(?:^|\s)(\d+) people/)?.[1];
  if (said && Number(said) !== n) warnings.push(`${at}: the confidence reason says ${said} people, the evidence has ${n}`);
  for (const [s] of ev) S[s]?.cites.push(id);
  return { id, t: f.title, p: plain(sec("persona")), d: plain(sec("problem-or-opportunity")), alt: bullets(sec("current-solutions-and-alternatives")).map(plain),
    note: plain(f.sections.note?.body ?? ""), n, imp: f.meta.importance, gain: f.meta.satisfaction_increase, rev: f.meta.revenue, gap: f.meta.competitor_gap,
    c: f.meta.confidence, e: f.meta.ease, wc: why["Customer value"], wb: why["Business impact"], wconf: why.Confidence, we: why.Ease, card: f.meta.card_quote, ev };
});
for (const s of Object.values(S)) {
  if (!s.cites.length && !s.not_scored) errors.push(`sources/${s.id}.md: no problem cites it, and it has no "not_scored" reason`);
  if (s.cites.length && s.not_scored) errors.push(`sources/${s.id}.md: it is cited, so remove "not_scored"`);
}

// ---------- scores: the method is described in analysis.md
const value = (p) => p.n * p.imp * p.gain;
function score(p, max) {
  const cv = (5 * value(p)) / max, biz = (p.rev + p.gap) / 2, impact = (cv + biz) / 2;
  return { cv, biz, impact, ice: impact * p.c * p.e };
}
const max = Math.max(...P.map(value));
for (const p of P) {
  const s = score(p, max);
  Object.assign(p, { cv: +s.cv.toFixed(2), biz: s.biz, I: +s.impact.toFixed(2), raw: s.ice, ice: +s.ice.toFixed(1) });
}
P.sort((a, b) => b.raw - a.raw || a.id.localeCompare(b.id)).forEach((p, i) => (p.rank = i + 1));
const byId = Object.fromEntries(P.map((p) => [p.id, p]));

// 10,000 trials with a fixed seed, so the same files always give the same percentages.
let seed = 1;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const jig = (x, by, lo, hi) => Math.min(hi, Math.max(lo, x + (rnd() * 2 - 1) * by));
const TRIALS = 10000, hits = Object.fromEntries(P.map((p) => [p.id, 0]));
for (let i = 0; i < TRIALS && !errors.length; i++) {
  const w = P.map((p) => ({ id: p.id, n: p.n, imp: jig(p.imp, 0.15, 0.05, 1), gain: jig(p.gain, 0.15, 0.05, 1), rev: jig(p.rev, 1, 0, 5), gap: jig(p.gap, 1, 0, 5), c: jig(p.c, 1, 0.5, 5), e: jig(p.e, 1, 0.5, 5) }));
  const m = Math.max(...w.map(value));
  w.map((p) => [score(p, m).ice, p.id]).sort((a, b) => b[0] - a[0]).slice(0, 5).forEach(([, id]) => hits[id]++);
}
const share = (id) => { const v = (100 * hits[id]) / TRIALS; return v > 99 && v < 100 ? "more than 99" : String(Math.round(v)); };

// ---------- the hand-written words
const A = parse("analysis.md"), C = parse("competitors.md");
const TEXT = { ...A.sections, ...C.sections };
const all = Object.values(S), top = P[0];
const spam = all.filter((s) => /spam/i.test(s.not_scored ?? "")).length;
const values = {
  sources: all.length, usable: all.length - spam, problems: P.length,
  people: new Set(all.filter((s) => s.cites.length).map((s) => s.person)).size,
  top_people: top.n, top_premium: new Set(top.ev.map(([k]) => S[k]).filter((s) => s?.plan === "Premium").map((s) => s.person)).size,
  max_formula: (() => { const m = P.reduce((a, b) => (value(b) > value(a) ? b : a)); return `${m.n} × ${m.imp} × ${m.gain} = ${+value(m).toFixed(1)}`; })(),
  analysed: human(A.meta.analysed), competitors_read: human(C.meta.read),
  types: [...new Set(all.map((s) => s.id[0]))].map((k) => `${k} = ${WORDS[k]}`).join(", "),
};
const find = (k) => (/^\d+$/.test(k) ? P[k - 1] : byId[k]) ?? (errors.push(`no problem called "${k}"`), top);
function fill(t) {
  return t.replace(/\{\{([\w]+)(?::([\w-]+))?\}\}/g, (all, k, arg) => {
    if (!arg && k in values) return values[k];
    if (arg && k === "rank") return find(arg).rank;
    if (arg && k === "score") return find(arg).ice.toFixed(1);
    if (arg && k === "in_top5") return share(find(arg).id);
    if (arg && /^score_if_gap_\d$/.test(k)) return score({ ...find(arg), gap: Number(k.at(-1)) }, max).ice.toFixed(1);
    errors.push(`unknown placeholder ${all}`); return all;
  });
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inline = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, to) => {
  const src = to.match(/^(?:\.\.\/)?sources\/(.+)\.md$/), prob = to.match(/^(?:\.\.\/)?problems\/(.+)\.md$/);
  if (src) { if (!S[src[1]]) errors.push(`no source file for ${src[1]}`); return label; }
  if (prob) { find(prob[1]); return `<a href="#o-${prob[1]}">${label}</a>`; }
  return /^(https:\/\/|#)/.test(to) ? `<a href="${to}">${label}</a>` : label;
});
const html = (t) => fill(t).split(/\n{2,}/).map((b) => b.trim()).filter((b) => b && !b.startsWith("|")).map((b, i) =>
  b.startsWith("1. ") ? `<ol>${b.split("\n").map((l) => `<li>${inline(l.replace(/^\d+\. /, ""))}</li>`).join("")}</ol>` : b.startsWith("- ") ? `<ul>${bullets(b).map((l) => `<li>${inline(l)}</li>`).join("")}</ul>` : b.startsWith("> ") ? `<p class="call">${inline(b.replace(/^> ?/gm, "").replace(/\n/g, " "))}</p>` : `<p>${inline(b.replace(/\n/g, " "))}</p>`).join("\n");
const split = (name) => { const [intro, ...parts] = (TEXT[name]?.body ?? (errors.push(`section "${name}" is missing`), "")).split(/^### /m); return { intro, parts: parts.map((p) => { const nl = p.indexOf("\n"); return `<h3>${inline(fill(p.slice(0, nl)))}</h3>\n${html(p.slice(nl + 1))}`; }) }; };
const table = (name) => TEXT[name].body.split("\n").filter((l) => l.startsWith("|")).map((l) => l.slice(1, -1).split(" | ").map((c) => c.trim())).filter((r, i) => i !== 1);

// ---------- the page
const rows = table("scores"), names = rows[0].slice(4, -1), body = rows.slice(1);
const LOOK = [{ col: "var(--c2)", w: 4 }, { col: "var(--s1)" }, { col: "var(--s4)" }, { col: "var(--c1)" }, { col: "var(--s3)" }];
const VC = {
  f: body.map((r) => r[0]), sf: body.map((r) => r[1]), ph: body.map((r) => r[2]), op: body.map((r) => Number(r[3])), src: body.map((r) => plain(r.at(-1))),
  o: names.map((n, i) => ({ n: i ? n : `${n} today`, sn: n.startsWith("Spreadsheet") ? "Manual" : n, ...(n.startsWith("Spreadsheet") ? { col: "var(--c0)", dash: 1 } : LOOK[i]),
    s: body.map((r) => parseInt(r[i + 4], 10)), as: body.flatMap((r, j) => (r[i + 4].endsWith("*") ? [j] : [])) })),
};
if (names.length > 6 || VC.o.some((o) => o.s.some(Number.isNaN))) errors.push("competitors.md: check the scores table (at most six alternatives, whole numbers)");
const K = table("alternatives").slice(1).map((r) => [...r.slice(0, 5), inline(r[5])]);
const TYPES = [["all", "All"], ...[...new Set(all.map((s) => s.type))].map((t) => [t, PLURAL[t]])];
const RD = JSON.parse(read("community.json"));
const OPPS = P.map(({ raw, ...p }) => p);
const SRC = all.map((s) => ({ id: s.id, ty: s.type, who: s.who, role: s.role, when: s.date, u: s.original, file: s.file || "Original", subj: s.subject, info: s.info ?? "", ...(s.not_scored ? { log: s.not_scored } : {}) }));
let page = readFileSync(join(HERE, "template.html"), "utf8").replace(/\r\n/g, "\n");
// The Prompts tab: each step in prompts.md is what it made, the prompt, and an optional note. [Blanks] are highlighted.
const ICON = (...paths) => paths.map((d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`).join("");
const steps = Object.entries(parse("prompts.md").sections).map(([key, { title, body }]) => {
  const n = key.match(/^step-(\d+b?)$/)?.[1], [made, ...parts] = body.split(/^### /m), part = (h) => parts.find((p) => p.startsWith(h + "\n"))?.slice(h.length + 1) ?? "";
  if (!n || !made.trim() || !part("Prompt").trim()) errors.push(`prompts.md: "${key}" must be step-1 or step-3b, with what it makes and a "### Prompt"`);
  const [, name, tag] = title.match(/^(.*?)(?: \((\w+)\))?$/);
  const text = html(part("Prompt")).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'), note = part("Note").trim();
  return { n, html: `<article class="pstep${tag ? " pskip" : ""}" id="p-${n}" aria-labelledby="p-${n}-h"><div class="pmeta"><h3 id="p-${n}-h"><span class="pn">${n}</span><span>${esc(name)}${tag ? ` <span class="tag warn">${tag}</span>` : ""}</span></h3><div class="pmade">${html(made)}</div><button type="button" class="pcopy" data-for="pt-${n}" aria-label="Copy prompt ${n}: ${esc(name)}">Copy prompt</button></div><div class="pwin"><div class="pbox"><span class="pic" aria-hidden="true">${ICON('<path d="M5 12h14M12 5v14"/>')}</span><div class="ptext" id="pt-${n}">${text}</div><span class="pic" aria-hidden="true">${ICON('<path d="M20 4v7a4 4 0 0 1-4 4H4"/><path d="m9 10-5 5 5 5"/>', '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>')}</span></div>${n === "0" ? "" : '<p class="pmodel" aria-hidden="true">Opus 5.6</p>'}${note ? `<div class="phint">${html(note)}</div>` : ""}</div></article>` };
});
const grid = (name) => { const [head, ...rows] = table(name).map((r) => r.map((c) => inline(fill(c)))); return `<table class="stack"><thead><tr>${head.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`; };
page = page.replace(/\{\{(title|html|parts|columns|table):([\w-]+)\}\}/g, (m, k, n) => {
  if (k === "title") return inline(fill(TEXT[n]?.title ?? ""));
  if (k === "table") return grid(n);
  const s = split(n);
  return k === "html" ? html(s.intro).replace(/^<p>/, n === "headline" ? '<p class="lede">' : "<p>") : k === "parts" ? s.parts.join("\n") : s.parts.map((p) => `<div>${p}</div>`).join("\n");
}).replace("{{figures}}", () => bullets(fill(TEXT.figures.body)).map((l) => { const m = l.match(/^\*\*(.+?)\*\* (.*)$/); return `<div><dt>${m[1]}</dt><dd>${esc(m[2])}</dd></div>`; }).join("\n   "));
const show = (pick) => () => steps.filter(pick).map((s) => s.html).join("\n");
page = page.replace("{{prompt_setup}}", show((s) => s.n === "0")).replace("{{prompt_steps}}", show((s) => s.n !== "0")).replaceAll("{{prompts}}", steps.filter((s) => /^[1-9]\d*$/.test(s.n)).length);
page = fill(page).replace("/*DATA*/", () => JSON.stringify({ OPPS, SRC, VC, K, TYPES, RD }).replace(/<\//g, "<\\/"));

// ---------- what changed since the page that is live
const RANKING = join(DIR, "ranking.json");
const live = existsSync(RANKING) ? JSON.parse(readFileSync(RANKING, "utf8")) : null;
const now = { published: new Date().toLocaleDateString("sv-SE"), sources: all.map((s) => s.id), ranking: P.map((p) => ({ id: p.id, people: p.n, score: p.ice })) };
if (live && !PUBLISHED) {
  const was = live.ranking.map((r) => r.id), is = P.map((p) => p.id);
  const added = now.sources.filter((s) => !live.sources.includes(s)), gone = live.sources.filter((s) => !now.sources.includes(s));
  const lost = was.filter((i) => !byId[i]);
  console.log(`New sources: ${added.join(", ") || "none"}`);
  if (gone.length || lost.length) errors.push(`missing since the last publish: ${[...gone, ...lost].join(", ")}. Nothing is deleted without Aastha's yes: restore the file, or after a yes remove it from docs/research/ranking.json`);
  for (const p of P) {
    const i = was.indexOf(p.id), r = live.ranking[i];
    if (i < 0) console.log(`New problem: #${p.rank} ${p.t} (${p.ice})`);
    else if (i + 1 !== p.rank || r.people !== p.n || r.score !== p.ice) console.log(`#${i + 1} → #${p.rank} ${p.t}: ${r.people} → ${p.n} people, ${r.score} → ${p.ice}`);
  }
  const same = was.slice(0, 5).join() === is.slice(0, 5).join();
  console.log(same ? "Top 5: unchanged" : `Top 5 changed: ${is.slice(0, 5).map((id, i) => `${i + 1}. ${byId[id].t}`).join(" / ")}`);
  if (was.join() !== is.join()) warnings.push("the ranking changed: re-read the words in analysis.md and competitors.md");
}

// ---------- links between the files, and the index
const between = (text, name, inner) => text.replace(new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`), (m, a, b) => `${a}\n${inner}\n${b}`);
const synced = new Map();
for (const s of all) {
  const inner = s.cites.length ? `Raised in:\n\n${s.cites.map((id) => byId[id]).sort((a, b) => a.t.localeCompare(b.t)).map((p) => `- [${p.t}](../problems/${p.id}.md)`).join("\n")}` : `Not scored: ${s.not_scored}`;
  synced.set(`sources/${s.id}.md`, between(read(`sources/${s.id}.md`), "cited-in", inner));
}
synced.set("README.md", between(between(read("README.md"), "ranking",
  ["| # | Problem | People | Impact | Confidence | Ease | Priority |", "|---|---|---|---|---|---|---|", ...P.map((p) => `| ${p.rank} | [${p.t}](problems/${p.id}.md) | ${p.n} | ${p.I.toFixed(2)} | ${p.c} | ${p.e} | ${p.ice.toFixed(1)} |`)].join("\n")),
  "sources", TYPES.slice(1).map(([t, l]) => `**${l}:** ${all.filter((s) => s.type === t).map((s) => `[${s.id}](sources/${s.id}.md)`).join(", ")}`).join("\n\n")));
const stale = [...synced].filter(([p, t]) => read(p) !== t);

if (CHECK && stale.length) errors.push(`run the build to update the links in ${stale.map(([p]) => p).join(", ")}`);
for (const w of warnings) console.log(`Check: ${w}`);
if (errors.length) { console.error(`${errors.length} problem(s):\n- ${errors.join("\n- ")}`); process.exit(1); }
if (!CHECK) {
  if (PUBLISHED) { writeFileSync(RANKING, JSON.stringify(now, null, 1) + "\n"); console.log("Recorded the live ranking"); }
  else {
    for (const [p, t] of stale) writeFileSync(join(DIR, p), t);
    mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, page);
    console.log(`Updated ${stale.length} research file(s). Page: artifacts/customer-problems/index.html (${Math.round(page.length / 1000)} KB)`);
  }
}
console.log(`${all.length} sources, ${P.length} problems, ${P.reduce((n, p) => n + p.ev.length, 0)} quotes checked`);
