import assert from "node:assert/strict";
import test from "node:test";
import puzzles from "../public/puzzles.json" with { type: "json" };
import {
  adjacent,
  complete,
  extendPath,
  newProgress,
  nextHint,
  nextPuzzle,
  submitWord,
  useHint,
  wordAt,
} from "../public/puzzle.js";

test("selection allows diagonals and a single step back, without wrapping or reusing tiles", () => {
  assert.ok(adjacent(0, 7));
  assert.ok(!adjacent(5, 6));
  assert.deepEqual(extendPath([0], 7), [0, 7]);
  assert.deepEqual(extendPath([0, 7], 0), [0]);
  assert.deepEqual(extendPath([0, 7, 1], 0), [0, 7, 1]);
  assert.deepEqual(extendPath([0, 7], 47), [0, 7]);
});

test("the same word ending on a different E does not count", () => {
  const puzzle = puzzles[1];
  const state = newProgress();
  const correct = puzzle.paths.find(
    (path) => wordAt(puzzle.board, path) === "sandcastle",
  );
  const alternate = [...correct.slice(0, -1), 37];
  assert.equal(wordAt(puzzle.board, alternate), "sandcastle");
  assert.match(submitWord(puzzle, state, alternate), /another path/);
  assert.deepEqual(state, newProgress());
  submitWord(puzzle, state, correct);
  assert.equal(submitWord(puzzle, state, correct), "Already found");
  assert.equal(state.found.length, 1);
});

test("hints start charged and three distinct bonus words earn another", () => {
  const puzzle = puzzles[0];
  const sure = [1, 7, 12, 18];
  const guru = [2, 7, 12, 19];
  const woof = [47, 46, 41, 35];
  const state = newProgress();
  useHint(puzzle, state);
  assert.equal(state.hint, 1);
  useHint(puzzle, state);
  assert.equal(state.used, 1);
  submitWord(puzzle, state, puzzle.paths[1]);
  assert.equal(state.hint, null);
  assert.match(useHint(puzzle, state), /3 more/);
  submitWord(puzzle, state, sure);
  submitWord(puzzle, state, sure);
  submitWord(puzzle, state, guru);
  assert.equal(state.energy, 2);
  submitWord(puzzle, state, woof);
  useHint(puzzle, state);
  assert.equal(state.hint, 2);
  assert.equal(state.energy, 0);
});

test("the trail is hinted last and solving every path completes the puzzle", () => {
  const puzzle = puzzles[0];
  const state = newProgress();
  for (const path of puzzle.paths.slice(1)) submitWord(puzzle, state, path);
  assert.equal(nextHint(puzzle, state), 0);
  assert.equal(complete(puzzle, state), false);
  submitWord(puzzle, state, puzzle.paths[0]);
  assert.equal(complete(puzzle, state), true);
  assert.equal(nextHint(puzzle, state), undefined);
});

test("next puzzle wraps, skips solved boards and never returns the current one", () => {
  assert.equal(
    nextPuzzle(3, 4, (index) => index === 0),
    1,
  );
  assert.equal(
    nextPuzzle(2, 4, (index) => index !== 2),
    undefined,
  );
});
