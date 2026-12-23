"use strict";
const $ = selector => document.querySelector(selector);
const grid = $("#grid"), dialog = $("dialog"), article = $("article");
const tiles = Array.from({length:48}, (_, index) => {
  const tile = document.createElement("button");
  tile.className = "tile";
  tile.append(document.createElement("span"));
  tile.onclick = event => {
    if (event.detail === 0) tap(index);
  };
  grid.append(tile);
  return tile;
});
const routes = document.createElementNS("http://www.w3.org/2000/svg", "svg");
routes.setAttribute("viewBox","0 0 600 800");
routes.setAttribute("aria-hidden","true");
grid.append(routes);

let puzzles, number, puzzle, answers, state;
let selection = [], gesture, timeout, winTimer;
const key = n => "wildwords-v1-" + n;
const memory = {};
const lastPuzzle = "wildwords-v1-last";
function read(n) {
  try { return JSON.parse(localStorage.getItem(key(n))) || memory[n]; }
  catch { return memory[n]; }
}
function save() {
  memory[number] = state;
  try { localStorage.setItem(key(number), JSON.stringify(state)); } catch {}
}
const word = path => path.map(p => puzzle.board[p]).join("");
const complete = () => state.found.length === answers.length;
const owner = p => state.found.find(n => puzzle.paths[n].includes(p));
const pretty = s => s[0].toUpperCase()+s.slice(1);
const adjacent = (a,b) => Math.max(Math.abs(a%6-b%6),Math.abs(Math.floor(a/6)-Math.floor(b/6))) === 1;
const end = () => selection.at(-1);

function load(n) {
  document.querySelectorAll("main button").forEach(b=>b.disabled=false);
  dialog.close();
  clearTimeout(winTimer);
  number = n;
  try { localStorage.setItem(lastPuzzle, String(n)); } catch {}
  puzzle = puzzles[n];
  answers = puzzle.paths.map(word);
  state = read(n) || {found:[], bonus:[], energy:3, hint:null, used:0, moves:[]};
  selection = [];
  gesture = null;
  silence();
  $("#label").textContent = `Puzzle ${n+1} of ${puzzles.length}`;
  $("#clue").textContent = puzzle.clue;
  tiles.forEach((tile,i) => tile.firstChild.textContent = puzzle.board[i].toUpperCase());
  paint();
}
function paint() {
  const active = selection.length > 0;
  const hint = puzzle.paths[state.hint] || [];
  tiles.forEach((tile,i) => {
    const n = owner(i);
    const selected = selection.includes(i);
    tile.className = "tile" + (selected ? " active" : n !== undefined ? " solved" :
      hint.includes(i) ? " hinted" + (hint[0] === i ? " first" : "") : "");
    tile.style.setProperty("--paint",selected ? "var(--green)" : n === 0 ? "var(--gold)" : "var(--mint)");
    tile.setAttribute("aria-pressed",selected);
    tile.setAttribute("aria-label",puzzle.board[i].toUpperCase() + (n !== undefined ? ", found" :
      hint[0]===i ? ", hint start" : hint.includes(i) ? ", hint" : ""));
  });
  routes.replaceChildren();
  function line(path, color) {
    const route = document.createElementNS(routes.namespaceURI,"polyline");
    route.setAttribute("points",path.map(i => (i%6*100+50)+","+(Math.floor(i/6)*100+50)).join(" "));
    route.setAttribute("style","fill:none;stroke:var(--"+color+");stroke-width:34;stroke-linejoin:round");
    routes.append(route);
  }
  state.found.forEach(n => line(puzzle.paths[n], n === 0 ? "gold" : "mint"));
  if (active) line(selection,"green");
  $("#entry").hidden = !active;
  $("#entry").textContent = word(selection).toUpperCase();
  $("#entry").style.fontSize = selection.length>16 ? "12px" : "20px";
  $("#progress").innerHTML = '<strong>'+state.found.length+' of '+answers.length+'</strong> words found';
  $("#meter").innerHTML = answers.map((_,i) => '<b class="'+(i===0?"trail ":"")+(state.found.includes(i)?"done":"")+'"></b>').join("");
  $("#entry").setAttribute("aria-live","polite");
  $("#hint").hidden = $("#words").hidden = active;
  $("#submit").hidden = $("#clear").hidden = !active;
  $("#hint span").textContent = complete() ? "Results" : "Hint";
  $("#hint i").innerHTML = complete() ? "" : [1,2,3].map(n => '<b class="'+(state.energy>=n?"filled":"")+'"></b>').join("");
}
function silence() {
  clearTimeout(timeout);
  $("#message").hidden = true;
}
function say(text) {
  silence();
  $("#message").textContent = text;
  $("#message").hidden = false;
  timeout = setTimeout(silence,2100);
}
function reset() {
  selection = [];
  gesture = null;
  silence();
  paint();
}
function submit() {
  if (!selection.length) return;
  const guess = word(selection);
  const n = answers.indexOf(guess);
  let feedback;
  if (n !== -1 && puzzle.paths[n].some((tile, i) => tile !== selection[i])) {
    feedback = "Right word! Try another path.";
  } else if (n !== -1 && !state.found.includes(n)) {
    state.found.push(n);
    state.moves.push(n===0?"🟨":"🟩");
    if (state.hint === n) state.hint = null;
    feedback = (n===0 ? "Trail word! " : "Found! ") + pretty(guess);
  } else if (n !== -1 || state.bonus.includes(guess)) {
    feedback = "Already found";
  } else if (guess.length<4) {
    feedback = "Bonus words need 4+ letters";
  } else if (puzzle.bonus.includes(guess)) {
    state.bonus.push(guess);
    state.energy++;
    feedback = pretty(guess) + (state.energy%3===0 ? " · Hint earned!" : " · Bonus word!");
  } else {
    feedback = "Word not recognised";
  }
  save();
  reset();
  say(feedback);
  if (complete()) winTimer = setTimeout(results,650);
}
function extend(i) {
  if (i===end() || owner(i)!==undefined) return;
  if (selection.at(-2)===i) selection.pop();
  else if (!selection.includes(i) && (!selection.length || adjacent(end(),i))) selection.push(i);
  else return;
  silence();
  paint();
}
function tap(i) {
  const n = owner(i);
  if (n!==undefined) return say(pretty(answers[n]));
  if (i===end()) return submit();
  if (selection.length && !adjacent(end(),i)) selection=[];
  extend(i);
}
function hit(event, strict) {
  const rect = grid.getBoundingClientRect();
  const x = (event.clientX-rect.left)*6/rect.width;
  const y = (event.clientY-rect.top)*8/rect.height;
  if (x<0 || x>=6 || y<0 || y>=8) return -1;
  if (strict && Math.hypot(x%1-.5,y%1-.5)>.43) return -1;
  return Math.floor(y)*6+Math.floor(x);
}
grid.onpointerdown = e => {
  if (!puzzle || gesture || !e.isPrimary || e.button!==0) return;
  const i = hit(e,false);
  if (i<0) return;
  grid.setPointerCapture(e.pointerId);
  gesture = {id:e.pointerId,start:i,previous:selection.slice(),drag:false,repeat:i===end()};
  if (!gesture.repeat && owner(i)===undefined) tap(i);
};
grid.onpointermove = e => {
  if (gesture?.id!==e.pointerId || owner(gesture.start)!==undefined) return;
  const i=hit(e,true);
  if (i<0 || i===end()) return;
  const before = selection.length;
  extend(i);
  if (selection.length!==before) gesture.drag=true;
};
grid.onpointerup = e => {
  if (gesture?.id!==e.pointerId) return;
  grid.onpointermove(e);
  const {start,drag,repeat} = gesture;
  gesture=null;
  if (owner(start)!==undefined) say(pretty(answers[owner(start)]));
  else if (drag || repeat) submit();
};
grid.onpointercancel = e => {
  if (gesture?.id!==e.pointerId) return;
  selection=gesture.previous;
  gesture=null;
  paint();
};
$("#submit").onclick = submit;
$("#clear").onclick = reset;
document.onkeydown = event => {
  if (!puzzle || dialog.open) return;
  if (event.key==="Escape") reset();
  if (event.key==="Backspace") {selection.pop();paint();}
  if (event.key==="Enter" && selection.length && !event.target.closest("button")) submit();
};

function modal(title,html) {
  clearTimeout(winTimer);
  article.innerHTML = "<h3>"+title+"</h3>"+html;
  dialog.showModal();
  dialog.scrollTop=0;
}
$("#close").onclick = () => dialog.close();
dialog.onclick = e => {
  const rect = dialog.getBoundingClientRect();
  if (e.target===dialog && (e.clientX<rect.left || e.clientX>rect.right ||
      e.clientY<rect.top || e.clientY>rect.bottom)) dialog.close();
};
$("#rules").onclick = () => {
  modal("How to play",`
    <p>Play at your own pace. Use the arrows to switch puzzles and pick up where you left off.</p>
    <p>Find words linked by the clue above the board. Together they use every letter once.</p>
    <p><b>Drag</b> through neighbouring letters in any direction, including diagonally. Lift to submit.</p>
    <p>Or <b>tap</b> letters, then tap the last one again or press Submit. Go back one tile to undo.</p>
    <p>The golden <b>trail word</b> connects two opposite edges and describes the theme.</p>
    <p>Start with one hint. Every three new bonus words of four or more letters earn another. A hint outlines a word and marks its first letter.</p>
    <button class="primary" id="play">Play</button>
    <button id="reveal">Reveal a word</button>`);
  $("#play").onclick = () => dialog.close();
  $("#reveal").onclick = () => {
    if (complete()) return results();
    const n = state.hint ?? nextHint();
    modal("Reveal a word?",'<p>This will solve one word and count as a hint.</p><button class="primary" id="yes">Reveal</button>');
    $("#yes").onclick = () => {
      dialog.close();
      state.used++; state.moves.push("💡");
      selection=puzzle.paths[n].slice();
      submit();
    };
  };
};
function nextHint() {
  return answers.map((_,i)=>(i+1)%answers.length).find(n=>!state.found.includes(n));
}
$("#hint").onclick = () => {
  if (complete()) return results();
  if (state.hint!==null) return say("Start on the tile with the green rim");
  if (state.energy<3) return say("Find "+(3-state.energy)+" more bonus "+(state.energy===2?"word":"words")+" for a hint");
  state.energy-=3;
  state.used++;
  state.moves.push("💡");
  state.hint=nextHint();
  save();
  paint();
  say("Follow the outlined letters");
};
$("#words").onclick = () => {
  const chips = state.found.map(n=>'<span class="chip '+(n===0?"gold":"")+'">'+pretty(answers[n])+'</span>');
  const extras = state.bonus.map(w=>'<span class="chip bonus">'+pretty(w)+'</span>');
  modal("My words",'<p><b>Theme words · '+chips.length+' of '+answers.length+'</b></p>'+
    (chips.join("") || "Find words that fit the clue.")+'<p><b>Bonus words · '+extras.length+'</b></p>'+
    (extras.join("") || "Find other words with at least four letters to earn hints.")+
    '<p>Hints available · '+Math.floor(state.energy/3)+'</p>');
};
const solved = n => read(n)?.found.length===puzzles[n].paths.length;
function nextPuzzle() {
  for (let offset=1; offset<puzzles.length; offset++) {
    const n = (number+offset)%puzzles.length;
    if (!solved(n)) return n;
  }
}
$("#switch").onclick = () => {
  if (!puzzle) return;
  const next = nextPuzzle();
  modal("Switch puzzle",`
    <p>Gold marks your current puzzle. Green marks completed puzzles.</p>
    <div class="choices"></div>
    ${next===undefined ? "" : '<button class="primary" id="next">Next puzzle</button>'}`);
  puzzles.forEach((p,n) => {
    const b = document.createElement("button");
    const done = solved(n);
    b.textContent = n+1;
    b.classList.toggle("played",done);
    if (n===number) b.setAttribute("aria-current","true");
    b.title = p.clue;
    b.setAttribute("aria-label",`Puzzle ${n+1}, ${p.clue}${done?", complete":""}`);
    b.onclick = () => n===number ? dialog.close() : load(n);
    $(".choices").append(b);
  });
  const list = $(".choices");
  const current = list.querySelector("[aria-current]");
  list.scrollTop = current.offsetTop - (list.clientHeight - current.offsetHeight) / 2;
  if ($("#next")) $("#next").onclick=()=>load(next);
};
$("#record").onclick = () => {
  if (!puzzle) return;
  const games = puzzles.map((_,n)=>read(n)).filter(Boolean);
  modal("Your statistics",`<p><b>${puzzles.filter((_,n)=>solved(n)).length} of ${puzzles.length}</b> puzzles complete</p>
    <p><b>${games.reduce((s,g)=>s+g.found.length,0)}</b> theme words found</p>
    <p><b>${games.reduce((s,g)=>s+g.bonus.length,0)}</b> bonus words found</p>
    <p><b>${games.reduce((s,g)=>s+g.used,0)}</b> hints used</p>
    <small>Progress is saved in this browser.</small>`);
};
function results() {
  const score = "Wildwords #"+(number+1)+" · "+puzzle.clue+"\n"+state.moves.join("")+
    "\n"+state.used+" hints · "+state.bonus.length+" bonus words";
  const next = nextPuzzle();
  modal("Puzzle complete!",'<div class="share"></div>'+
      (next===undefined?'<p>You’ve completed every puzzle!</p>':'<button class="primary" id="next">Next puzzle</button>')+
      '<button id="share">Share results</button>');
  $(".share").textContent=score;
  $("#share").onclick=async()=>{
    const text=score+"\n"+location.origin;
    try {
      if(navigator.share) await navigator.share({text});
      else {await navigator.clipboard.writeText(text);$("#share").textContent="Copied!";}
    } catch(e) {if(e.name!=="AbortError") $(".share").textContent=text;}
  };
  if ($("#next")) $("#next").onclick=()=>load(next);
}
document.querySelectorAll("main button").forEach(b=>b.disabled=true);
fetch("puzzles.json").then(r=>r.json()).then(data=>{
  puzzles=data;
  let last = 0;
  try { last = Number(localStorage.getItem(lastPuzzle)); } catch {}
  load(Number.isInteger(last) && puzzles[last] ? last : 0);
}).catch(()=>{
  $("#clue").textContent="Unable to load";
  $("#progress").textContent="Reconnect and refresh to play.";
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
