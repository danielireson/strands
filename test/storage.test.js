import assert from "node:assert/strict";
import test from "node:test";
import puzzles from "../public/puzzles.json" with { type: "json" };
import { newProgress, submitWord } from "../public/puzzle.js";
import { lastPuzzle, progress, save } from "../public/storage.js";

function useStorage(t, storage) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
}

function mockStorage(t) {
  const entries = new Map();
  useStorage(t, {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
  });
  return entries;
}

test("invalid JSON or impossible progress starts a fresh puzzle", (t) => {
  const entries = mockStorage(t);
  entries.set("strands-v1-0", "{");
  assert.deepEqual(progress(0, puzzles[0]), newProgress());

  for (const invalid of [
    { found: [0, 0] },
    { found: [puzzles[0].paths.length] },
    { found: [1], hint: 1 },
    { energy: -1 },
    { bonus: ["<invalid>"] },
    { moves: null },
  ]) {
    save(0, { ...newProgress(), ...invalid });
    assert.deepEqual(progress(0, puzzles[0]), newProgress());
  }
});

test("the last puzzle must be a valid index in the current collection", (t) => {
  mockStorage(t);
  assert.equal(lastPuzzle(3), 0);
  save("last", 2);
  assert.equal(lastPuzzle(3), 2);
  for (const invalid of [3, -1, 1.5, "2"]) {
    save("last", invalid);
    assert.equal(lastPuzzle(3), 0);
  }
});

test("successive saves preserve other puzzles and previously found words", (t) => {
  mockStorage(t);
  const first = newProgress();
  submitWord(puzzles[0], first, puzzles[0].paths[1]);
  save(0, first);

  const second = newProgress();
  submitWord(puzzles[1], second, puzzles[1].paths[0]);
  save(1, second);

  const resumed = progress(0, puzzles[0]);
  submitWord(puzzles[0], resumed, puzzles[0].paths[2]);
  save(0, resumed);
  assert.deepEqual(progress(0, puzzles[0]).found, [1, 2]);
  assert.deepEqual(progress(1, puzzles[1]), second);
});

test("blocked storage keeps progress available in memory", async (t) => {
  function blocked() {
    throw new Error("Storage is disabled");
  }
  useStorage(t, { getItem: blocked, setItem: blocked });
  // Give this test its own in-memory fallback, like a new browser tab.
  const tab = await import("../public/storage.js?blocked");
  const state = tab.progress(1, puzzles[1]);
  assert.deepEqual(state, newProgress());
  submitWord(puzzles[1], state, puzzles[1].paths[0]);
  tab.save(1, state);
  tab.save("last", 1);
  assert.deepEqual(tab.progress(1, puzzles[1]).found, [0]);
  assert.equal(tab.lastPuzzle(puzzles.length), 1);
});
