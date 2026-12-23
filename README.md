# Wildwords

A mobile word puzzle built with vanilla JavaScript, SVG and CSS. Nginx serves the contents of `public/` on port 3000. No database or server-side code is needed.

Run `python3 -m http.server 8765 --bind 127.0.0.1 -d public` and visit http://127.0.0.1:8765. Run `node verify.mjs` to check all boards.

Players can switch between 100 puzzles at any time. The game reopens on the last puzzle played. Next puzzle skips completed boards and wraps around. Puzzle progress stays in local storage. The service worker stores the whole game offline after installation. Bump the cache version in `public/sw.js` for every asset change. If replacing existing puzzles, also change the storage key version in `game.js`.

## Authoring

Each line of `themes.txt` contains a clue, a pipe and a list of distinct lowercase words totalling 48 letters. The first word must reach opposite edges. The generator looks for a continuous walk covering all tiles, then partitions it into compact word paths. It also finds bonus words on each board using the MIT-licensed an-array-of-english-words dictionary. Its notice is in `public/words-license.txt`.

```sh
npm install --prefix /tmp/wildwords-generator --ignore-scripts an-array-of-english-words@2.0.0
python3 generate.py /tmp/wildwords-generator/node_modules/an-array-of-english-words/index.json
node verify.mjs
```

Generated data is committed. Deploy with `git push dokku main` to the existing strands app.
