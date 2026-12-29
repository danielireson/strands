import assert from "node:assert/strict";
import test from "node:test";
import themes from "../data/themes.json" with { type: "json" };
import words from "../data/words.json" with { type: "json" };
import puzzles from "../public/puzzles.json" with { type: "json" };
import {
  adjacent,
  column,
  row,
  COLUMNS,
  ROWS,
  SIZE,
  wordAt,
} from "../public/puzzle.js";

test("each theme has a unique board and clue", () => {
  assert.equal(puzzles.length, themes.length);
  assert.equal(new Set(puzzles.map(({ clue }) => clue)).size, puzzles.length);
  assert.equal(new Set(puzzles.map(({ board }) => board)).size, puzzles.length);
});

test("answers follow adjacent tiles, cover the board once and match the source", () => {
  const tiles = Array.from({ length: SIZE }, (_, index) => index);
  for (const [index, { clue, board, paths }] of puzzles.entries()) {
    assert.equal(board.length, SIZE, clue);
    assert.deepEqual(
      paths.flat().sort((a, b) => a - b),
      tiles,
      clue,
    );
    const words = paths.map((path) => {
      for (let step = 1; step < path.length; step++) {
        assert.ok(adjacent(path[step - 1], path[step]), clue);
      }
      return wordAt(board, path);
    });
    assert.equal(new Set(words).size, words.length, clue);
    assert.deepEqual({ clue, words }, themes[index], clue);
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

test("the dictionary contains 50,000 distinct lowercase words in alphabetical order", () => {
  assert.equal(words.length, 50_000);
  for (const [index, word] of words.entries()) {
    assert.match(word, /^[a-z]{4,}$/);
    if (index > 0) {
      assert.ok(words[index - 1] < word, `Duplicate or out of order: ${word}`);
    }
  }
});

test("each board has distinct bonus words from the dictionary", () => {
  const dictionary = new Set(words);
  for (const { clue, bonus } of puzzles) {
    assert.ok(bonus.length > 3, clue);
    assert.equal(new Set(bonus).size, bonus.length, clue);
    for (const word of bonus) {
      assert.ok(dictionary.has(word), `${clue}: unknown bonus word "${word}"`);
    }
  }
});
