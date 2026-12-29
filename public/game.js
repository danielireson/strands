import {
  COLUMNS,
  ROWS,
  SIZE,
  HINT_COST,
  adjacent,
  extendPath,
  wordAt,
  capitalise,
  complete,
  nextHint,
  recordHint,
  useHint,
  submitWord,
  nextPuzzle,
  column,
  row,
} from "./puzzle.js";
import { progress, lastPuzzle, save } from "./storage.js";

const $ = (selector) => document.querySelector(selector);
const grid = $("#grid"),
  dialog = $("dialog"),
  article = $("article");
const tiles = Array.from({ length: SIZE }, (_, index) => {
  const tile = document.createElement("button");
  tile.className = "tile";
  tile.append(document.createElement("span"));
  tile.onclick = (event) => {
    if (event.detail === 0) tap(index);
  };
  grid.append(tile);
  return tile;
});
const routes = document.createElementNS("http://www.w3.org/2000/svg", "svg");
routes.setAttribute("viewBox", `0 0 ${COLUMNS * 100} ${ROWS * 100}`);
routes.setAttribute("aria-hidden", "true");
grid.append(routes);

let puzzles, puzzleIndex, puzzle, answers, state;
let selection = [],
  gesture,
  timeout,
  winTimer;
const owner = (tile) =>
  state.found.find((index) => puzzle.paths[index].includes(tile));
const end = () => selection.at(-1);

function load(index) {
  document
    .querySelectorAll("main button")
    .forEach((button) => (button.disabled = false));
  dialog.close();
  clearTimeout(winTimer);
  puzzleIndex = index;
  save("last", index);
  puzzle = puzzles[index];
  answers = puzzle.paths.map((path) => wordAt(puzzle.board, path));
  state = progress(index, puzzle);
  selection = [];
  gesture = null;
  silence();
  $("#label").textContent = `Puzzle ${index + 1} of ${puzzles.length}`;
  $("#clue").textContent = puzzle.clue;
  tiles.forEach(
    (tile, tileIndex) =>
      (tile.firstChild.textContent = puzzle.board[tileIndex].toUpperCase()),
  );
  paint();
}

function paint() {
  const active = selection.length > 0;
  const hint = puzzle.paths[state.hint] || [];
  tiles.forEach((tile, tileIndex) => {
    const index = owner(tileIndex);
    const selected = selection.includes(tileIndex);
    const solved = index !== undefined;
    const hinted = hint.includes(tileIndex);
    const first = hint[0] === tileIndex;
    tile.classList.toggle("active", selected);
    tile.classList.toggle("solved", solved);
    tile.classList.toggle("hinted", hinted && !selected);
    tile.classList.toggle("first", first && !selected);
    const color = selected ? "green" : index === 0 ? "gold" : "mint";
    tile.style.setProperty("--paint", `var(--${color})`);
    tile.setAttribute("aria-pressed", selected);
    let label = puzzle.board[tileIndex].toUpperCase();
    if (solved) label += ", found";
    else if (hinted) label += first ? ", hint start" : ", hint";
    tile.setAttribute("aria-label", label);
  });
  routes.replaceChildren();
  function drawPath(path, color) {
    const route = document.createElementNS(routes.namespaceURI, "polyline");
    route.setAttribute(
      "points",
      path
        .map(
          (tileIndex) =>
            column(tileIndex) * 100 + 50 + "," + (row(tileIndex) * 100 + 50),
        )
        .join(" "),
    );
    route.setAttribute(
      "style",
      "fill:none;stroke:var(--" +
        color +
        ");stroke-width:34;stroke-linejoin:round",
    );
    routes.append(route);
  }
  state.found.forEach((index) =>
    drawPath(puzzle.paths[index], index === 0 ? "gold" : "mint"),
  );
  if (active) drawPath(selection, "green");
  $("#entry").hidden = !active;
  $("#entry").textContent = wordAt(puzzle.board, selection).toUpperCase();
  $("#entry").style.fontSize = selection.length > 16 ? "12px" : "20px";
  $("#progress").innerHTML =
    `<strong>${state.found.length} of ${answers.length}</strong> words found`;
  $("#meter").replaceChildren(
    ...answers.map((_, index) => {
      const dot = document.createElement("b");
      dot.classList.toggle("trail", index === 0);
      dot.classList.toggle("done", state.found.includes(index));
      return dot;
    }),
  );
  $("#hint").hidden = $("#words").hidden = active;
  $("#submit").hidden = $("#clear").hidden = !active;
  const finished = complete(puzzle, state);
  $("#hint span").textContent = finished ? "Results" : "Hint";
  $("#hint i").replaceChildren(
    ...Array.from({ length: finished ? 0 : HINT_COST }, (_, index) => {
      const dot = document.createElement("b");
      dot.classList.toggle("filled", state.energy > index);
      return dot;
    }),
  );
}

function silence() {
  clearTimeout(timeout);
  $("#message").hidden = true;
}

function say(text) {
  silence();
  $("#message").textContent = text;
  $("#message").hidden = false;
  timeout = setTimeout(silence, 2100);
}

function reset() {
  selection = [];
  gesture = null;
  silence();
  paint();
}

function submit() {
  if (!selection.length) return;
  const feedback = submitWord(puzzle, state, selection);
  save(puzzleIndex, state);
  reset();
  say(feedback);
  if (complete(puzzle, state)) winTimer = setTimeout(results, 650);
}

function extend(tileIndex) {
  if (owner(tileIndex) !== undefined) return;
  const path = extendPath(selection, tileIndex);
  if (path === selection) return;
  selection = path;
  silence();
  paint();
}

function tap(tileIndex) {
  const index = owner(tileIndex);
  if (index !== undefined) return say(capitalise(answers[index]));
  if (tileIndex === end()) return submit();
  if (selection.length && !adjacent(end(), tileIndex)) selection = [];
  extend(tileIndex);
}

function hit(event, strict) {
  const rect = grid.getBoundingClientRect();
  const x = ((event.clientX - rect.left) * COLUMNS) / rect.width;
  const y = ((event.clientY - rect.top) * ROWS) / rect.height;
  if (x < 0 || x >= COLUMNS || y < 0 || y >= ROWS) return -1;
  // During a drag, ignore tiles grazed near their corners.
  if (strict && Math.hypot((x % 1) - 0.5, (y % 1) - 0.5) > 0.43) return -1;
  return Math.floor(y) * COLUMNS + Math.floor(x);
}

grid.onpointerdown = (event) => {
  if (!puzzle || gesture || !event.isPrimary || event.button !== 0) return;
  const tileIndex = hit(event, false);
  if (tileIndex < 0) return;
  grid.setPointerCapture(event.pointerId);
  gesture = {
    id: event.pointerId,
    start: tileIndex,
    previous: selection.slice(),
    drag: false,
    repeat: tileIndex === end(),
  };
  if (!gesture.repeat && owner(tileIndex) === undefined) tap(tileIndex);
};

grid.onpointermove = (event) => {
  if (gesture?.id !== event.pointerId || owner(gesture.start) !== undefined)
    return;
  const tileIndex = hit(event, true);
  if (tileIndex < 0 || tileIndex === end()) return;
  const before = selection.length;
  extend(tileIndex);
  if (selection.length !== before) gesture.drag = true;
};

grid.onpointerup = (event) => {
  if (gesture?.id !== event.pointerId) return;
  grid.onpointermove(event);
  const { start, drag, repeat } = gesture;
  gesture = null;
  if (owner(start) !== undefined) say(capitalise(answers[owner(start)]));
  else if (drag || repeat) submit();
};

grid.onpointercancel = (event) => {
  if (gesture?.id !== event.pointerId) return;
  selection = gesture.previous;
  gesture = null;
  paint();
};

$("#submit").onclick = submit;
$("#clear").onclick = reset;
document.onkeydown = (event) => {
  if (!puzzle || dialog.open) return;
  if (event.key === "Escape") reset();
  if (event.key === "Backspace") {
    event.preventDefault();
    selection.pop();
    paint();
  }
  if (
    event.key === "Enter" &&
    selection.length &&
    !event.target.closest("button")
  )
    submit();
};

function modal(title, html) {
  clearTimeout(winTimer);
  article.innerHTML = `<h3 id="dialog-title">${title}</h3>${html}`;
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("#close").onclick = () => dialog.close();
dialog.onclick = (event) => {
  const rect = dialog.getBoundingClientRect();
  if (
    event.target === dialog &&
    (event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom)
  )
    dialog.close();
};

$("#rules").onclick = () => {
  modal(
    "How to play",
    `
    <p>Play at your own pace. Use the arrows to switch puzzles and pick up where you left off.</p>
    <p>Find words linked by the clue above the board. Together they use every letter once.</p>
    <p><b>Drag</b> through neighbouring letters in any direction, including diagonally. Lift to submit.</p>
    <p>Or <b>tap</b> letters, then tap the last one again or press Submit. Go back one tile to undo.</p>
    <p>The golden <b>trail word</b> connects two opposite edges and describes the theme.</p>
    <p>Start with one hint. Every three new bonus words of four or more letters earn another. A hint outlines a word and marks its first letter.</p>
    <button class="primary" id="play">Play</button>
    <button id="reveal">Reveal a word</button>`,
  );
  $("#play").onclick = () => dialog.close();
  $("#reveal").onclick = () => {
    if (complete(puzzle, state)) return results();
    const index = state.hint ?? nextHint(puzzle, state);
    modal(
      "Reveal a word?",
      '<p>This will solve one word and count as a hint.</p><button class="primary" id="yes">Reveal</button>',
    );
    $("#yes").onclick = () => {
      dialog.close();
      recordHint(state);
      selection = puzzle.paths[index].slice();
      submit();
    };
  };
};

$("#hint").onclick = () => {
  if (complete(puzzle, state)) return results();
  const feedback = useHint(puzzle, state);
  save(puzzleIndex, state);
  paint();
  say(feedback);
};

$("#words").onclick = () => {
  const chips = state.found.map(
    (index) =>
      `<span class="chip ${index === 0 ? "gold" : ""}">${capitalise(answers[index])}</span>`,
  );
  const extras = state.bonus.map(
    (word) => `<span class="chip bonus">${capitalise(word)}</span>`,
  );
  modal(
    "My words",
    `
    <p><b>Theme words · ${chips.length} of ${answers.length}</b></p>
    ${chips.join("") || "Find words that fit the clue."}
    <p><b>Bonus words · ${extras.length}</b></p>
    ${extras.join("") || "Find other words with at least four letters to earn hints."}
    <p>Hints available · ${Math.floor(state.energy / HINT_COST)}</p>`,
  );
};

const solved = (index) =>
  complete(puzzles[index], progress(index, puzzles[index]));
$("#switch").onclick = () => {
  if (!puzzle) return;
  const next = nextPuzzle(puzzleIndex, puzzles.length, solved);
  modal(
    "Switch puzzle",
    `
    <p>Gold marks your current puzzle. Green marks completed puzzles.</p>
    <div class="choices"></div>
    ${next === undefined ? "" : '<button class="primary" id="next">Next puzzle</button>'}`,
  );
  const list = $(".choices");
  puzzles.forEach((item, index) => {
    const button = document.createElement("button");
    const done = solved(index);
    button.textContent = index + 1;
    button.classList.toggle("played", done);
    if (index === puzzleIndex) button.setAttribute("aria-current", "true");
    button.title = item.clue;
    button.setAttribute(
      "aria-label",
      `Puzzle ${index + 1}, ${item.clue}${done ? ", complete" : ""}`,
    );
    button.onclick = () =>
      index === puzzleIndex ? dialog.close() : load(index);
    list.append(button);
  });
  const current = list.querySelector("[aria-current]");
  list.scrollTop =
    current.offsetTop - (list.clientHeight - current.offsetHeight) / 2;
  if ($("#next")) $("#next").onclick = () => load(next);
};

$("#record").onclick = () => {
  if (!puzzle) return;
  const games = puzzles.map((item, index) => progress(index, item));
  modal(
    "Your statistics",
    `<p><b>${games.filter((game, index) => complete(puzzles[index], game)).length} of ${puzzles.length}</b> puzzles complete</p>
    <p><b>${games.reduce((total, game) => total + game.found.length, 0)}</b> theme words found</p>
    <p><b>${games.reduce((total, game) => total + game.bonus.length, 0)}</b> bonus words found</p>
    <p><b>${games.reduce((total, game) => total + game.used, 0)}</b> hints used</p>
    <small>Progress is saved in this browser.</small>`,
  );
};

function results() {
  const score = [
    `Strands #${puzzleIndex + 1} · ${puzzle.clue}`,
    state.moves.join(""),
    `${state.used} hints · ${state.bonus.length} bonus words`,
  ].join("\n");
  const next = nextPuzzle(puzzleIndex, puzzles.length, solved);
  modal(
    "Puzzle complete!",
    '<div class="share"></div>' +
      (next === undefined
        ? "<p>You’ve completed every puzzle!</p>"
        : '<button class="primary" id="next">Next puzzle</button>') +
      '<button id="share">Share results</button>',
  );
  $(".share").textContent = score;
  $("#share").onclick = async () => {
    const text = score + "\n" + location.origin;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        $("#share").textContent = "Copied!";
      }
    } catch (event) {
      if (event.name !== "AbortError") $(".share").textContent = text;
    }
  };
  if ($("#next")) $("#next").onclick = () => load(next);
}

document
  .querySelectorAll("main button")
  .forEach((button) => (button.disabled = true));

fetch("puzzles.json")
  .then((response) => {
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  })
  .then((data) => {
    puzzles = data;
    load(lastPuzzle(puzzles.length));
  })
  .catch(() => {
    $("#clue").textContent = "Unable to load";
    $("#progress").textContent = "Reconnect and refresh to play.";
  });

if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("sw.js").catch(() => {});
