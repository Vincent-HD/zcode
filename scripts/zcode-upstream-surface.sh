#!/usr/bin/env bash
# Measures the fork's footprint in upstream files: every file that exists upstream and differs here,
# with its added and removed lines, against the budget table in ZCODE.md.
# With --check: fail when an upstream file is touched without a row, exceeds its budget, was deleted
# or renamed, or when a row names a file the fork no longer touches.
set -euo pipefail
cd "$(dirname "$0")/.."
if git rev-parse --verify --quiet upstream/main >/dev/null; then
  upstream=upstream/main
else
  git fetch --quiet --filter=blob:none https://github.com/pingdotgg/t3code.git main
  upstream=FETCH_HEAD
fi
base="$(git merge-base HEAD "$upstream")"
# Compares the working tree, so uncommitted edits count too.
git diff --numstat --no-renames --diff-filter=MD "$base" |
  node --input-type=module - "${1:-}" "$base" 3<&0 <<'JS'
import * as NodeFS from "node:fs";
const [mode, base] = process.argv.slice(2);
const touched = NodeFS.readFileSync(3, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [added, removed, file] = line.split("\t");
    return { file, added: Number(added), removed: Number(removed) };
  });
const budgets = new Map();
for (const line of NodeFS.readFileSync("ZCODE.md", "utf8").split("\n")) {
  const row = /^\| `([^`]+)`\s*\| \+(\d+) -(\d+)\s*\|/.exec(line);
  if (row) budgets.set(row[1], { added: Number(row[2]), removed: Number(row[3]) });
}
const problems = [];
for (const { file, added, removed } of touched) {
  const budget = budgets.get(file);
  const exists = NodeFS.existsSync(file);
  console.log(`+${added} -${removed}\t${file}${exists ? "" : "  (deleted)"}`);
  if (!exists) problems.push(`${file}: upstream file deleted; restore it`);
  else if (!budget) problems.push(`${file}: touched without a row in ZCODE.md`);
  else if (added > budget.added || removed > budget.removed)
    problems.push(`${file}: +${added} -${removed} exceeds its budget +${budget.added} -${budget.removed}`);
}
for (const file of budgets.keys())
  if (!touched.some((entry) => entry.file === file))
    problems.push(`${file}: row in ZCODE.md, but the file matches upstream; delete the row`);
const total = (key) => touched.reduce((sum, entry) => sum + entry[key], 0);
console.log(`\n${touched.length} upstream files touched, +${total("added")} -${total("removed")} lines, against ${base.slice(0, 12)}.`);
if (mode === "--check" && problems.length > 0) {
  console.error(`\n${problems.join("\n")}\n\nSee "RULE ZERO" in ZCODE.md.`);
  process.exit(1);
}
JS
