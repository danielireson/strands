# Strands

A themed word search game with 250 puzzles and offline play.

<img src="docs/screenshot.png" width="320" alt="Into the wild puzzle with three words found, including the golden trail word Woodland">

## Motivation

Inspired by [Strands from The New York Times](https://www.nytimes.com/games/strands), this independent version lets you pick any puzzle, play offline and come back to it later.

Tap or drag through neighbouring letters to find words that fit the clue. The golden trail word connects opposite edges of the board. Every letter belongs to exactly one answer. Find three bonus words of four or more letters to earn another hint.

## Technology

Vanilla JavaScript, HTML, CSS and SVG. Progress is saved in local storage and a service worker caches the game for offline play.

## Development

Use Node.js 26 for local development.

```shell
npm ci
npm start
```

Open [127.0.0.1:8765](http://127.0.0.1:8765). The game is served directly from `public/` and needs no build step.

If changes aren't showing up, bypass the service worker in your browser's developer tools while developing.

## Creating puzzles

Add a line to [puzzles/themes.txt](puzzles/themes.txt) using the same format as the first puzzle.

```text
Into the wild|woodland badger rabbit squirrel deer fox mouse hedgehog
```

Write a unique clue followed by a pipe and at least five distinct lowercase words totalling 48 letters. Put the trail word first.

```shell
npm run generate
```

The generator draws a continuous path through the 6 × 8 board and divides it into words. It favours compact groups of letters and keeps layouts where only the trail word reaches opposite edges. It then searches the board for bonus words.

Append new puzzles at the end to preserve existing puzzle numbers and layouts. Commit the updated `public/puzzles.json` alongside the themes.

## Testing

```shell
npm test
```

This checks the game rules and verifies every board against its theme.

## Production

Serve the contents of `public/` at the root of a static site over HTTPS for offline support. Increment the cache version in `public/sw.js` when releasing changes to cached files.

A Dockerfile is included for serving the game with Nginx.

```shell
docker build -t strands .
docker run --rm -p 3000:3000 strands
```

## License

This project is licensed under the MIT License.
