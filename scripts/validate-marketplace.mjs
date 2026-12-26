#!/usr/bin/env node
// Checks what `claude plugin validate --strict` does not. Run from the repository root:
//   node scripts/validate-marketplace.mjs [base-commit]
// With a base commit, also requires a higher version for every changed plugin.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const base = process.argv[2];
const errors = [];
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const git = (...args) => spawnSync("git", args, { encoding: "utf8" });

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    errors.push(`${path}: ${error.message}`);
  }
}

function isHigher(next, previous) {
  const a = SEMVER.exec(next);
  const b = SEMVER.exec(previous);
  if (!a || !b) return next !== previous;
  const i = [1, 2, 3].find((n) => a[n] !== b[n]);
  return i !== undefined && Number(a[i]) > Number(b[i]);
}

function checkLocalPlugin(entry) {
  const dir = `plugins/${entry.name}`;
  if (entry.source !== `./${dir}`) {
    errors.push(`${entry.name}: source must be "./${dir}"`);
    return;
  }
  const manifestPath = `${dir}/.claude-plugin/plugin.json`;
  const manifest = readJson(manifestPath);
  if (!manifest) return;
  if (manifest.name !== entry.name) errors.push(`${manifestPath}: name must be "${entry.name}"`);
  if (!SEMVER.test(manifest.version)) errors.push(`${manifestPath}: version must look like 1.2.3`);
  if (!existsSync(`${dir}/README.md`)) errors.push(`${dir}/README.md not found`);
  const changelog = existsSync(`${dir}/CHANGELOG.md`) ? readFileSync(`${dir}/CHANGELOG.md`, "utf8") : "";
  if (!changelog.split(/\r?\n/).includes(`## ${manifest.version}`)) {
    errors.push(`${dir}/CHANGELOG.md: no "## ${manifest.version}" section`);
  }

  if (!base) return;
  const old = git("show", `${base}:${manifestPath}`);
  const changed = git("diff", "--quiet", base, "--", dir).status !== 0;
  if (old.status === 0 && changed && !isHigher(manifest.version, JSON.parse(old.stdout).version)) {
    errors.push(`${dir} changed: raise version in ${manifestPath}`);
  }
}

if (base && git("cat-file", "-e", `${base}^{commit}`).status !== 0) {
  errors.push(`unknown base commit ${base}`);
}

const catalog = readJson(".claude-plugin/marketplace.json");
if (catalog && !Array.isArray(catalog.plugins)) {
  errors.push("marketplace.json: plugins must be an array");
} else if (catalog && errors.length === 0) {
  const names = new Set();
  for (const entry of catalog.plugins) {
    if (!KEBAB.test(entry?.name ?? "")) {
      errors.push(`plugin name must be kebab-case: ${JSON.stringify(entry?.name)}`);
      continue;
    }
    if (names.has(entry.name)) errors.push(`${entry.name}: listed twice`);
    names.add(entry.name);
    if (!entry.description) errors.push(`${entry.name}: description is missing`);
    if (entry.version) errors.push(`${entry.name}: set version only in plugin.json`);

    if (typeof entry.source === "string") checkLocalPlugin(entry);
    else if (!/^[0-9a-f]{40}$/.test(entry.source?.sha)) {
      errors.push(`${entry.name}: external source needs a full commit sha`);
    }
  }

  const dirs = existsSync("plugins") ? readdirSync("plugins", { withFileTypes: true }) : [];
  for (const dir of dirs) {
    if (dir.isDirectory() && !names.has(dir.name)) {
      errors.push(`plugins/${dir.name} is not listed in marketplace.json`);
    }
  }
}

for (const error of errors) console.error(`ERROR: ${error}`);
if (errors.length === 0) console.log(`OK: ${catalog.plugins.length} plugin(s)`);
process.exit(errors.length ? 1 : 0);
