import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempDisposableSync,
  readFileSync,
} from "node:fs";
import { join } from "node:path";
import test from "node:test";
import puzzles from "../public/puzzles.json" with { type: "json" };

test("regenerating all puzzles reproduces the published collection", () => {
  // Run a copy under the project so imports resolve from node_modules and
  // the generator never writes to the real public directory.
  const root = join(import.meta.dirname, "..");
  using sandbox = mkdtempDisposableSync(join(root, ".generate-"));
  const { path } = sandbox;
  for (const directory of ["data", "public", "scripts"]) {
    mkdirSync(join(path, directory));
  }
  for (const file of [
    "package.json",
    "data/themes.json",
    "data/words.json",
    "public/puzzle.js",
    "scripts/generate.js",
  ]) {
    copyFileSync(join(root, file), join(path, file));
  }

  execFileSync(process.execPath, ["scripts/generate.js"], { cwd: path });
  const generated = JSON.parse(readFileSync(join(path, "public/puzzles.json"), "utf8"));
  assert.equal(generated.length, puzzles.length);
  for (const [index, puzzle] of puzzles.entries()) {
    assert.deepEqual(generated[index], puzzle, puzzle.clue);
  }
});
