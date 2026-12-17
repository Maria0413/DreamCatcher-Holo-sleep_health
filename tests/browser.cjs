// Optional end-to-end checks. Requires Node.js, Playwright and Chrome.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const fs = require("node:fs/promises");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      deviceScaleFactor: 1,
      offline: true,
    });
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href);
    const shot = async (name) => {
      if (process.env.CAPTURE)
        await page.screenshot({
          path: path.resolve(process.env.CAPTURE, name + ".png"),
          fullPage: true,
        });
    };
    const tab = async (i) => page.click('[data-view="' + i + '"]');
    const detail = () => page.innerText("#detail");
    const select = async (a, g) => {
      await page.selectOption("#age", String(a));
      await page.selectOption("#sex", String(g));
    };
    const check = async () => {
      const result = await page.evaluate(() => [
        document.body.scrollWidth > innerWidth,
        /NaN|Infinity|undefined/.test(document.querySelector("main").innerHTML),
      ]);
      assert.deepEqual(result, [false, false]);
    };
    assert.match(await detail(), /7.13/);
    assert.equal(await page.locator("#plot [data-key]").count(), 103);
    await shot("zh");
    await page.click("#example");
    assert.match(await detail(), /13条记录/);
    await page.click("#clear");
    await tab(1);
    assert.match(await detail(), /−0.81/);
    assert.equal(await page.locator("#plot [data-key]").count(), 49);
    await shot("heat");
    await page.click('[data-key="2-4"]');
    assert.match(await detail(), /−0.90/);
    await tab(2);
    await shot("flow");
    assert.match(await detail(), /374/);
    await page.click('[data-key="0-0"]');
    assert.match(await detail(), /183/);
    await page.click('[data-weight="1"]');
    assert.match(await detail(), /1354.1/);
    await page.click("#clear");
    assert.match(await detail(), /2667.4/);
    await page.click('[data-weight="0"]');
    await tab(0);
    const language = async (code) => {
      await page.selectOption("#lang", code);
      await page.waitForFunction((code) => document.documentElement.lang.startsWith(code), code);
    };
    await language("ko");
    await shot("ko");
    assert.match(await detail(), /평균 수면 시간/);
    await page.click("#history");
    assert.match(await page.innerText("#storyText"), /13건/);
    await page.keyboard.press("Escape");
    await tab(1);
    assert.match(await detail(), /상관계수/);
    await tab(2);
    assert.match(await detail(), /기록 수/);
    await tab(0);
    await language("en");
    await shot("en");
    await page.click("#history");
    assert.equal(await page.locator("dialog").isVisible(), true);
    assert.ok(
      await page.locator("figure img").evaluate(async (e) => {
        await e.decode();
        return e.naturalWidth > 250;
      }),
    );
    await page.keyboard.press("Escape");
    await select(3, 2);
    assert.equal(await page.isDisabled("#download"), true);
    await page.click("#showAll");
    assert.match(await page.innerText("#scope"), /96 of 374/);
    const pending = page.waitForEvent("download");
    await page.click("#download");
    const saved = await pending;
    const csv = await fs.readFile(await saved.path(), "utf8");
    const records = csv.trim().split(/\r?\n/).slice(1);
    assert.equal(records.length, 96);
    assert.ok(records.every((r) => +r.split(",")[0] >= 50 && r.split(",")[7] === "Female"));
    await page.click("#reset");
    await page.locator('#plot [tabindex="0"]').focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    assert.match(await detail(), /Selected point/i);
    await page.click("#clear");
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(170);
      for (const lang of ["zh", "en", "ko"]) {
        await language(lang);
        for (let v = 0; v < 3; v++) {
          await tab(v);
          await check();
          if (width === 390 && v === 0) await shot("mobile-" + lang);
          if (width === 320 && lang === "ko") await shot("small" + v);
        }
      }
    }
    for (let age = 0; age < 4; age++)
      for (let g = 0; g < 3; g++) {
        await select(age, g);
        for (let v = 0; v < 3; v++) {
          await tab(v);
          await check();
          if (v === 2 && (age !== 3 || g !== 2)) {
            await page.click('[data-weight="1"]');
            await check();
            await page.click('[data-weight="0"]');
          }
        }
      }
    for (const code of ["en", "ko", "zh"]) {
      await page.goto(pathToFileURL(path.resolve(__dirname, "../index.html")).href + "#" + code);
      await page.reload();
      assert.ok((await page.getAttribute("html", "lang")).startsWith(code));
      await check();
    }
    assert.deepEqual(errors, []);
    console.log(
      "Passed: 5 widths, three languages, all 12 filter combinations, 3 views, both flow weights, keyboard, archive, CSV, zero web requests.",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
