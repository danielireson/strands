// Run with playwright-core on NODE_PATH and Chrome installed.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const path = require("node:path");

(async () => {
  const browser = await chromium.launch({ channel:"chrome", args:["--disable-gpu"] });
  try {
    const page = await browser.newPage({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true, serviceWorkers:"block" });
    page.setDefaultTimeout(25000);
    if (!process.argv[2]) {
      await page.route("https://game.test/**", route => {
        const file = new URL(route.request().url()).pathname.slice(1) || "index.html";
        return route.fulfill({path:path.join(__dirname,"public",file)});
      });
    }
    await page.goto(process.argv[2] || "https://game.test/");
    await page.getByRole("button",{name:"Switch puzzle"}).tap();
    const choices = page.locator(".choices button");
    assert.equal(await choices.count(),250);
    const rows = await choices.evaluateAll(nodes=>nodes.map(b=>b.offsetTop));
    assert.equal(new Set(rows).size,50);
    assert.equal(await page.textContent(".choices [aria-current]"),"1");
    await choices.nth(99).tap();
    await page.tap("#switch");
    await page.tap("#next");
    assert.equal(await page.textContent("#label"),"Puzzle 101 of 250");
    await page.tap("#switch");
    await choices.last().tap();
    assert.equal(await page.textContent("#label"),"Puzzle 250 of 250");
    await page.tap("#switch");
    assert(await choices.last().evaluate(b=>{
      const box=b.getBoundingClientRect(), list=b.parentElement.getBoundingClientRect();
      return box.top>=list.top && box.bottom<=list.bottom;
    }));
    await page.tap("#next");
    assert.equal(await page.textContent("#label"),"Puzzle 1 of 250");
    await page.tap("#switch");
    await choices.nth(1).tap();
    const tiles = page.locator(".tile");
    const correct = [41,47,46,45,40,33,32,39,38,44];
    const wrong = [...correct.slice(0,-1),37]; // E from DUNE
    const letters = await tiles.allTextContents();
    for (const route of [wrong,correct]) {
      assert.equal(route.map(i=>letters[i]).join(""),"SANDCASTLE");
    }
    for (const i of [...wrong,37]) await tiles.nth(i).tap();
    assert.equal(await page.locator(".solved").count(),0,"Wrong E accepted by tap");
    async function drag(route) {
      for (const [j,i] of route.entries()) {
        const box = await tiles.nth(i).boundingBox();
        await page.mouse.move(box.x+box.width/2,box.y+box.height/2,{steps:j?5:1});
        if (!j) await page.mouse.down();
      }
      await page.mouse.up();
    }
    await drag(wrong);
    assert.equal(await page.locator(".solved").count(),0,"Wrong E accepted by drag");
    assert.match(await page.textContent("#message"),/path/i);
    await drag(correct);
    assert.equal(await page.locator(".solved").count(),10);
    for (const i of [43,42,36,37,37]) await tiles.nth(i).tap();
    assert.equal(await page.locator(".solved").count(),14);
    await page.reload();
    await page.waitForSelector(".solved");
    assert.equal(await page.textContent("#label"),"Puzzle 2 of 250");
    assert.equal(await page.locator(".solved").count(),14);
    console.log("Passed switching, wraparound and resume");
    console.log("Passed wrong and correct paths by tap and drag");
  } finally { await browser.close(); }
})();
