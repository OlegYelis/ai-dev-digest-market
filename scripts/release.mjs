#!/usr/bin/env node
// Tags the merged version of a plugin and pushes the tag:
//   node scripts/release.mjs <plugin>
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const [name = ""] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail("usage: node scripts/release.mjs <plugin>");
if (!existsSync(`plugins/${name}/.claude-plugin/plugin.json`)) fail(`plugins/${name} not found`);

try {
  git("fetch", "--quiet", "--tags", "origin", "main");
  // A tag on an unmerged commit would point at code that users never got.
  if (git("rev-parse", "HEAD") !== git("rev-parse", "FETCH_HEAD")) {
    fail("HEAD is not the latest origin/main: run git switch main && git pull");
  }
  // Validates the plugin and refuses uncommitted changes or an existing tag.
  execFileSync("claude", ["plugin", "tag", "--push", `plugins/${name}`], { stdio: "inherit" });
} catch (error) {
  fail(error.message);
}
