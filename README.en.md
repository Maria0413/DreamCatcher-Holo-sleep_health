# DreamCatcher Holo · Sleep Atlas

**Launch Sleep Atlas**　[中文](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#zh) · [English](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#en) · [한국어](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#ko)

[中文](README.md) · [한국어](README.ko.md) · [Original 2023 README](docs/README-2023.md) · [Version history](CHANGELOG.md) · [Mobile view](docs/mobile-en.png)

## [Dreams · Write, interpret and revisit](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#en-dream)

1. Write a scene. Optionally add a key detail, a waking emotion and your own stress rating for that day (0–10). Choose **Read my dream**. Multiple entries per date are welcome.
2. Explore the feeling and a cultural parallel from [Zhougong dream lore](https://zh.wikisource.org/zh-hans/%E5%91%A8%E5%85%AC%E8%A7%A3%E5%A4%A2). Use **Associate** to connect the scene to a memory, or **Continue** for three fictional directions and space to write your own. Local rules recognize 21 categories, with open questions for unfamiliar images. Folklore offers no prediction.
3. Select **Save entry**. Repeated images or associations bring back earlier passages. Search, edit or delete saved entries. Your words and the selected direction are saved. Prompts are regenerated in the current language.
4. **Review & trends** shows themes, waking emotions and stress for 7, 14 or 30 days ending on a date you choose. Daily means include zero and exclude missing ratings. Each period needs three rated days for comparison. Comparing dates with and without a theme also needs three rated days in each group. Seven is only a filter. Dreams never supply a stress rating or diagnosis.

**Entries stay in [this browser](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).** A password on first save protects local data and future JSON backups. Lock the journal before leaving. Lost passwords cannot be recovered. Other users of the browser and same-origin pages may read unencrypted data. Clearing site data or ending private browsing can erase entries. Back up regularly. Restore adds new IDs and keeps local versions of existing IDs. The website and local file have separate storage, and file storage varies by browser. Sleep imports stay separate.

[Reading and recall](docs/dream-read.png) · [Seven-day review](docs/dream-trend.png) · Both previews show fictional entries in Chinese.

## [My sleep · Import your records](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#en-my)

1. Look up Sleep in Health on iPhone and check for time asleep. [Apple Watch](https://support.apple.com/en-us/108906) can track it, or enter a wake date and duration manually. Clock-only entries are labelled estimates.
2. In Health, tap your profile → [Export All Health Data](https://support.apple.com/guide/iphone/iph5ede58c3d/ios) → Save to Files → On My iPhone. Keep this sensitive archive private. Choose the ZIP in My sleep, or extract its main non-CDA XML first. Check the source, date range and replacement count before importing. There is no background sync.
3. Review the mean, median, minimum and maximum for 7, 14 or 30 days ending on the latest wake date. Weekly change compares the two latest seven-day windows with at least three recorded days each. Estimates are included and marked. Missing dates are excluded. Imports replace overlapping dates.
4. The app uses page memory only, with no uploads or automatic saving. Export a CSV before closing or refreshing, or before the phone unloads the tab. Keep downloaded files private. [Mobile entry](docs/diary-start.png) · [Synthetic diary demo](docs/diary-demo.png)

Choose one Apple source. Sleep overlaps are merged and awake intervals subtracted. Time in bed alone is ignored. Sleep segments separated by up to 90 minutes are grouped by final wake date without counting gaps. Daily totals include naps. Clock times refer to the longest session. Results may differ from Health. CSV accepts `sleep_date,sleep_minutes`, one wake date per row, e.g. `2025-03-02,450`.

## Sample atlas

Sleep Atlas is an interactive web app for exploring sleep duration, daily habits and sleep disorder labels in 374 synthetic records. Filter three charts by age and gender, then export the selected records as CSV.

**Why do 374 records occupy just 103 positions on a scatterplot?** Records with the same age and sleep duration share a coordinate. Sleep Atlas turns each coordinate into a selectable bubble, revealing the observations hidden beneath a single dot.

![The English edition of Sleep Atlas showing the distribution of sleep duration by age](docs/atlas-en.png)

**Try it offline.** Download [index.html](index.html) and open it in a browser. Select **English** for English or open the file with `#en` appended to its URL. The data, graphics and an archived plot are embedded. Open **Project story** to see the original chart.

## Two editions

| Edition | Question | Implementation |
| --- | --- | --- |
| [November 2023](https://github.com/Maria0413/DreamCatcher-Holo-sleep_health/commit/60d72b6c690f970f77fdfe77021f360202af6438) | How can different charts reveal patterns in sleep data? | A [Jupyter notebook](20231119.ipynb) uses pandas to clean labels, Seaborn to plot two scatterplots and a clustered heatmap, and pyecharts to link BMI categories to sleep disorder labels using hours slept. |
| December 2026 | How can readers uncover overlapping records, compare groups and interpret ribbon widths? | Python validates and packages the data. JavaScript recomputes statistics as readers filter the three SVG views. The otter, lettering and journal icons are hand-drawn SVGs. The web app supports Chinese, English and Korean, works offline and includes keyboard controls and filtered CSV export. |
| December 2026 · Dreams | How can a recurring image bring back an earlier memory? | Local JavaScript prompts, retrieval, daily summaries and optional Web Crypto protection with JSON backups. Tested on fictional entries. No clinical validation. |

The 2026 edition builds on Maria’s original project with Codex assistance for design, implementation, documentation and tests. The original notebook and three JPGs are unchanged. The original README is archived separately.

## Three decisions to explore

1. **Size bubbles by count.** Select “Explore age 37 at 7.2 hours” in Duration. One dot in the [original scatterplot](WechatIMG43.jpg) represents 13 records. Area conveys count and colour shows the gender split.
2. **Keep the axes stable.** The [original heatmap](WechatIMG44.jpg) used hierarchical clustering. The [interactive matrix](docs/correlations.png) keeps all seven measures in place while recalculating Pearson’s r for the selected group. In the complete synthetic dataset, sleep duration and stress score correlate at approximately −0.81. This association cannot establish causation.
3. **Make the unit explicit.** The [original Sankey diagram](WechatIMG45.jpg) weighted each record by sleep hours. In [BMI flows](docs/flows.png), select Normal → None and switch between Count and Hours. The same ribbon represents 183 records or 1,354.1 hours. Each answers a different question.

## Evidence and limits

Laksika Tharmalingam’s [Sleep Health and Lifestyle Dataset v2](https://www.kaggle.com/datasets/uom190346a/sleep-health-and-lifestyle-dataset/versions/2) is synthetic and released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The [CSV](data/Sleep_health_and_lifestyle_dataset.csv) contains 374 records across 13 columns. The page uses and exports ten columns.

- The original repository omitted its CSV. All 374 BMI categories, disorder labels and durations match the archived Sankey output row by row. Other fields come from v2 and cannot be fully checked against the original file.
- Normal and Normal Weight remain separate labels. The new edition preserves the CSV label None. The old notebook also replaced missing labels with None, so the archived links alone cannot identify previously missing values.
- All 96 records aged 50–59 are labelled female. An empty filter result describes sample coverage. The synthetic records do not support clinical conclusions.
- There is no automatic tracking, live device sync or treemap. User outcomes have not been evaluated.

## Rebuild

Edit the HTML, CSS or JavaScript in [src](src/). From the project root, run the following with Python 3.9+.

```sh
python3 build.py
python3 -m unittest discover -s tests -v
```

The [standard-library build](build.py) checks two SHA-256 hashes and all 374 ordered triples before writing index.html. It reads saved outputs without running the old notebook. With Node.js, Playwright and Chrome installed, run `node tests/browser.cjs` for [browser checks](tests/browser.cjs) covering five widths, three languages, twelve filter combinations, both flow units, keyboard selection and CSV export.


Diary tests use synthetic fixtures only. Node.js 22+ · Chrome · Playwright

```sh
node tests/apple.cjs
node tests/personal-data.cjs
node tests/diary.cjs
node tests/dream-lens.cjs
node tests/dream-store.cjs
node tests/dream-patterns.cjs
node tests/dream.cjs
```
