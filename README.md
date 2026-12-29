# Strands

A themed word search game with 250 puzzles and offline play.

![Strands on desktop showing three words found in the Into the wild puzzle](docs/screenshot.png)

## Motivation

Inspired by the New York Times's Strands, I built this version so you can choose any puzzle, play offline and pick up where you left off.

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

Append an object to the array in [data/themes.json](data/themes.json). Here's the first puzzle as an example.

```json
{
  "clue": "Into the wild",
  "words": ["woodland", "badger", "rabbit", "squirrel", "deer", "fox", "mouse", "hedgehog"]
}
```

Give each puzzle a unique clue and at least five distinct lowercase words totalling 48 letters. Put the trail word first, then regenerate the boards.

```shell
npm run generate
```

The generator draws a continuous path through the 6 × 8 board and divides it into words. It favours compact groups of letters and keeps layouts where only the trail word reaches opposite edges. It then searches the board for bonus words from [data/words.json](data/words.json).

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
