#!/usr/bin/env bash
# Keeps the fork's web translations (apps/web/src/zcode/translations/<locale>.json) in step with
# the source. Fork keys are the keys `gt generate` finds that upstream's en.json lacks; upstream's
# catalogs are never written. Default: add new keys with their English text and drop stale ones.
# With --check: change nothing and fail on a missing or stale key.
set -euo pipefail
cd "$(dirname "$0")/../apps/web"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
node --input-type=module - "$tmp" "${1:-}" <<'JS'
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
const [tmp, mode] = process.argv.slice(2);
const check = mode === "--check";
const readJson = (file) => JSON.parse(NodeFS.readFileSync(file, "utf8"));
const config = readJson("gt.config.json");
NodeFS.writeFileSync(
  `${tmp}/gt.config.json`,
  JSON.stringify({ ...config, locales: [], files: { gt: { output: `${tmp}/[locale].json` } } }),
);
const gt = NodeChildProcess.spawnSync(
  "node_modules/.bin/gt",
  ["generate", "--config", `${tmp}/gt.config.json`],
  { encoding: "utf8" },
);
if (gt.status !== 0) {
  console.error(gt.stdout + gt.stderr);
  process.exit(1);
}
const generated = readJson(`${tmp}/en.json`);
const upstream = readJson("src/i18n/translations/en.json");
const forkKeys = Object.keys(generated).filter((key) => !Object.hasOwn(upstream, key));
const problems = [];
for (const locale of config.locales) {
  const file = `src/zcode/translations/${locale}.json`;
  const catalog = NodeFS.existsSync(file) ? readJson(file) : {};
  const next = {};
  for (const key of forkKeys) {
    if (!Object.hasOwn(catalog, key)) problems.push(`${locale}: missing ${key} ${JSON.stringify(generated[key])}`);
    next[key] = catalog[key] ?? generated[key];
  }
  for (const key of Object.keys(catalog))
    if (!Object.hasOwn(generated, key) || Object.hasOwn(upstream, key)) problems.push(`${locale}: stale ${key}`);
  if (!check) NodeFS.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
}
if (problems.length === 0) console.log(`Fork translations match the source (${forkKeys.length} keys).`);
else {
  console.error(problems.join("\n"));
  console.error(check ? "\nRun scripts/zcode-i18n.sh, then translate the new keys." : "\nSynced. Translate the keys listed as missing.");
  if (check) process.exit(1);
}
JS
