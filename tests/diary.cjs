// Run in headless Chrome with synthetic records only. No fixture is sent over the network.
const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  path = require("node:path"),
  fs = require("node:fs/promises");
const { pathToFileURL } = require("node:url");
const { zip, sample } = require("./apple.cjs");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, offline: true });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") console.log(msg.text());
    });
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    page.on("dialog", (d) => d.accept());
    const shot = async (name) => {
      if (process.env.CAPTURE)
        await page.screenshot({
          path: path.resolve(process.env.CAPTURE, name + ".png"),
          fullPage: true,
        });
    };
    const pick = async (name, body) => {
      await page.setInputFiles("#pick", {
        name,
        mimeType: "application/octet-stream",
        buffer: Buffer.from(body),
      });
    };
    const url = pathToFileURL(path.resolve(__dirname, "../index.html")).href;
    await page.goto(url + "#zh-my");
    await shot("entry");
    await pick("导出.zip", await zip(sample).arrayBuffer());
    await page.waitForSelector("#device");
    assert.ok(await page.isDisabled("#confirmImport"));
    await page.selectOption("#device", { label: "Watch (1)" });
    await page.click("#confirmImport");
    assert.match(await page.innerText("#report"), /9 小时 00 分/);
    await pick("export.xml", sample);
    await page.waitForSelector("#device");
    await page.selectOption("#device", { label: "손목 & 手表 (1)" });
    assert.match(await page.innerText("#checkImport"), /替换 1/);
    await page.click("#confirmImport");
    assert.match(await page.innerText("#report"), /7 小时 40 分/);
    await page.click("#clearAll");
    await page.click("#byClock");
    await page.fill("#day", "2025-03-02");
    await page.fill("#bed", "23:35");
    await page.fill("#wake", "07:05");
    await page.click("#addNight");
    assert.match(await page.innerText("#readout"), /7 小时 30 分（估算）/);
    await page.click("#byDuration");
    await page.fill("#day", "2025-03-03");
    await page.fill("#hrs", "8");
    await page.click("#addNight");
    assert.match(await page.innerText("#report"), /7 小时 45 分/);
    await pick("bad.csv", "date,minutes\n2025-02-30,60");
    await page.waitForFunction(() => document.querySelector("#stage").textContent.includes("YYYY"));
    assert.match(await page.innerText("#report"), /7 小时 45 分/);
    await page.click("#clearAll");
    const mins = [350, 405, 444, 390, 418, 477, 456, 430, 462, 375, 478, 491, 448, 466];
    const records = mins.map((m, i) => "2025-03-" + String(i + 1).padStart(2, "0") + "," + m);
    await pick("sleep.csv", "sleep_date,sleep_minutes\n" + records.join("\n"));
    await page.click("#confirmImport");
    assert.match(await page.innerText(".compare"), /多睡 30 分钟/);
    await shot("report");
    const download = page.waitForEvent("download");
    await page.click("#backup");
    const body = await fs.readFile(await (await download).path(), "utf8");
    assert.equal(body.trim().split(/\r?\n/).length, 15);
    await page.click("#clearAll");
    await pick("restored.csv", body);
    await page.click("#confirmImport");
    assert.match(await page.innerText(".compare"), /多睡 30 分钟/);
    await page.click("#demoMode");
    await page.waitForSelector("#example");
    assert.match(await page.innerText("#detail"), /7.13/);
    await page.click("#myMode");
    await page.waitForSelector("#backup");
    for (const w of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(160);
      for (const code of ["en", "ko", "zh"]) {
        await page.selectOption("#lang", code);
        await page.waitForFunction((code) => document.documentElement.lang.startsWith(code), code);
        for (const n of [30, 7, 14]) {
          await page.click('[data-span="' + n + '"]');
          assert.deepEqual(
            await page.evaluate(() => [
              document.body.scrollWidth > innerWidth,
              /NaN|undefined|Infinity/.test(document.querySelector("#personal").innerHTML),
            ]),
            [false, false],
          );
        }
        if (w === 390 && code === "zh") await shot("phone-report");
      }
    }
    await page.click("#clearAll");
    await page.waitForTimeout(150);
    await shot("entry2");
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(160);
    await shot("phone-entry");
    assert.deepEqual(await page.evaluate(() => [localStorage.length, sessionStorage.length]), [0, 0]);
    assert.deepEqual(errors, []);
    console.log(
      "Diary passed: Apple ZIP & XML, source selection, replacement, estimation, manual, CSV errors, weekly comparison, export & restore, mode isolation, 4 widths, 3 locales, no network or web storage.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
