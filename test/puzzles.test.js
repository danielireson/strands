import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import puzzles from "../public/puzzles.json" with { type: "json" };
import { adjacent, column, row, COLUMNS, ROWS, SIZE, wordAt } from "../public/puzzle.js";

const themes = readFileSync(new URL("../puzzles/themes.txt", import.meta.url), "utf8")
  .trimEnd()
  .split(/\r?\n/);

test("each theme has a unique board and clue", () => {
  assert.equal(puzzles.length, themes.length);
  assert.equal(new Set(puzzles.map(({ clue }) => clue)).size, puzzles.length);
  assert.equal(new Set(puzzles.map(({ board }) => board)).size, puzzles.length);
});

test("answers follow adjacent tiles, cover the board once and match the source", () => {
  const tiles = Array.from({ length: SIZE }, (_, index) => index);
  for (const [index, { clue, board, paths }] of puzzles.entries()) {
    assert.equal(board.length, SIZE, clue);
    assert.deepEqual(paths.flat().sort((a, b) => a - b), tiles, clue);
    const words = paths.map((path) => {
      for (let step = 1; step < path.length; step++) {
        assert.ok(adjacent(path[step - 1], path[step]), clue);
      }
      return wordAt(board, path);
    });
    assert.equal(new Set(words).size, words.length, clue);
    assert.equal(themes[index], clue + "|" + words.join(" "));
  }
});

test("only the first answer reaches opposite edges", () => {
  for (const { clue, paths } of puzzles) {
    paths.forEach((path, index) => {
      const columns = path.map(column);
      const rows = path.map(row);
      const across = columns.includes(0) && columns.includes(COLUMNS - 1);
      const down = rows.includes(0) && rows.includes(ROWS - 1);
      assert.equal(across || down, index === 0, clue);
    });
  }
});

test("bonus words are unique, lowercase and at least four letters long", () => {
  for (const { clue, bonus } of puzzles) {
    assert.ok(bonus.length > 3, clue);
    assert.equal(new Set(bonus).size, bonus.length, clue);
    assert.ok(bonus.every((word) => /^[a-z]{4,}$/.test(word)), clue);
  }
});
