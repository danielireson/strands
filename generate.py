"""Run python3 generate.py path/to/an-array-of-english-words/index.json"""
import json, random, sys
from pathlib import Path

random.seed(174)
dictionary = {w for w in json.load(open(sys.argv[1])) if len(w) >= 4}
prefixes = {w[:i] for w in dictionary for i in range(1,len(w))}
x = lambda p:p%6
y = lambda p:p//6
near = [[q for q in range(48) if max(abs(x(p)-x(q)),abs(y(p)-y(q)))==1] for p in range(48)]

def bonus(board):
    found=set()
    def walk(path,s):
        if s in dictionary: found.add(s)
        if s in prefixes:
            for p in near[path[-1]]:
                if p not in path: walk(path+[p],s+board[p])
    for p,c in enumerate(board): walk([p],c)
    return sorted(found)

def layout(words):
    path = [6*j+(5-i if j%2 else i) for j in range(8) for i in range(6)]
    best=None
    for attempt in range(18000):
        if random.random()<.5: path.reverse()
        p=path[-1]
        q=random.choice(near[p])
        if abs(p-q) in (5,7) and abs(path.index(6*y(p)+x(q))-path.index(6*y(q)+x(p)))==1: continue
        k=path.index(q)+1
        path[k:]=path[k:][::-1]
        if attempt<100: continue
        order=list(range(1,len(words)))
        random.shuffle(order)
        order.insert(random.randrange(2,len(order)-1),0)
        paths=[None]*len(words)
        i=0
        for j in order:
            end=i+len(words[j])
            paths[j]=path[i:end]
            i=end
        def spans(a):
            return (0 in map(x,a) and 5 in map(x,a)) or (0 in map(y,a) and 7 in map(y,a))
        if not spans(paths[0]) or any(map(spans,paths[1:])): continue
        score=sum(sum(q in near[p] for p in a for q in a) for a in paths)
        if {x(paths[0][0]),x(paths[0][-1])}=={0,5} or {y(paths[0][0]),y(paths[0][-1])}=={0,7}: score+=30
        if not best or score>best[0]: best=score,paths
    return best[1]

puzzles=[]
for line in Path('themes.txt').read_text().splitlines():
    clue,answers=line.split('|')
    words=answers.split()
    assert sum(map(len,words))==48 and len(set(words))==len(words),clue
    paths=layout(words)
    board=['']*48
    for word,path in zip(words,paths):
        for c,p in zip(word,path): board[p]=c
    puzzles.append(dict(clue=clue,board=''.join(board),paths=paths,bonus=bonus(board)))
Path('public/puzzles.json').write_text(json.dumps(puzzles,separators=(',',':')))
