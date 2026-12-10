// There is nothing to compile (plain Node ESM), so "build" checks every source file parses.
// A broken file then fails the deploy at build time instead of crashing the server at startup.
// It never imports the app, so it needs no .env and works on a build server before secrets exist.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../src", import.meta.url));

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(path);
    else if (extname(entry.name) === ".js") yield path;
  }
}

let checked = 0;
let failed = 0;
for (const file of sourceFiles(root)) {
  checked += 1;
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    failed += 1;
    console.error(`\nSyntax error in ${file}\n${result.stderr}`);
  }
}

if (failed > 0) {
  console.error(`Build failed: ${failed} of ${checked} files have errors.`);
  process.exit(1);
}
console.log(`Build OK: ${checked} files checked, no compile step needed.`);
