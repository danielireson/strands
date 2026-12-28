#!/usr/bin/env node

import { writeFileSync } from "node:fs";
import { MersenneTwister19937 } from "random-js";
import themes from "../data/themes.json" with { type: "json" };
import words from "an-array-of-english-words/index.json" with { type: "json" };
import {
  COLUMNS,
  ROWS,
  SIZE,
  adjacent,
  column,
  row,
  MIN_BONUS_LENGTH,
} from "../public/puzzle.js";

const tiles = Array.from({ length: SIZE }, (_, index) => index);
const neighbours = tiles.map((tile) =>
  tiles.filter((other) => adjacent(tile, other)),
);

// Match the original seeded sequence so rebuilding doesn't move any letters.
const random = MersenneTwister19937.seedWithArray([174]);
function below(limit) {
  const shift = Math.clz32(limit);
  let value;
  do {
    value = random.next() >>> shift;
  } while (value >= limit);
  return value;
}

function reverseWalk() {
  // The original coin flip consumes two draws for a 53-bit fraction.
  const reverse = random.next() >= 0;
  random.next();
  return reverse;
}

function wordOrder(count) {
  const order = Array.from({ length: count - 1 }, (_, index) => index + 1);
  for (let i = order.length - 1; i > 0; i--) {
    const swap = below(i + 1);
    [order[i], order[swap]] = [order[swap], order[i]];
  }
  // Leave at least two words on either side of the trail.
  order.splice(2 + below(order.length - 3), 0, 0);
  return order;
}

function spans(path) {
  return (
    (path.some((i) => column(i) === 0) &&
      path.some((i) => column(i) === COLUMNS - 1)) ||
    (path.some((i) => row(i) === 0) && path.some((i) => row(i) === ROWS - 1))
  );
}

function score(paths) {
  // Prefer compact clusters of letters and a trail with opposite endpoints.
  let total = spans([paths[0][0], paths[0].at(-1)]) ? 30 : 0;
  for (const path of paths) {
    for (const tile of path) {
      for (const other of path) if (adjacent(tile, other)) total++;
    }
  }
  return total;
}

function crossesDiagonal(walk, from, to) {
  if (row(from) === row(to) || column(from) === column(to)) return false;
  const left = row(from) * COLUMNS + column(to);
  const right = row(to) * COLUMNS + column(from);
  return Math.abs(walk.indexOf(left) - walk.indexOf(right)) === 1;
}

function layout(answers) {
  // Start with alternating rows. Connecting the end to a neighbour and
  // reversing the remaining tail keeps a single walk visiting every tile.
  const walk = tiles.map((tile) =>
    row(tile) % 2 ? tile + COLUMNS - 1 - 2 * column(tile) : tile,
  );
  let best;
  let bestScore = -1;
  for (let attempt = 0; attempt < 18000; attempt++) {
    if (reverseWalk()) walk.reverse();
    const end = walk.at(-1);
    const options = neighbours[end];
    const next = options[below(options.length)];
    if (crossesDiagonal(walk, end, next)) continue;
    walk.push(...walk.splice(walk.indexOf(next) + 1).reverse());
    if (attempt < 100) continue;

    const paths = [];
    let start = 0;
    for (const index of wordOrder(answers.length)) {
      const end = start + answers[index].length;
      paths[index] = walk.slice(start, end);
      start = end;
    }
    if (!spans(paths[0]) || paths.slice(1).some(spans)) continue;
    const value = score(paths);
    if (value > bestScore) {
      best = paths;
      bestScore = value;
    }
  }
  return best;
}

function indexDictionary(words) {
  const dictionary = new Set(
    words.filter((word) => word.length >= MIN_BONUS_LENGTH),
  );
  const prefixes = new Set();
  for (const word of dictionary) {
    for (let length = 1; length < word.length; length++)
      prefixes.add(word.slice(0, length));
  }
  return { dictionary, prefixes };
}

function bonusWords(board, { dictionary, prefixes }) {
  const found = new Set();
  const visited = new Set();
  function visit(tile, prefix) {
    const word = prefix + board[tile];
    if (dictionary.has(word)) found.add(word);
    if (!prefixes.has(word)) return;
    visited.add(tile);
    for (const next of neighbours[tile]) {
      if (!visited.has(next)) visit(next, word);
    }
    visited.delete(tile);
  }
  for (const tile of tiles) visit(tile, "");
  return [...found].sort();
}

function validateThemes() {
  if (!Array.isArray(themes) || !themes.length) {
    throw new Error("Expected a non-empty array in data/themes.json");
  }

  const clues = new Set();
  for (const [index, theme] of themes.entries()) {
    const { clue, words } = theme ?? {};
    if (typeof clue !== "string" || !clue.trim()) {
      throw new Error(`Theme ${index + 1} needs a clue`);
    }
    if (clues.has(clue)) throw new Error(`Duplicate clue: ${clue}`);
    clues.add(clue);
    if (
      !Array.isArray(words) ||
      words.length < 5 ||
      words.some(
        (word) => typeof word !== "string" || !/^[a-z]+$/.test(word),
      ) ||
      new Set(words).size !== words.length
    ) {
      throw new Error(`"${clue}" needs at least five distinct lowercase words`);
    }
    if (words.join("").length !== SIZE) {
      throw new Error(`"${clue}" must contain ${SIZE} letters`);
    }
  }
}

function main() {
  validateThemes();
  const dictionary = indexDictionary(words);
  const puzzles = themes.map(({ clue, words: answers }) => {
    const paths = layout(answers);
    if (!paths)
      throw new Error(`No valid layout for "${clue}". Check the trail word.`);
    const letters = [];
    paths.forEach((path, index) =>
      path.forEach((tile, offset) => (letters[tile] = answers[index][offset])),
    );
    const board = letters.join("");
    return { clue, board, paths, bonus: bonusWords(board, dictionary) };
  });
  // Keep the compact, ASCII-escaped format of the published collection.
  const json = JSON.stringify(puzzles).replace(
    /[^\x00-\x7f]/g,
    (character) =>
      "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0"),
  );
  writeFileSync(new URL("../public/puzzles.json", import.meta.url), json);
  console.log(`Generated ${puzzles.length} puzzles.`);
}
main();
