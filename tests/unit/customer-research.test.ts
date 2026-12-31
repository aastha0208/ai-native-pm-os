import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

/* The customer problems page is built from docs/research/. The build's own check
   confirms that every quote is in its source, every source is used or says why
   not, no email address is left and the links both ways are current. */

const ROOT = resolve(__dirname, "../..");
const SKILL = "skills/refresh-customer-problems/SKILL.md";

describe("customer research", () => {
  it("passes the build's check", () => {
    const out = execFileSync(process.execPath, [join(ROOT, ".claude/skills/refresh-customer-problems/build.mjs"), "--check"], { encoding: "utf8" });
    expect(out).toMatch(/\d+ quotes checked/);
  });

  it("has the same refresh skill for Claude Code and Codex", () => {
    expect(readFileSync(join(ROOT, ".agents", SKILL), "utf8")).toBe(readFileSync(join(ROOT, ".claude", SKILL), "utf8"));
  });
});
