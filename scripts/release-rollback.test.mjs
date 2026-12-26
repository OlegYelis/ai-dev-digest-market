import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = (name) => fileURLToPath(new URL(name, import.meta.url));

// A repository with an origin, where demo 1.0.0 is released and 1.1.0 is broken.
function setup(t) {
  const tmp = mkdtempSync(join(tmpdir(), "release-"));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const root = join(tmp, "repo");
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const run = (name, ...args) => spawnSync("node", [script(name), ...args], { cwd: root, encoding: "utf8" });
  const path = (file) => join(root, "plugins/demo", file);
  const commit = (version, changelog) => {
    writeFileSync(path(".claude-plugin/plugin.json"), JSON.stringify({ name: "demo", version }));
    writeFileSync(path("CHANGELOG.md"), changelog);
    git("add", ".");
    git("commit", "-qm", version);
  };
  execFileSync("git", ["init", "-q", "--bare", join(tmp, "origin.git")]);
  mkdirSync(path(".claude-plugin"), { recursive: true });
  git("init", "-q", "-b", "main");
  git("config", "user.name", "t");
  git("config", "user.email", "t@example.com");
  git("remote", "add", "origin", join(tmp, "origin.git"));
  commit("1.0.0", "# Changelog\n\n## 1.0.0\n\n- First.\n");
  git("tag", "demo--v1.0.0");
  writeFileSync(path("bad.txt"), "bad");
  commit("1.1.0", "# Changelog\n\n## 1.1.0\n\n- Broken.\n\n## 1.0.0\n\n- First.\n");
  git("push", "-q", "--tags", "origin", "main");
  return { git, run, path };
}

test("rollback ships old files under a new version", (t) => {
  const { git, run, path } = setup(t);
  const result = run("rollback.mjs", "demo", "1.0.0");
  assert.equal(result.status, 0, result.stderr);
  assert.equal(git("branch", "--show-current"), "rollback-demo-1.1.1");
  assert.equal(JSON.parse(readFileSync(path(".claude-plugin/plugin.json"), "utf8")).version, "1.1.1");
  assert.equal(existsSync(path("bad.txt")), false);
  assert.equal(
    readFileSync(path("CHANGELOG.md"), "utf8"),
    "# Changelog\n\n## 1.1.1\n\n- Rolled back 1.1.0 to 1.0.0.\n\n## 1.1.0\n\n- Broken.\n\n## 1.0.0\n\n- First.\n",
  );
  assert.equal(git("rev-parse", "HEAD"), git("rev-parse", "main"));
});

test("rollback refuses unsafe input and leaves the branch alone", (t) => {
  const { git, run, path } = setup(t);
  const refuses = (pattern, ...args) => {
    const result = run("rollback.mjs", ...args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
    assert.equal(git("branch", "--show-current"), "main");
  };
  refuses(/usage/);
  refuses(/usage/, "../demo", "1.0.0");
  refuses(/tag demo--v0.9.0 not found/, "demo", "0.9.0");
  git("tag", "demo--v1.1.0");
  refuses(/already the current version/, "demo", "1.1.0");
  writeFileSync(path("draft.txt"), "draft");
  refuses(/commit or stash/, "demo", "1.0.0");
  assert.ok(existsSync(path("draft.txt")));
});

test("release refuses anything but the latest main", (t) => {
  const { git, run } = setup(t);
  assert.match(run("release.mjs").stderr, /usage/);
  assert.match(run("release.mjs", "other").stderr, /not found/);
  git("commit", "-q", "--allow-empty", "-m", "unpushed");
  const result = run("release.mjs", "demo");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /not the latest origin\/main/);
});
