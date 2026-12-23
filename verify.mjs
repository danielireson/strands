import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const puzzles = JSON.parse(readFileSync("public/puzzles.json"));
const themes = readFileSync("themes.txt","utf8").trim().split("\n");
assert.equal(puzzles.length,themes.length);
assert.equal(new Set(puzzles.map(p=>p.clue)).size,puzzles.length);
assert.equal(new Set(puzzles.map(p=>p.board)).size,puzzles.length);
const x=i=>i%6, y=i=>Math.floor(i/6);
const adjacent=(i,j)=>Math.max(Math.abs(x(i)-x(j)),Math.abs(y(i)-y(j)))===1;
const spans=(a,max)=>a.includes(0)&&a.includes(max);
for (const [n,{clue,board,paths,bonus}] of puzzles.entries()) {
  assert.equal(board.length,48);
  assert.deepEqual(paths.flat().sort((a,b)=>a-b),Array.from({length:48},(_,i)=>i));
  const words = paths.map((path,index)=>{
    assert.equal(spans(path.map(x),5)||spans(path.map(y),7),index===0,clue);
    for (let j=1;j<path.length;j++) assert(adjacent(path[j-1],path[j]),clue);
    return path.map(i=>board[i]).join("");
  });
  assert.equal(themes[n],clue+"|"+words.join(" "));
  assert.equal(new Set(words).size,words.length);
  assert(bonus.length>3 && bonus.every(w=>w.length>=4 && /^[a-z]+$/.test(w)));
}
console.log("Verified all "+puzzles.length+" puzzles.");
