export const COLUMNS = 6;
export const ROWS = 8;
export const SIZE = COLUMNS * ROWS;
export const MIN_BONUS_LENGTH = 4;
export const HINT_COST = 3;

export const column = (index) => index % COLUMNS;
export const row = (index) => Math.floor(index / COLUMNS);

export function adjacent(from, to) {
  return Math.max(Math.abs(column(from) - column(to)), Math.abs(row(from) - row(to))) === 1;
}

export function wordAt(board, path) {
  return path.map((index) => board[index]).join("");
}
