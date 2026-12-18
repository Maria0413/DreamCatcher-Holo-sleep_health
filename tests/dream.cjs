// Browser integration with invented dreams in a disposable offline context.
const { chromium } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs"),
  { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1200, height: 950 } });
    const err = [];
    page.on("pageerror", (error) => {
      console.error(error);
      err.push(error.message);
    });
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) err.push(r.url());
    });
    page.on("dialog", (d) => d.accept());
    page.setDefaultTimeout(4500);
    const snap = async (name, region) => {
      if (!process.env.CAPTURE) return;
      const opt = { path: path.join(process.env.CAPTURE, name + ".png") };
      if (region) await page.locator(region).screenshot(opt);
      else await page.screenshot({ ...opt, fullPage: true });
    };
    const fill = (id, value) => page.fill("#d" + id, value);
    const press = (id) => page.click("#d" + id);
    const tab = (i) => page.click('[data-angle="' + i + '"]');
    const url = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
    const pass = "test-synthetic-only";
    await page.goto(url + "#zh-dream");
    await page.waitForSelector("#dBody");
    await snap("dream-start");
    await press("Read");
    assert.match(await page.innerText("#dNotice"), /画面/);
    const attack = '<img src=x onerror="window.attacked=true">';
    await fill("Title", "海边的车站");
    await fill("Body", "站台一直延伸到海里，我赶不上末班车。远远看见一只纸船。");
    await fill("Cue", "末班车");
    await page.selectOption("#dEmotion", "afraid");
    await page.selectOption("#dStress", "0");
    await press("Read");
    assert.match(await page.innerText("#dReading"), /周公解梦/);
    await page.click(".d-alt summary");
    assert.match(await page.innerText(".d-alt"), /水与海/);
    await fill("Note", "也许我想在这里多待一会。");
    await tab(1);
    await fill("Association", "小时候的蓝色风筝");
    await tab(2);
    const next = await page.innerText(".d-prose p");
    await fill("Continuation", "我坐着纸船去了小岛。");
    await press("Next");
    assert.notEqual(next, await page.innerText(".d-prose p"));
    assert.equal(await page.inputValue("#dContinuation"), "我坐着纸船去了小岛。");
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    await press("Keep");
    await fill("Pass", pass);
    await fill("Again", pass);
    await page.click("#dpOK");
    await page.waitForSelector(".d-row");
    assert.equal(await page.evaluate(() => localStorage.length), 1);
    assert.doesNotMatch(
      await page.evaluate(() => JSON.stringify(localStorage)),
      /纸船|风筝|test-synthetic-only/,
    );
    await page.reload();
    await fill("Pass", "wrong");
    await press("Unlock");
    await page.waitForSelector("#dNotice.d-error");
    assert.doesNotMatch(await page.innerText("body"), /风筝/);
    await fill("Pass", pass);
    await press("Unlock");
    await page.click(".d-row");
    assert.match(await page.inputValue("#dNote"), /多待/);
    await tab(1);
    assert.match(await page.inputValue("#dAssociation"), /风筝/);
    await tab(2);
    assert.match(await page.inputValue("#dContinuation"), /纸船/);
    await press("New");
    await fill("Body", "我在同一座车站等末班车，却发现站台上只有一只猫。");
    await fill("Cue", "末班车");
    await press("Read");
    await page.click("#dRelated summary");
    assert.match(await page.innerText("#dRelated"), /蓝色风筝/);
    await snap("dream-read", "#dBook");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(180);
    await snap("dream-mobile-book", "#dBook");
    await page.setViewportSize({ width: 1200, height: 950 });
    await fill("Title", attack);
    await fill("Cue", attack);
    await press("Read");
    await press("Save");
    await page.waitForFunction(() => document.querySelectorAll(".d-row").length === 2);
    await fill("Search", "风筝");
    assert.equal(await page.locator(".d-row").count(), 1);
    await page.click(".d-row");
    await fill("Title", "更新标题");
    await press("Save");
    await page.waitForFunction(() =>
      document.querySelector("#dResults").textContent.includes("更新标题"),
    );
    await page.click("#dStorage summary");
    const [dl] = await Promise.all([page.waitForEvent("download"), press("Export")]);
    const backup = fs.readFileSync(await dl.path());
    assert.ok(JSON.parse(backup).ciphertext);
    assert.doesNotMatch(String(backup), /风筝/);
    await press("Lock");
    await page.waitForSelector("#dPass");
    assert.equal(await page.locator("#dBody").count(), 0);
    await fill("Pass", pass);
    await press("Unlock");
    await page.click(".d-row");
    await press("Delete");
    await page.waitForFunction(() => document.querySelectorAll(".d-row").length === 1);
    await page.click("#dStorage summary");
    await press("Erase");
    await page.waitForFunction(() => localStorage.length === 0);
    const importJSON = async (buffer) =>
      page.setInputFiles("#dFile", { name: "example.json", mimeType: "application/json", buffer });
    await page.click("#dStorage summary");
    await importJSON(backup);
    await fill("Pass", pass);
    await page.click("#dpOK");
    await page.waitForFunction(() => document.querySelectorAll(".d-row").length === 2);
    await importJSON(backup);
    await fill("Pass", pass);
    await page.click("#dpOK");
    await page.waitForFunction(() => document.querySelector("#dStatus").textContent.includes("没有新"));
    await press("Erase");
    await page.waitForFunction(() => localStorage.length === 0);
    const fixture = await page.evaluate(() =>
      Array.from({ length: 14 }, (_, i) => ({
        id: "demo-" + i,
        date: dayAt(localDay(), -i),
        title: [
          "海上灯塔",
          "老房子的猫",
          "白色的帆",
          "午睡的猫",
          "回到港口",
          "小猫回来了",
          "月光下的船",
        ][i % 7],
        body: i % 2 ? "猫把爪子放在窗台上，晒着太阳。" : "我在海边，看见一艘帆船。",
        cue: i % 2 ? "猫" : "帆船",
        emotion: i % 2 ? "happy" : "confused",
        stress: [9, 3, 8, 4, 8, 3, 7, 1, 2, 3, 1, 2, 3, 2][i],
        association: "",
        note: "",
        continuation: "",
        variant: 0,
      })),
    );
    await importJSON(Buffer.from(JSON.stringify({ format: "DreamCatcher/1", entries: fixture })));
    await page.click("#dpPlain");
    await page.waitForSelector(".d-row");
    await page.click('[data-period="7"]');
    assert.match(await page.innerText("#dReview"), /高 4.0 分/);
    assert.match(await page.innerText(".d-compare"), /8.0/);
    await snap("dream-trend", "#dReview");
    await page.click(".d-tag");
    assert.equal(await page.locator(".d-row").count(), 4);
    await press("All");
    await page.click(".d-row");
    await fill("Note", "draft-test");
    await page.click("#dreamMode");
    for (const w of [1200, 850, 750, 390, 320]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(200);
      for (const code of ["zh", "ko", "en"]) {
        await page.selectOption("#lang", code);
        await page.waitForFunction((c) => document.documentElement.lang.startsWith(c), code);
        assert.equal(await page.inputValue("#dNote"), "draft-test");
        assert.ok(page.url().endsWith("#" + code + "-dream"));
        assert.equal(
          await page.evaluate(() => document.body.scrollWidth > innerWidth),
          false,
          "page overflow " + w + code,
        );
        if (w === 390 || (w === 750 && code === "zh")) await snap("dream-" + w + code);
      }
    }
    await page.click("#myMode");
    await page.waitForSelector("#night");
    await page.click("#dreamMode");
    await page.waitForSelector("#dNote");
    assert.equal(await page.inputValue("#dNote"), "draft-test");
    assert.equal(await page.evaluate(() => !!window.attacked), false);
    assert.deepEqual(err, []);
    console.log(
      "Dreams passed: journal, encryption, reload, save, recall, variants, search, edit, delete, restore, daily trends, filters, locales, XSS, offline.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
