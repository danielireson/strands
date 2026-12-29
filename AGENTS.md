# AGENTS.md

## Development

- Use Node.js 26 and npm. Run `npm ci` and `npm start` to serve the game on port 8765.
- Keep `public/` independently deployable. Use native browser modules and keep npm dependencies development-only.
- Keep UI, gestures and dialogs in `game.js`, board rules in `puzzle.js` and persistence in `storage.js`.
- Match the existing two-space indentation, double quotes and descriptive names.

## Puzzles

- Append themes to `data/themes.json` with a unique `clue` and a `words` array, trail word first. Puzzle indices identify browser saves, and changing an earlier theme can affect later layouts.
- Run `npm run generate` after editing themes, the bonus word list in `data/words.json` or the generator. Commit the generated `public/puzzles.json` without hand-editing it.
- Check that only the first word spans opposite edges. An answer must follow its exact tile path, even when another path spells the same word.
- If changing existing layouts or the saved data format, address compatibility in `storage.js` before releasing.

## Verification

- Run `npm test`. Add focused tests in `test/*.test.js` using the Node.js test runner.
- After UI changes check small mobile and desktop layouts, tap and drag input, backtracking, hints, puzzle switching and resume after reload.
- When cached files change, increment the version in `public/sw.js`. Include new runtime assets in its file list. Verify an offline reload after the worker installs.
