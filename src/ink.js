// Hand lettering for the wordmark and page headings. The underlying text
// stays in the document for readers, translation tools and text selection.
const pen = (d, width = 7, attrs = "") => `<path d="${d}" stroke-width="${width}" ${attrs}/>`;
const sketch = (box, paths, css = "") =>
  `<svg aria-hidden="true" class="${css}" viewBox="${box}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round">${paths}</svg>`;
const sleepLetters = pen(
  "M48 17C42 1 2 16 12 33c6 10 34 7 31 23C40 73 9 79 6 63M63 9L54 64q0 8 6 5 M73 58c22 0 27-26 11-19s-19 44 9 23 M104 55c15 1 27-16 18-19-17-6-32 46-1 26 M139 38q-2 21-10 49m8-34c12-25 30-25 26-5-2 14-16 23-27 17",
  8.2,
);
const atlasLetters = pen(
  "M182 69c10-22 21-51 34-59 6 12 5 32 7 57m-35-16 44-6 M252 17q-10 30-10 44 0 12 11 2m-18-26 29-4 M278 9q-8 37-10 55 1 4 6 2 M312 39c-14-17-37 25-25 29 10 4 22-16 27-30-3 13-6 26-1 29 M353 38c-7-10-25 0-22 10 3 6 20 4 17 13-2 8-16 11-23 6",
  8.2,
);
const signet =
  pen(
    "M19 23C8 11 22 2 29 12 40 6 57 7 66 12 77 2 84 17 77 23c15 34-63 40-63 11q0-7 5-11M29 26l.3 1m33-2 .5 1M45 33v4m-6 3 6-3 6 3M28 34 6 32m20 7L7 43m55-10 26-4m-24 8 24 2",
    4.6,
  ) + pen("M39 31q4-3 12-1l-6 6Z", 2, 'fill="currentColor"');
const inkGlyphs = {
  梦: "M8 22L44 19M28 7L27 48M26 24Q18 36 6 43M28 24L42 35M55 20L92 18M72 6L73 47M70 22L51 40M75 23L95 39M46 47Q34 64 15 70M39 56L79 53Q63 81 23 93M33 68L48 78",
  境: "M7 37L32 33M20 16L22 68M7 77L31 66M57 7L64 14M39 21L87 17M49 23L54 34M76 21L71 34M34 37L94 33M42 45L44 68M43 45L83 42L82 65L44 68M44 56L82 53M55 68Q52 85 32 92M69 68Q67 90 75 90Q91 91 92 79",
  手: "M77 9Q49 18 18 19M15 37L83 32M7 58L93 52M51 18Q56 75 51 91L36 84",
  记: "M17 10L29 22M7 43L27 41L26 83L41 71M46 17L83 14L81 47M47 46L81 43M47 46Q45 84 51 87Q63 92 87 86Q91 82 92 70",
  꿈: "M16 12L44 10L42 34M52 10L79 9L76 33M9 44L91 41M51 44L50 59M22 66L23 89M22 66L77 63L76 87L24 89",
  일: "M31 10C8 11 6 43 30 43C56 44 56 10 31 10M78 7L78 46M24 57L77 55L76 71L26 73L27 89L82 87",
  기: "M13 22L53 18Q48 55 10 76M81 9L80 89",
  我: "M42 11Q26 20 12 21M6 39Q35 36 91 30M33 19Q36 75 32 89L20 82M9 66L49 48M56 7C56 39 66 81 89 88L93 72M82 46Q72 68 48 79M75 12l10 7",
  的: "M29 9L18 26M10 29l3 56M11 29Q29 25 40 26L39 80 13 82M13 55l23-3M65 9Q61 30 48 42M60 27Q80 23 90 26C91 44 87 78 82 88L68 81M60 49l10 12",
  睡: "M8 20L10 79M8 20L29 17 28 76 11 77M11 40l16-2M12 60l14-2M80 9L44 16M40 31L88 27M35 50L94 47M38 69L89 66M41 88L91 85M63 15L65 84M47 33L48 66M80 30L78 65",
  眠: "M8 19L9 80M10 19L29 16 28 77 10 79M10 40l17-2M11 59l16-1M43 14L83 11 81 33 44 36M43 15Q41 62 43 88L60 78M43 56L88 51M63 36C63 54 73 79 89 88L94 75",
  图: "M10 12Q10 32 12 89M10 12Q58 9 89 11L88 87 12 89M44 21L28 38M39 28L68 25Q55 51 25 55M35 37q23 14 41 14M45 56l10 5M39 67l19 9",
  谱: "M13 11l11 10M7 41l17-3-1 44 13-12M47 9l5 9M81 7l-8 11M38 25l52-2M55 27l1 22M71 25l-1 24M38 36l6 7M89 34l-7 8M34 52l60-3M45 62l1 29M46 62l37-2-1 29-36 1M46 77l35-2",
  내: "M12 20L10 70 43 64M56 13L55 83M57 45L80 42M82 8L81 90",
  수: "M49 13Q44 32 16 43M46 23Q62 37 81 39M8 62L91 57M50 63L49 89",
  면: "M10 16L10 53M10 17L43 14 42 49 10 52M50 23L73 21M47 42L74 41M77 9L77 65M27 66L27 87 82 84",
  지: "M10 24q32-6 48-6M40 23Q33 50 8 68M33 44L58 65M81 10L79 86",
  도: "M76 13L25 16 25 48 78 46M52 48L51 77M10 81Q67 75 90 77",
};
function lettering(text) {
  if (en) {
    if (inDreams())
      return sketch(
        "0 0 272 90",
        pen(
          "M17 16L9 72M9 16C78 -9 80 76 8 72M76 37L69 72Q80 33 97 35M104 56C141 53 122 23 108 42C93 63 105 82 126 65M163 42C147 20 125 64 138 71Q148 77 165 38Q158 69 164 72M182 39L176 71Q199 15 197 48L195 70Q219 14 218 47L215 70M262 40C251 26 223 41 235 51C245 58 262 56 255 66C250 73 235 76 227 69",
          8,
        ),
      );
    if (inDiary())
      return sketch(
        "0 0 315 100",
        pen("M8 72Q14 24 21 14L35 58 61 12Q61 48 64 69M81 36Q75 74 90 65L109 35Q100 100 81 91", 8.7) +
          '<g transform="translate(133 0)">' +
          sleepLetters +
          "</g>",
      );
    return sketch("0 0 362 96", sleepLetters + atlasLetters);
  }
  let x = 0,
    paths = "";
  for (const c of text) {
    if (c === " ") {
      x += 14;
      continue;
    }
    paths += `<g transform="translate(${x} ${x % 3}) rotate(${x % 2 ? 1.3 : -1.7} 50 50)">${pen(inkGlyphs[c], lang === "ko" ? 9 : c === "谱" || c === "睡" || c === "境" || c === "梦" ? 7.3 : 8.4)}</g>`;
    x += 103;
  }
  return sketch(`0 0 ${x} 104`, paths);
}
const drawings = {
  book: sketch(
    "0 0 52 50",
    pen(
      "M24 11Q17 6 5 8l1 32c6-1 13 1 19 4 5-4 13-6 22-6l-1-32q-14 0-22 5l1 33M12 18l6 1m-6 7 7 1m12-8 8-2m-8 10 8-2",
      3.3,
    ),
  ),
  lock: sketch("0 0 42 44", pen("M8 17L34 16 35 38 7 40ZM13 15C10 1 29-3 29 15M21 25l.2 5", 3.8)),
  file: sketch(
    "0 0 86 72",
    pen("M9 56L5 17 30 14 38 22 71 19 75 54M14 48 16 4 57 7 61 19 63 46", 4, 'fill="#faf5e9"') +
      pen("M57 7l-3 11 10 1M24 17l15 1m-16 8 24 1", 3) +
      pen("M7 33l72-4-4 35L12 66Z", 4, 'fill="#faf5e9"') +
      pen("M43 43c-6-10-21 0 0 13 20-17 4-21 0-13Z", 2, 'fill="currentColor"'),
  ),
  pen: sketch(
    "0 0 86 72",
    pen("M13 50L10 65 29 61 73 16Q73 9 61 4ZM14 49l15 12M54 12l13 12M23 54l36-35M35 65q20-7 44-3", 4) +
      pen("M11 59l6 4-7 2Z", 2, 'fill="currentColor"'),
  ),
  calendar: sketch(
    "0 0 36 36",
    pen("M5 9L30 7 31 30 5 31ZM6 16l23-1M11 4v7M24 3l.2 8M12 22l2-.2m7-.4h2", 3),
  ),
  sun: sketch(
    "0 0 47 32",
    pen(
      "M3 25q17-1 41-1M13 24C12 11 33 10 34 24M23 3l.5 5M8 8l4 5M38 7l-4 6M2 17l4 2m39-3-4 2M15 30h16",
      3.4,
    ),
  ),
  arrow: sketch("0 0 43 24", pen("M4 14L37 10M28 4l10 6-9 9", 3.4)),
  plus: sketch("0 0 28 28", pen("M15 4l-1 20M4 15l20-2", 3.6)),
};
function inkHeader() {
  const mine = inDiary();
  $("wordmark").innerHTML =
    sketch("0 0 94 57", signet, "animal") + sketch("0 0 362 95", sleepLetters + atlasLetters, "script");
  $("history").innerHTML = drawings.book + t("项目历程", "Project story", "프로젝트 소개");
  if (inDreams()) {
    const title = t("梦境手记", "Dreams", "꿈 일기");
    document.title = title + " · DreamCatcher Holo";
    $("title").innerHTML = '<span class="sr">' + title + "</span>" + lettering(title);
    $("kicker").innerHTML = drawings.sun + t("醒来以后", "After waking", "잠에서 깬 뒤");
    $("lead").textContent = t(
      "记下还没忘的画面，看看哪些梦又回来了。",
      "Write down the details you still remember. See which ones return.",
      "잊기 전에 적어 두세요. 어떤 장면이 다시 찾아올까요?",
    );
    return;
  }
  const text = mine ? t("我的睡眠", "My Sleep", "내 수면") : t("睡眠图谱", "Sleep Atlas", "수면 지도");
  $("title").innerHTML = '<span class="sr">' + text + "</span>" + lettering(text);
  $("kicker").innerHTML = mine
    ? drawings.sun +
      new Intl.DateTimeFormat(document.documentElement.lang, {
        month: "long",
        day: "numeric",
        weekday: "short",
      }).format(new Date())
    : drawings.book + t("睡眠与生活习惯", "Sleep & daily habits", "수면과 생활 습관");
  $("lead").textContent = mine
    ? t(
        "记下昨晚睡了多久，看看这两周的变化。",
        "Log last night’s sleep and see how the last two weeks compare.",
        "어젯밤 수면을 기록하고 지난 2주간의 변화를 살펴보세요.",
      )
    : t(
        "从 374 条合成记录里，看看睡眠和日常习惯的关系。",
        "Explore sleep and daily habits across 374 synthetic records.",
        "합성 데이터 374건으로 수면과 생활 습관의 관계를 살펴보세요.",
      );
}
