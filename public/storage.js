import { newProgress } from "./puzzle.js";

const prefix = "strands-v1-";
const memory = new Map();

function read(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    return JSON.parse(localStorage.getItem(prefix + key));
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    memory.delete(key);
  } catch {
    // Storage may be disabled or full. Keep this session playable.
    memory.set(key, value);
  }
}

export function lastPuzzle(count) {
  const index = read("last");
  return Number.isInteger(index) && index >= 0 && index < count ? index : 0;
}

function valid(state, puzzle) {
  const isAnswer = (index) =>
    Number.isInteger(index) && index >= 0 && index < puzzle.paths.length;
  return (
    Array.isArray(state?.found) &&
    state.found.every(isAnswer) &&
    new Set(state.found).size === state.found.length &&
    (state.hint === null ||
      (isAnswer(state.hint) && !state.found.includes(state.hint))) &&
    Array.isArray(state.bonus) &&
    // Keep earned credit when a later dictionary drops a bonus word.
    state.bonus.every(
      (word) => typeof word === "string" && /^[a-z]{4,48}$/.test(word),
    ) &&
    Array.isArray(state.moves) &&
    state.moves.every((move) => ["🟨", "🟩", "💡"].includes(move)) &&
    Number.isSafeInteger(state.energy) &&
    state.energy >= 0 &&
    Number.isSafeInteger(state.used) &&
    state.used >= 0
  );
}

export function progress(index, puzzle) {
  const state = read(index);
  return valid(state, puzzle) ? state : newProgress();
}
