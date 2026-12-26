import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("validate-marketplace.mjs", import.meta.url));

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), "marketplace-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, ".claude-plugin"));
  mkdirSync(join(root, "plugins/demo/.claude-plugin"), { recursive: true });
  const write = (path, data) =>
    writeFileSync(join(root, path), typeof data === "string" ? data : JSON.stringify(data));
  const catalog = (...plugins) => write(".claude-plugin/marketplace.json", { plugins });
  const version = (v) => {
    write("plugins/demo/.claude-plugin/plugin.json", { name: "demo", version: v });
    write("plugins/demo/CHANGELOG.md", `# Changelog\n\n## ${v}\n`);
  };
  const check = (...args) => {
    const { status, stderr } = spawnSync("node", [script, ...args], { cwd: root, encoding: "utf8" });
    return { status, stderr };
  };
  const fails = (pattern, ...args) => {
    const result = check(...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
  };
  const passes = (...args) => assert.deepEqual(check(...args), { status: 0, stderr: "" });
  catalog(demo);
  version("1.9.0");
  write("plugins/demo/README.md", "demo");
  return { root, write, catalog, version, fails, passes };
}

const demo = { name: "demo", source: "./plugins/demo", description: "Demo" };

test("catalog structure", (t) => {
  const { root, write, catalog, version, fails, passes } = setup(t);
  passes();
  write("plugins/demo/CHANGELOG.md", "# Changelog\n");
  fails(/no "## 1.9.0" section/);
  version("1.9.0");
  catalog({ source: "./plugins/undefined", description: "No name" });
  fails(/must be kebab-case/);
  catalog(demo, demo);
  fails(/listed twice/);
  catalog({ ...demo, version: "1.0.0" });
  fails(/set version only in plugin.json/);
  catalog({ ...demo, source: "./plugins/../demo" });
  fails(/source must be/);
  catalog(demo, { ...demo, name: "remote", source: { source: "github", repo: "a/b", ref: "main" } });
  fails(/full commit sha/);
  catalog();
  fails(/not listed/);
  catalog(demo);
  version("1.0");
  fails(/must look like/);
  rmSync(join(root, "plugins/demo"), { recursive: true });
  fails(/plugin.json/);
  catalog();
  passes();
});

test("changed plugin needs a higher version", (t) => {
  const { root, write, version, fails, passes } = setup(t);
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q");
  git("add", ".");
  git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "base");
  const base = git("rev-parse", "HEAD");
  passes(base);
  write("plugins/demo/README.md", "changed");
  fails(/raise version/, base);
  version("1.8.9");
  fails(/raise version/, base);
  version("1.10.0");
  passes(base);
  fails(/unknown base commit/, "deadbeef");
});
