export const COLUMNS = 6;
export const ROWS = 8;
export const SIZE = COLUMNS * ROWS;
export const MIN_BONUS_LENGTH = 4;
export const HINT_COST = 3;

export const column = (index) => index % COLUMNS;
export const row = (index) => Math.floor(index / COLUMNS);

export function adjacent(from, to) {
  return (
    Math.max(
      Math.abs(column(from) - column(to)),
      Math.abs(row(from) - row(to)),
    ) === 1
  );
}

export function wordAt(board, path) {
  return path.map((index) => board[index]).join("");
}

export function newProgress() {
  return {
    found: [],
    bonus: [],
    energy: HINT_COST,
    hint: null,
    used: 0,
    moves: [],
  };
}

export function extendPath(path, tile) {
  if (path.at(-2) === tile) return path.slice(0, -1);
  if (path.includes(tile) || (path.length && !adjacent(path.at(-1), tile)))
    return path;
  return [...path, tile];
}

export function complete(puzzle, state) {
  return state.found.length === puzzle.paths.length;
}

export function nextPuzzle(current, count, solved) {
  for (let offset = 1; offset < count; offset++) {
    const index = (current + offset) % count;
    if (!solved(index)) return index;
  }
}

export function capitalise(word) {
  return word[0].toUpperCase() + word.slice(1);
}

export function submitWord(puzzle, state, path) {
  const guess = wordAt(puzzle.board, path);
  const answer = puzzle.paths.findIndex(
    (route) => wordAt(puzzle.board, route) === guess,
  );
  if (answer !== -1) {
    // Repeated letters can spell the same word while stealing a neighbouring answer's tile.
    if (puzzle.paths[answer].some((tile, index) => tile !== path[index]))
      return "Right word! Try another path.";
    if (state.found.includes(answer)) return "Already found";
    state.found.push(answer);
    state.moves.push(answer === 0 ? "🟨" : "🟩");
    if (state.hint === answer) state.hint = null;
    return (answer === 0 ? "Trail word! " : "Found! ") + capitalise(guess);
  }

  if (state.bonus.includes(guess)) return "Already found";
  if (guess.length < MIN_BONUS_LENGTH)
    return `Bonus words need ${MIN_BONUS_LENGTH}+ letters`;
  if (!puzzle.bonus.includes(guess)) return "Word not recognised";
  state.bonus.push(guess);
  state.energy++;
  return (
    capitalise(guess) +
    (state.energy % HINT_COST === 0 ? " · Hint earned!" : " · Bonus word!")
  );
}

export function nextHint(puzzle, state) {
  // Save the trail word for last.
  for (let index = 1; index < puzzle.paths.length; index++) {
    if (!state.found.includes(index)) return index;
  }
  if (!state.found.includes(0)) return 0;
}

export function recordHint(state) {
  state.used++;
  state.moves.push("💡");
}

export function useHint(puzzle, state) {
  if (complete(puzzle, state)) return;
  if (state.hint !== null) return "Start on the tile with the green rim";
  const needed = HINT_COST - state.energy;
  if (needed > 0)
    return `Find ${needed} more bonus ${needed === 1 ? "word" : "words"} for a hint`;
  state.energy -= HINT_COST;
  recordHint(state);
  state.hint = nextHint(puzzle, state);
  return "Follow the outlined letters";
}
