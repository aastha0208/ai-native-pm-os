import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/* The docs are navigated by links: between docs, from a doc into the code
   (`file#L15-L48`), and from the primer template and its refresh skill into
   both. A renamed file or a shrunk one breaks them silently, so this test
   resolves every relative link (Aastha, `2026-12-17`). It checks that a cited
   line range still exists, not that it still says what the doc claims. */

const ROOT = resolve(__dirname, "../..");

function markdownUnder(dir: string): string[] {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return [];
  if (statSync(abs).isFile()) return dir.endsWith(".md") ? [dir.replaceAll("\\", "/")] : [];
  return readdirSync(abs).flatMap((name) => markdownUnder(join(dir, name)));
}

const SOURCES = [
  "README.md",
  "AGENTS.md",
  ...markdownUnder("docs"),
  ...markdownUnder("artifacts"),
  ...markdownUnder(".claude/skills/refresh-product-guide"),
  ...markdownUnder(".agents/skills/refresh-product-guide"),
];

type Link = { from: string; target: string };

function links(file: string): Link[] {
  const text = readFileSync(join(ROOT, file), "utf8")
    // Code blocks and inline code show examples, not links.
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`\n]*`(?!\])/g, (m) => (m.includes("](") ? m : ""));
  const out: Link[] = [];
  // `](<path>)` is how a path with brackets, such as `[code]`, is written.
  for (const m of text.matchAll(/\]\((?:<([^>]+)>|([^)\s]+))\)/g)) {
    const target = m[1] ?? m[2];
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    out.push({ from: file, target });
  }
  return out;
}

const ALL = SOURCES.flatMap(links);

describe("documentation links", () => {
  it("finds the docs to check", () => {
    expect(SOURCES).toContain("docs/README.md");
    expect(ALL.length).toBeGreaterThan(500);
  });

  it("every relative link points at a file or folder that exists", () => {
    const broken = ALL.filter(({ from, target }) => {
      const path = decodeURIComponent(target.split("#")[0]);
      return !existsSync(resolve(ROOT, dirname(from), path));
    }).map(({ from, target }) => `${from} → ${target}`);
    expect(broken).toEqual([]);
  });

  it("every cited line range is inside its file", () => {
    const lineCount = new Map<string, number>();
    const outOfRange = ALL.flatMap(({ from, target }) => {
      const m = target.match(/^([^#]+)#L(\d+)(?:-L(\d+))?$/);
      if (!m) return [];
      const abs = resolve(ROOT, dirname(from), decodeURIComponent(m[1]));
      if (!existsSync(abs) || statSync(abs).isDirectory()) return [];
      if (!lineCount.has(abs)) lineCount.set(abs, readFileSync(abs, "utf8").split("\n").length);
      const last = Number(m[3] ?? m[2]);
      return last > lineCount.get(abs)! ? [`${from} → ${target} (file has ${lineCount.get(abs)} lines)`] : [];
    });
    expect(outOfRange).toEqual([]);
  });

  it("every doc in docs/ is reachable from the index", () => {
    const reached = new Set(
      ALL.filter((l) => l.from.startsWith("docs/")).map((l) =>
        relative(ROOT, resolve(ROOT, dirname(l.from), decodeURIComponent(l.target.split("#")[0]))).replaceAll("\\", "/"),
      ),
    );
    const orphans = SOURCES.filter((f) => f.startsWith("docs/") && f !== "docs/README.md" && !reached.has(f));
    expect(orphans).toEqual([]);
  });
});

describe("the primer's refresh skill", () => {
  it("is the same for Claude Code and Codex", () => {
    const claude = readFileSync(join(ROOT, ".claude/skills/refresh-product-guide/SKILL.md"), "utf8");
    const codex = readFileSync(join(ROOT, ".agents/skills/refresh-product-guide/SKILL.md"), "utf8");
    expect(codex).toBe(claude);
  });
});
