#!/usr/bin/env node
// Prepares a branch that ships the files of an earlier release under a new version:
//   node scripts/rollback.mjs <plugin> <good-version>
// Commits and pushes nothing.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const [name = "", goodVersion = ""] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const succeeds = (...args) => spawnSync("git", args).status === 0;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || !/^\d+\.\d+\.\d+$/.test(goodVersion)) {
  fail("usage: node scripts/rollback.mjs <plugin> <good-version>");
}

const dir = `plugins/${name}`;
const manifestPath = `${dir}/.claude-plugin/plugin.json`;
const changelogPath = `${dir}/CHANGELOG.md`;
const tag = `${name}--v${goodVersion}`;

try {
  if (git("status", "--porcelain")) fail("commit or stash your changes first");
  git("fetch", "--quiet", "--tags", "origin", "main");
  const main = git("rev-parse", "FETCH_HEAD");
  if (!succeeds("rev-parse", "--verify", "--quiet", `refs/tags/${tag}`)) fail(`tag ${tag} not found`);
  if (!succeeds("merge-base", "--is-ancestor", tag, main)) fail(`${tag} was never merged to main`);

  const badVersion = JSON.parse(git("show", `${main}:${manifestPath}`)).version;
  if (badVersion === goodVersion) fail(`${goodVersion} is already the current version`);
  const [major, minor, patch] = badVersion.split(".").map(Number);
  const newVersion = `${major}.${minor}.${patch + 1}`;
  const changelog = git("show", `${main}:${changelogPath}`);
  const branch = `rollback-${name}-${newVersion}`;

  git("switch", "--quiet", "--no-track", "-c", branch, main);
  // Remove first, so that files added after the good release don't stay.
  git("rm", "-r", "--quiet", dir);
  git("checkout", tag, "--", dir);

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  writeFileSync(manifestPath, `${JSON.stringify({ ...manifest, version: newVersion }, null, 2)}\n`);
  // The changelog comes from main, so the history of the broken version is kept.
  const entry = `## ${newVersion}\n\n- Rolled back ${badVersion} to ${goodVersion}.\n\n`;
  const at = changelog.search(/^## /m);
  writeFileSync(changelogPath, `${changelog.slice(0, at)}${entry}${changelog.slice(at)}\n`);
  git("add", dir);

  console.log(`Branch ${branch}: ${name} ${newVersion} has the files of ${goodVersion}.

Next:
  1. Add the reason to ${changelogPath}
  2. Review with: git diff --cached
  3. git add ${dir} && git commit -m "Roll back ${name} to ${goodVersion}" && git push -u origin ${branch}
  4. Open a pull request, and after the merge run: node scripts/release.mjs ${name}`);
} catch (error) {
  fail(error.message);
}
