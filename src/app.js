"use strict";
const $ = (id) => document.getElementById(id);
const icons = {
  scatter:
    '<path d="M3 3v18h18"/><circle cx="8" cy="14" r="1.5"/><circle cx="14" cy="9" r="2"/><circle cx="19" cy="5" r="1"/><circle cx="18" cy="15" r="1"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  flow: '<path d="M3 3v7m0 4v7M21 3v5m0 4v9M3 6q7 0 9 6t9 5M3 18C14 18 10 6 21 6M3 8C12 8 12 20 21 20"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7v.6"/>',
  down: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  star: '<path d="M10 3Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 3ZM19 2v6m-3-3h6"/>',
  book: '<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14"/>',
};
const icon = (name) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const locale = () =>
  ["ko", "en", "zh"].includes(location.hash.slice(1).split("-")[0])
    ? location.hash.slice(1).split("-")[0]
    : "zh";
let lang = locale(),
  en = lang === "en",
  view = 0,
  selection = "",
  hours = false;
const t = (zh, english, korean) => (lang === "ko" ? korean : en ? english : zh);
const total = (data) => data.reduce((s, d) => s + Math.round(d[1] * 10), 0) / 10;
const mean = (data) => total(data) / data.length;
const pc = (x, y) => ((x * 100) / y).toFixed(1) + "%";
const ageBins = [
  [27, 59],
  [27, 39],
  [40, 49],
  [50, 59],
];
const gender = ["", "Female", "Male"];
const sexName = (x) => (x === "Female" ? t("女性", "Female", "여성") : t("男性", "Male", "남성"));
const sexColor = (x) => (x === "Female" ? "#b29bff" : "#67d6e1");
const bullet = (c) => `<i class="dot" style="background:${c}"></i>`;
const label = (x, y, s, anchor = "middle", style = "") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" style="${style}">${s}</text>`;
const line = (x, y, X, Y, color = "#2a3652", dash = "") =>
  `<path d="M${x} ${y}L${X} ${Y}" stroke="${color}" stroke-dasharray="${dash}"/>`;
const group = (key, desc, content) =>
  `<g data-key="${key}" role="button" aria-label="${desc}" aria-pressed="${key === selection}" tabindex="-1"><title>${desc}</title>${content}</g>`;
const svg = (w, h, content) =>
  `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${$("question").textContent}">${content}</svg>`;
const num = (v, unit) => `<div class="big">${v}<span>${unit}</span></div>`;
const pairs = (list) =>
  '<div class="pairs">' +
  list.map(([a, b]) => `<div class="pair"><span>${a}</span><strong>${b}</strong></div>`).join("") +
  "</div>";
const unit = () => t("小时", "h", "시간");
const countUnit = () => t("条记录", "records", "건");
const caption = (s) => ($("hint").innerHTML = icon("info") + "<span>" + s + "</span>");
function detail(title, main, extra, notes) {
  $("detail").innerHTML =
    `<small>${icon("star")}${title}</small><div>${main}</div>${pairs(extra)}<p>${notes}</p>` +
    (selection
      ? `<button id="clear">↶ &nbsp;${t("返回概览", "Back to overview", "개요로 돌아가기")}</button>`
      : "");
  if ($("clear"))
    $("clear").onclick = () => {
      selection = "";
      draw();
      $("plot").querySelector('[tabindex="0"]')?.focus();
    };
}
function filtered() {
  const [lo, hi] = ageBins[+$("age").value],
    g = gender[+$("sex").value];
  return rows.filter((r) => r[0] >= lo && r[0] <= hi && (!g || r[7] === g));
}
function init() {
  document.documentElement.lang = t("zh-Hans", "en", "ko");
  document.title = t("睡眠图谱", "Sleep Atlas", "수면 지도") + " · DreamCatcher Holo";
  $("lang").value = lang;
  $("lang").setAttribute("aria-label", t("选择语言", "Choose language", "언어 선택"));
  $("history").innerHTML = icon("book") + t("项目历程", "Project story", "프로젝트 소개");
  $("kicker").textContent = "DATA VISUALIZATION   /   2026";
  $("title").innerHTML = t(
    "睡眠图谱<i>Sleep Atlas</i>",
    "Sleep <i>Atlas</i>",
    "수면 지도<i>Sleep Atlas</i>",
  );
  $("lead").textContent = t(
    "从 374 条合成记录出发，探索睡眠时长、生活习惯与睡眠障碍标签之间的关系。",
    "Explore how sleep duration, daily habits and sleep disorder labels relate across 374 synthetic records.",
    "합성 데이터 374건을 통해 수면 시간, 생활 습관, 수면 장애 유형이 어떻게 연결되는지 살펴보세요.",
  );
  $("views").innerHTML = ["scatter", "grid", "flow"]
    .map(
      (k, i) =>
        `<button data-view="${i}">${icon(k)}${t(["时长分布", "指标关联", "分类流向"], ["Duration", "Correlations", "BMI flows"], ["수면 시간", "상관관계", "BMI와 수면"])[i]}</button>`,
    )
    .join("");
  for (const [id, opts] of [
    [
      "age",
      [
        t("全部年龄", "All ages", "전체 연령"),
        ...ageBins.slice(1).map((a) => a.join("–") + t(" 岁", " yrs", "세")),
      ],
    ],
    ["sex", [t("全部性别", "All genders", "전체 성별"), ...gender.slice(1).map(sexName)]],
  ]) {
    const el = $(id),
      prev = el.value;
    el.setAttribute("aria-label", id === "age" ? t("年龄", "Age", "나이") : t("性别", "Gender", "성별"));
    el.innerHTML = opts.map((s, i) => `<option value="${i}">${s}</option>`).join("");
    el.value = prev || "0";
  }
  $("reset").innerHTML = icon("reset");
  $("reset").title = t("重置筛选", "Reset filters", "필터 초기화");
  $("reset").setAttribute("aria-label", $("reset").title);
  $("source").textContent = t(
    "数据来源 · Laksika Tharmalingam  ↗",
    "Data · Laksika Tharmalingam  ↗",
    "데이터 출처 · Laksika Tharmalingam  ↗",
  );
  $("download").innerHTML =
    icon("down") + t("导出筛选数据 CSV", "Export filtered CSV", "선택한 데이터 다운로드 (CSV)");
  $("close").setAttribute("aria-label", t("关闭", "Close", "닫기"));
  renderMode();
  if (!inDiary()) draw();
}
function draw() {
  const data = filtered(),
    w = Math.max(260, Math.round($("plot").clientWidth));
  $("scope").textContent = t(
    `已选 ${data.length} / 374 条合成记录 · 仅用于数据可视化演示`,
    `Showing ${data.length} of 374 synthetic records · For visual exploration only`,
    `합성 데이터 374건 중 ${data.length}건 선택 · 시각화 예시용`,
  );
  $("reset").disabled = data.length === rows.length;
  [...$("views").children].forEach((b, i) => b.setAttribute("aria-pressed", i === view));
  $("download").disabled = !data.length;
  if (!data.length) {
    $("question").textContent = t(
      "没有匹配的记录",
      "No matching records",
      "조건에 맞는 기록이 없습니다",
    );
    $("legend").innerHTML = "";
    $("plot").innerHTML =
      '<div class="empty"><p>' +
      t(
        "这份合成数据中，50–59 岁的 96 条记录都标为女性。",
        "All 96 records aged 50–59 in this synthetic dataset are labelled female.",
        "이 합성 데이터에서 50–59세에 해당하는 96건은 모두 여성으로 분류되어 있습니다.",
      ) +
      '</p><button id="showAll">' +
      t("查看同年龄段的全部记录", "Show all records for this age group", "이 연령대 전체 보기") +
      " →</button></div>";
    $("showAll").onclick = () => {
      $("sex").value = "0";
      draw();
      $("sex").focus();
    };
    caption(
      t(
        "这里只能描述数据集的构成。",
        "This describes the coverage of this dataset only.",
        "이 결과는 해당 데이터의 표본 구성만 보여 줍니다.",
      ),
    );
    detail(
      t("筛选结果", "Filtered results", "필터 결과"),
      num(0, countUnit()),
      [],
      t(
        "没有符合条件的记录，无法计算统计量。",
        "Statistics are unavailable for an empty selection.",
        "조건에 맞는 기록이 없어 통계를 계산할 수 없습니다.",
      ),
    );
    return;
  }
  [scatter, matrix, flow][view](data, w);
  const targets = [...$("plot").querySelectorAll("[data-key]")];
  const focus = targets.find((b) => b.getAttribute("aria-pressed") === "true") || targets[0];
  if (focus) focus.tabIndex = 0;
}
function scatter(data, w) {
  $("question").textContent = t("不同年龄的睡眠时长", "Sleep duration by age", "연령별 수면 시간");
  const sexes = gender.slice(1).filter((g) => data.some((r) => r[7] === g));
  $("legend").innerHTML = sexes
    .map((g) => "<span>" + bullet(sexColor(g)) + sexName(g) + "</span>")
    .join("");
  caption(
    t(
      "圆的面积代表记录数。点选圆点，查看相同年龄和睡眠时长的记录。",
      "Bubble area shows record count. Select a bubble to inspect that age and duration.",
      "원의 면적은 기록 수를 나타냅니다. 원을 선택하면 나이와 수면 시간이 같은 기록을 확인할 수 있습니다.",
    ),
  );
  const h = w < 500 ? 265 : 310,
    l = 34,
    r = w - 15,
    top = 30,
    base = h - 41;
  const [lo, hi] = ageBins[+$("age").value],
    X = (a) => l + 11 + ((a - lo) / (hi - lo)) * (r - l - 20),
    Y = (d) => base - ((d - 5.5) / 3.2) * (base - top);
  let out =
    label(l - 2, 13, t("小时", "Hours", "시간"), "start") +
    label(w, h - 3, t("年龄", "Age", "나이"), "end");
  for (let d = 5.5; d <= 8.5; d += 0.5)
    out += line(l, Y(d), r + 6, Y(d)) + label(l - 9, Y(d) + 4, d.toFixed(1), "end");
  const step = hi - lo > 20 ? (w < 490 ? 6 : 4) : w < 430 ? 3 : 2;
  for (let a = lo; a <= hi; a += step) out += label(X(a), base + 19, a);
  const y = Y(mean(data));
  out += line(l, y, r + 6, y, "#ffda98", "5 5");
  const points = new Map();
  for (const row of data) {
    const key = [row[0], row[1]].join("-");
    if (!points.has(key)) points.set(key, { a: row[0], d: row[1], f: 0, m: 0 });
    points.get(key)[row[7] === "Female" ? "f" : "m"]++;
  }
  let selectedShape = "";
  const sorted = [...points.entries()].sort((a, b) => a[1].a - b[1].a || a[1].d - b[1].d);
  for (const [key, { a, d, f, m }] of sorted) {
    const x = X(a),
      y = Y(d),
      n = f + m,
      rad = (w < 450 ? 2.45 : 3.65) * Math.sqrt(n);
    const color = sexColor(f ? "Female" : "Male");
    let shape = `<circle cx="${x}" cy="${y}" r="${rad}" fill="${color}" fill-opacity=".83"/>`;
    if (f && m) {
      const angle = (2 * Math.PI * m) / n;
      shape += `<path d="M${x} ${y}v${-rad} A${rad} ${rad} 0 ${m / n > 0.5 ? 1 : 0} 1 ${x + rad * Math.sin(angle)} ${y - rad * Math.cos(angle)}Z" fill="${sexColor("Male")}"/>`;
    }
    shape += `<circle class="mark" cx="${x}" cy="${y}" r="${rad}" stroke="${color}" stroke-width=".75" fill="none"/><circle cx="${x}" cy="${y}" r="${Math.max(rad, 6)}" fill="transparent"/>`;
    const bubble = group(
      key,
      t(`${a} 岁，${d} 小时，${n} 条`, `Age ${a}, ${d} h, ${n} records`, `${a}세, ${d}시간, ${n}건`),
      shape,
    );
    if (key === selection) selectedShape = bubble;
    else out += bubble;
  }
  $("plot").innerHTML = svg(w, h, out + selectedShape);
  const p = points.get(selection);
  if (p) {
    detail(
      t("选中圆点", "Selected point", "선택한 지점"),
      `<h3>${t(p.a + " 岁", "Age " + p.a, `${p.a}세`)} · ${p.d.toFixed(1)} ${unit()}</h3>` +
        num(p.f + p.m, countUnit()),
      [
        [sexName("Female"), p.f],
        [sexName("Male"), p.m],
      ],
      t("占所选记录的 ", "Share of filtered records: ", "선택한 기록의 ") +
        pc(p.f + p.m, data.length) +
        t(
          "。虚线仍表示所选记录的平均时长。",
          ". The dashed line still shows the filtered mean.",
          "입니다. 점선은 필터를 적용한 전체 기록의 평균 수면 시간입니다.",
        ),
    );
  } else {
    const durations = data.map((d) => d[1]).sort((a, b) => a - b),
      n = data.length;
    const med = (durations[Math.floor((n - 1) / 2)] + durations[Math.floor(n / 2)]) / 2;
    const short = data.filter((d) => d[1] < 7).length;
    detail(
      t("平均睡眠时长", "Mean sleep duration", "평균 수면 시간"),
      num(mean(data).toFixed(2), unit()),
      [
        [t("中位数", "Median", "중앙값"), med.toFixed(2) + " " + unit()],
        [
          t("时长范围", "Range", "수면 시간 범위"),
          durations[0].toFixed(1) + "–" + durations[n - 1].toFixed(1) + " " + unit(),
        ],
        [t("少于 7 小时", "Under 7 h", "7시간 미만"), pc(short, n)],
      ],
      t(
        `虚线标出平均值。所选的 ${n} 条记录中，有 ${short} 条的睡眠时长少于 7 小时。`,
        `The dashed line marks the mean. Of ${n} records, ${short} show fewer than 7 hours of sleep.`,
        `점선은 평균을 나타냅니다. 선택한 ${n}건 중 ${short}건은 수면 시간이 7시간 미만입니다.`,
      ),
    );
    if (n === 374) {
      $("detail").insertAdjacentHTML(
        "beforeend",
        '<button id="example">' +
          t("查看 37 岁、7.2 小时的圆点", "Explore age 37 at 7.2 hours", "37세 · 7.2시간 기록 보기") +
          " →</button>",
      );
      $("example").onclick = () => {
        selection = "37-7.2";
        draw();
        $("plot").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
      };
    }
  }
}
function pearson(data, i, j) {
  const avg = (k) => data.reduce((s, r) => s + r[k], 0) / data.length;
  const a = avg(i),
    b = avg(j);
  let xx = 0,
    yy = 0,
    xy = 0;
  for (const row of data) {
    const x = row[i] - a,
      y = row[j] - b;
    xx += x * x;
    yy += y * y;
    xy += x * y;
  }
  return xx * yy < 1e-18 ? null : Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
}
const signed = (r) => (r === null ? "—" : (r > 0 ? "+" : "") + r.toFixed(2).replace("-", "−"));
function matrix(data, w) {
  $("question").textContent = t(
    "七项指标的相关性",
    "Correlations across seven measures",
    "일곱 가지 지표의 상관관계",
  );
  $("legend").innerHTML =
    '<span>−1</span><span style="width:95px;height:9px;border-radius:9px;background:linear-gradient(90deg,#a492fa,#26324b,#f3be78)"></span><span>+1</span>';
  caption(
    t(
      "点选色块查看 Pearson 相关系数。横纵轴顺序相同，横线表示数值没有变化，无法计算。",
      "Select a cell for Pearson’s r. Both axes use the same order. A dash means no variation.",
      "칸을 선택하면 피어슨 상관계수를 볼 수 있습니다. 두 축의 지표 순서는 같습니다. 값이 일정해 계산할 수 없는 경우에는 ‘—’로 표시합니다.",
    ),
  );
  const names = t(
    ["年龄", "睡眠时长", "睡眠质量", "活动时长", "压力水平", "心率", "日均步数"],
    [
      "Age",
      "Sleep duration",
      "Sleep quality",
      "Physical activity",
      "Stress level",
      "Heart rate",
      "Daily steps",
    ],
    ["나이", "수면 시간", "수면의 질", "신체 활동 시간", "스트레스 수준", "심박수", "일일 걸음 수"],
  );
  const short = t(
    ["年龄", "时长", "质量", "活动", "压力", "心率", "步数"],
    ["Age", "Sleep", "Quality", "Activity", "Stress", "Pulse", "Steps"],
    ["나이", "시간", "수면 질", "활동", "스트레스", "심박수", "걸음 수"],
  );
  const slim = w < 510,
    left = slim ? (en ? 51 : lang === "ko" ? 47 : 35) : en ? 110 : lang === "ko" ? 91 : 72,
    dx = Math.min(84, (w - left) / 7),
    dy = Math.min(42, dx * 1.15),
    x0 = (w - left - 7 * dx) / 2 + left;
  const key = selection || "1-4",
    [i, j] = key.split("-").map(Number),
    r = pearson(data, i, j);
  let out = "";
  for (let a = 0; a < 7; a++) {
    const y = 27 + a * dy;
    out += label(
      x0 - 7,
      y + dy / 2 + 4,
      slim ? short[a] : names[a],
      "end",
      slim ? "font-size:10px" : "",
    );
    out += label(
      x0 + (a + 0.5) * dx,
      16,
      slim && lang === "ko"
        ? ["나이", "시간", "질", "활동", "스트레스", "심박수", "걸음"][a]
        : slim && en
          ? ["Age", "Sleep", "Qual.", "Act.", "Stress", "Pulse", "Steps"][a]
          : short[a],
      "middle",
      slim ? (lang === "ko" && dx < 36 ? "font-size:8px" : "font-size:10px") : "",
    );
    for (let b = 0; b < 7; b++) {
      const x = x0 + b * dx,
        v = pearson(data, a, b),
        k = a + "-" + b;
      const color = v < 0 ? "#ab96ff" : "#f9bf78",
        strength = v === null ? 0 : Math.abs(v);
      const ink = strength > 0.66 ? "#101429" : "#f4f6ff";
      out += group(
        k,
        names[a] + " × " + names[b] + ": " + signed(v),
        `<rect x="${x + 1.5}" y="${y + 1.5}" width="${dx - 3}" height="${dy - 3}" rx="5" fill="#25304a"/><rect class="mark" x="${x + 1.5}" y="${y + 1.5}" width="${dx - 3}" height="${dy - 3}" rx="5" fill="${color}" fill-opacity="${strength}" stroke="${key === k ? "#fff" : "none"}" stroke-width="2"/>` +
          label(
            x + dx / 2,
            y + dy / 2 + 3.5,
            v === null
              ? "—"
              : a === b
                ? "1"
                : signed(v)
                    .replace("+", "")
                    .replace(/^([−]?)0\./, "$1."),
            "middle",
            `font-size:${dx < 38 ? 9 : dx < 51 ? 11 : 13}px;fill:${ink};font-weight:500`,
          ),
      );
    }
  }
  $("plot").innerHTML = svg(w, dy * 7 + 28, out);
  $("plot").querySelector(`[data-key="${key}"]`).setAttribute("aria-pressed", "true");
  const note =
    r === null
      ? t(
          "至少一个指标在这组数据中没有变化。",
          "At least one measure is constant in this subset.",
          "선택한 기록에서 하나 이상의 지표가 모두 같은 값입니다.",
        )
      : i === j
        ? t(
            "对角线是同一指标与自身的比较。",
            "The diagonal compares a measure with itself.",
            "대각선은 같은 지표끼리 비교한 결과입니다.",
          )
        : t(
            `在这组记录中，${names[i]}与${names[j]}${Math.abs(r) < 0.1 ? "的线性关联很弱" : r < 0 ? "呈负相关" : "呈正相关"}。相关性不能说明因果关系。`,
            `These measures show ${Math.abs(r) < 0.1 ? "little linear association" : r < 0 ? "a negative correlation" : "a positive correlation"} in this subset. Correlation does not establish causation.`,
            `선택한 두 지표는 ${Math.abs(r) < 0.1 ? "선형 관계가 매우 약합니다" : r < 0 ? "음의 상관관계를 보입니다" : "양의 상관관계를 보입니다"}. 상관관계만으로 인과관계를 판단할 수 없습니다.`,
          );
  detail(
    t("皮尔逊相关系数", "Pearson correlation", "피어슨 상관계수"),
    "<h3>" + names[i] + " × " + names[j] + "</h3>" + `<div class="big"><em>r</em> = ${signed(r)}</div>`,
    [
      [t("记录数", "Records", "기록 수"), data.length],
      [t("全样本系数", "Full sample", "전체 상관계수"), signed(pearson(rows, i, j))],
    ],
    note +
      (data.length < 20 ? t(" 当前样本很小。", " Very small subset.", " 표본이 매우 작습니다.") : ""),
  );
}
function flow(data, w) {
  $("question").textContent = t(
    "BMI 分类与睡眠障碍标签",
    "BMI and sleep disorder labels",
    "BMI 분류와 수면 장애 유형",
  );
  $("legend").innerHTML =
    '<div class="toggle">' +
    [t("记录数", "Count", "기록 수"), t("累计时长", "Hours", "누적 시간")]
      .map((s, i) => `<button data-weight="${i}" aria-pressed="${hours === !!i}">${s}</button>`)
      .join("") +
    "</div>";
  caption(
    t(
      "点选连线查看明细。保留原数据的四种 BMI 写法，未出现的类别自动隐藏。",
      "Select a ribbon to inspect it. Original BMI labels are kept separate. Empty categories are hidden.",
      "띠를 선택해 세부 정보를 확인하세요. 원본의 BMI 분류 네 가지를 그대로 유지하고 해당 기록이 없는 항목은 숨겼습니다.",
    ),
  );
  const bmi = ["Normal", "Normal Weight", "Overweight", "Obese"],
    tags = ["None", "Insomnia", "Sleep Apnea"];
  const palette = ["#89abff", "#efaaeb", "#65d7c9", "#ffc482"];
  const name = (x) =>
    t(
      { None: "无特定障碍", Insomnia: "失眠", "Sleep Apnea": "睡眠呼吸暂停" }[x] || x,
      x,
      { None: "해당 없음", Insomnia: "불면증", "Sleep Apnea": "수면무호흡증" }[x] || x,
    );
  const value = (arr) => (hours ? total(arr) : arr.length);
  const fmt = (x) => (hours ? x.toFixed(1) + " h" : String(x));
  const h = w < 480 ? 288 : 310,
    slim = w < 470,
    L = slim ? 80 : 114,
    R = w - (slim ? 78 : 117),
    gap = 27;
  const nodes = (names, index) =>
    names.map((k) => ({ k, val: value(data.filter((d) => d[index] === k)) })).filter((n) => n.val > 0);
  const left = nodes(bmi, 8),
    right = nodes(tags, 9);
  const scale = (h - 30 - (Math.max(left.length, right.length) - 1) * gap) / value(data);
  let bars = "",
    out = "",
    chosen;
  for (const side of [left, right]) {
    let y = (h - (side.length - 1) * gap - scale * value(data)) / 2;
    const first = side === left,
      x = first ? L - 7 : R,
      anchor = first ? "end" : "start";
    for (const n of side) {
      n.y = y;
      const height = n.val * scale,
        center = y + height / 2,
        pos = first ? L - 13 : R + 13;
      bars +=
        `<rect x="${x}" y="${y}" width="7" height="${height}" rx="1" fill="${first ? palette[bmi.indexOf(n.k)] : "#c8bdf8"}"/>` +
        label(pos, center - 2, name(n.k), anchor, `fill:#eaeefb;font-size:${slim ? 10 : 13}px`) +
        label(pos, center + 13, fmt(n.val), anchor, slim ? "font-size:10px" : "");
      y += height + gap;
    }
  }
  for (const a of left)
    for (const b of right) {
      const subset = data.filter((d) => d[8] === a.k && d[9] === b.k);
      if (!subset.length) continue;
      const key = bmi.indexOf(a.k) + "-" + tags.indexOf(b.k);
      const size = value(subset) * scale,
        y = a.y,
        Y = b.y,
        m = (L + R) / 2;
      const path = `M${L} ${y} C${m} ${y} ${m} ${Y} ${R} ${Y} v${size} C${m} ${Y + size} ${m} ${y + size} ${L} ${y + size}Z`;
      const desc = a.k + " → " + name(b.k);
      const ribbon = group(
        key,
        desc + " · " + fmt(value(subset)),
        `<path class="stream" d="${path}" fill="${palette[bmi.indexOf(a.k)]}" fill-opacity="${selection && selection !== key ? 0.19 : 0.64}"/>`,
      );
      if (selection === key) chosen = { desc, subset, ribbon };
      else out += ribbon;
      a.y += size;
      b.y += size;
    }
  $("plot").innerHTML = svg(w, h, out + (chosen?.ribbon || "") + bars);
  const set = chosen?.subset || data;
  detail(
    chosen
      ? t("选中连线", "Selected ribbon", "선택한 연결")
      : hours
        ? t("累计睡眠时长", "Total sleep duration", "누적 수면 시간")
        : t("记录总数", "Record count", "전체 기록 수"),
    (chosen ? "<h3>" + chosen.desc + "</h3>" : "") +
      num(fmt(value(set)).replace(" h", ""), hours ? unit() : countUnit()),
    chosen
      ? [
          [t("记录数占比", "Count share", "기록 수 비율"), pc(set.length, data.length)],
          [t("时长占比", "Hours share", "수면 시간 비율"), pc(total(set), total(data))],
        ]
      : [
          [t("失眠标签", "Insomnia", "불면증"), fmt(value(data.filter((d) => d[9] === "Insomnia")))],
          [
            t("呼吸暂停标签", "Sleep apnea", "수면무호흡증"),
            fmt(value(data.filter((d) => d[9] === "Sleep Apnea"))),
          ],
        ],
    hours
      ? t(
          "沿用 2023 年口径。每条记录按睡眠小时数加权，睡得越久，对线宽的贡献越大。",
          "The 2023 method weights each record by hours slept. Longer sleep contributes more width.",
          "2023년 버전처럼 수면 시간을 합산합니다. 수면 시간이 긴 기록일수록 띠의 폭에 더 크게 반영됩니다.",
        )
      : t(
          "新版按记录数决定线宽，每条权重相同。切换到「累计时长」可对照 2023 年的算法。",
          "Each record has equal weight. Switch to Hours to compare with the 2023 method.",
          "기록 한 건마다 같은 폭을 부여합니다. ‘누적 시간’을 선택하면 2023년의 계산 방식과 비교할 수 있습니다.",
        ),
  );
}
function story() {
  $("storyText").innerHTML = `
  <div class="story-year">DREAMCATCHER HOLO</div>
  <h2 id="storyTitle">${t("从静态图表到睡眠图谱", "From notebook to Sleep Atlas", "정적인 차트에서 수면 지도로")}</h2>
  <h3>${t("2023 · 用 Python 探索睡眠数据", "2023 · Exploring sleep data in Python", "2023 · Python으로 수면 데이터 탐색하기")}</h3>
  <p>${t("原始 Jupyter Notebook 用 pandas 清理字段，用 Seaborn 绘制散点图与聚类热图，再用 pyecharts 连接 BMI 分类和睡眠障碍标签。374 条记录只有 103 组不同的年龄和时长。例如，37 岁、7.2 小时的位置上重叠了 13 条记录。", "The original Jupyter notebook used pandas for cleanup, Seaborn for scatterplots and a clustered heatmap, and pyecharts for a Sankey diagram. The 374 records occupy just 103 distinct age–duration coordinates. One dot at age 37 and 7.2 hours hides 13 records.", "원본 Jupyter Notebook에서는 pandas로 데이터를 정리하고 Seaborn으로 산점도와 군집 히트맵을 그렸습니다. BMI 분류와 수면 장애 유형은 pyecharts의 생키 다이어그램으로 연결했습니다. 기록은 374건이지만 나이와 수면 시간의 조합은 103개뿐입니다. 37세, 7.2시간에 해당하는 점 하나에는 기록 13건이 겹쳐 있었습니다.")}</p>
  <figure><img src="${archiveImage}" alt="${t("原始年龄与睡眠时长散点图", "Original scatterplot of age and sleep duration", "나이와 수면 시간을 나타낸 원본 산점도")}"><figcaption>${t("2023 年 11 月 24 日提交的 Notebook 原图", "Original notebook output · 24 November 2023", "2023년 11월 24일에 올린 노트북의 원본 차트")}</figcaption></figure>
  <h3>${t("2026 · 让重叠的记录看得见", "2026 · Making overlapping records visible", "2026 · 한 점에 겹친 기록 드러내기")}</h3>
  <p>${t("新版用圆的面积表示相同坐标上有多少条记录，颜色展示性别构成。按年龄或性别筛选，七项指标的相关系数也会随之重算。", "The new plot scales bubble area by record count and uses colour to show the gender split at each coordinate. Age and gender filters also recompute correlations for seven measures.", "같은 좌표의 기록 수를 원의 면적으로, 성별 구성은 색상으로 표현했습니다. 연령이나 성별을 선택하면 일곱 가지 지표의 상관계수도 다시 계산됩니다.")}</p>
  <p>${t("旧桑基图把睡眠时长相加，时长较长的记录占据更宽的连线。新版默认让每条记录占同样的宽度，并保留旧算法供对照。", "The original Sankey summed sleep hours, giving longer durations more width. The new default counts each record equally and keeps the original weighting for comparison.", "기존 생키 다이어그램은 수면 시간을 합산해 오래 잔 기록이 띠의 폭에 더 크게 반영됐습니다. 새 버전은 기본적으로 기록마다 같은 가중치를 부여하고, 기존 방식도 함께 제공해 비교할 수 있습니다.")}</p>
  <h3>${t("数据从哪里来？", "Where did the data come from?", "데이터는 어디에서 왔나요?")}</h3>
  <p>${t("原仓库没有附 CSV。新版补入 Laksika Tharmalingam 的合成示例数据（CC0）。全部 374 条记录的 BMI 分类、睡眠障碍标签和时长均与旧图保存的明细逐行吻合。其他字段取自补入的 CSV，无法逐行核验。", "The original repository omitted its CSV. A synthetic dataset by Laksika Tharmalingam (CC0) supplies the new edition. BMI category, disorder label and duration match the archived Sankey for all 374 rows. The remaining fields come from the replacement CSV and cannot be fully verified against the original.", "원본 저장소에는 CSV 파일이 없어 Laksika Tharmalingam이 공개한 합성 데이터(CC0)를 사용했습니다. 374건 모두 BMI 분류, 수면 장애 유형, 수면 시간이 원본 차트에 저장된 값과 행별로 일치했습니다. 나머지 항목은 새로 확보한 CSV에서 가져왔으며 원본과 전부 대조할 수는 없었습니다.")}</p>
  <p>${t("「我的睡眠」支持本机导入 Apple 健康文件、CSV 和手填记录。个人趋势与示例分开计算，不自动同步设备。合成数据中的关系不能用来推断个人健康状况。2026 年版的开发与测试由 Codex 辅助完成。", "My sleep processes Apple Health exports, CSV and manual entries locally, separately from the sample. It does not sync with devices. Synthetic associations cannot describe an individual’s health. Codex assisted with the 2026 implementation and testing.", "내 수면에서는 Apple 건강 내보내기 파일, CSV 및 직접 입력한 기록을 기기에서 처리합니다. 예시와 분리하여 계산하고 기기와 자동 동기화하지 않습니다. 합성 데이터에서 관찰한 관계로 개인의 건강 상태를 판단할 수 없습니다. 2026년 버전의 개발과 테스트에는 Codex를 활용했습니다.")}</p>
  <p><a target="_blank" rel="noreferrer" href="https://github.com/Maria0413/DreamCatcher-Holo-sleep_health/tree/60d72b6c690f970f77fdfe77021f360202af6438">${t("查看 2023 年原始提交", "View the 2023 commit", "2023년 원본 커밋 보기")} ↗</a></p>`;
  $("story").showModal();
  $("story").scrollTop = 0;
}
$("history").onclick = story;
$("close").onclick = () => $("story").close();
$("story").onclick = (e) => {
  if (e.target === $("story")) $("story").close();
};
$("lang").onchange = () => {
  location.hash = $("lang").value + (inDiary() ? "-my" : "");
};
window.addEventListener("hashchange", () => {
  lang = locale();
  en = lang === "en";
  init();
  drawSky();
  if ($("story").open) story();
});
$("views").onclick = (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  view = +b.dataset.view;
  selection = "";
  draw();
};
$("age").onchange = $("sex").onchange = () => {
  selection = "";
  draw();
};
$("reset").onclick = () => {
  $("age").value = $("sex").value = "0";
  selection = "";
  draw();
};
$("legend").onclick = (e) => {
  const b = e.target.closest("[data-weight]");
  if (!b) return;
  hours = !!+b.dataset.weight;
  draw();
  $("legend").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
};
$("plot").onclick = (e) => {
  const b = e.target.closest("[data-key]");
  if (!b) return;
  selection = b.dataset.key === selection ? "" : b.dataset.key;
  draw();
  $("plot").querySelector(`[data-key="${b.dataset.key}"]`).focus({ preventScroll: true });
};
$("plot").onkeydown = (e) => {
  const b = e.target.closest("[data-key]");
  if (!b) return;
  if (["Enter", " "].includes(e.key)) {
    e.preventDefault();
    b.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    return;
  }
  const jump = view === 1 ? 7 : 1;
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: jump, ArrowUp: -jump }[e.key];
  if (!step) return;
  e.preventDefault();
  const items = [...$("plot").querySelectorAll("[data-key]")];
  if (view !== 1)
    items.sort((a, b) => a.dataset.key.localeCompare(b.dataset.key, "en", { numeric: true }));
  const next = items[(items.indexOf(b) + step + items.length) % items.length];
  b.tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
};
$("download").onclick = () => {
  const fields =
    "Age,Sleep Duration,Quality of Sleep,Physical Activity Level,Stress Level,Heart Rate,Daily Steps,Gender,BMI Category,Sleep Disorder";
  const csv = [fields, ...filtered().map((row) => row.join(","))].join("\r\n") + "\r\n";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = "SleepAtlas-synthetic-" + filtered().length + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

// A deterministic, locally drawn night landscape. The artwork does not encode data.
function drawSky() {
  const canvas = $("sky"),
    c = canvas.getContext("2d"),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  const d = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * d;
  canvas.height = h * d;
  c.scale(d, d);
  let seed = 123;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const tiny = w < 600,
    x = w * (tiny ? 0.817 : 0.756),
    y = h * (tiny ? 0.347 : 0.42),
    r = Math.min(h * 0.219, w * 0.09);
  const fill = (color) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
  };
  function glow(cx, cy, radius, a, b) {
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    fill(g);
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    c.fill();
  }
  function star(x, y, size, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - size);
    for (let i = 0; i < 4; i++) {
      let a = (i * Math.PI) / 2;
      c.quadraticCurveTo(
        x + Math.sin(a + 0.785) * size * 0.12,
        y - Math.cos(a + 0.785) * size * 0.12,
        x + Math.cos(a) * size,
        y + Math.sin(a) * size,
      );
    }
    c.fill();
  }
  fill("#0e1835");
  glow(x, h * 1.05, h * 1.78, "#7779bc", "#34478b00");
  glow(x, h * 0.93, h * 0.78, "#f5b9a5", "#c7a4d100");
  glow(w * 0.98, h * 0.82, h * 1.15, "#535e9a", "#34447a00");
  for (let i = 0; i < w * 0.78; i++)
    dot(rand() * w, rand() * h, rand() ** 3 * 1.06 + 0.22, `rgba(227,232,255,${rand() * 0.7 + 0.1})`);
  // Fine orbital lines, with a few fixed stars along each arc.
  c.save();
  c.translate(x, y);
  c.rotate(-0.21);
  for (const [rx, ry, alpha] of [
    [5.2, 1.04, 0.32],
    [3.95, 1.52, 0.17],
    [2.48, 2.47, 0.21],
  ]) {
    c.beginPath();
    c.ellipse(0, 0, rx * r, ry * r, 0, 0, Math.PI * 2);
    c.strokeStyle = `rgba(255,228,187,${alpha})`;
    c.lineWidth = 0.8;
    c.stroke();
    for (let i = 0; i < 9; i++) {
      const a = rand() * 6.28;
      dot(Math.cos(a) * rx * r, Math.sin(a) * ry * r, i % 3 === 0 ? 2.2 : 0.9, "#ffe2bc");
    }
  }
  c.restore();
  for (const [dx, dy, s] of [
    [-2.1, -0.8, 6],
    [2.8, -1.4, 8],
    [1.78, 0.45, 4],
    [-4.7, 0.64, 5],
    [4.1, -0.22, 5],
    [-1.3, -1.66, 3],
  ])
    star(x + dx * r, y + dy * r, s, "#ffe4ac");
  glow(x, y, 2.25 * r, "#ffcb803e", "#ffce8b00");
  // Cut a crescent from a textured warm disc on an isolated canvas.
  const moon = document.createElement("canvas");
  moon.width = moon.height = 440;
  const m = moon.getContext("2d");
  m.translate(220, 220);
  m.beginPath();
  m.arc(0, 0, 213, 0, 2 * Math.PI);
  m.clip();
  const g = m.createLinearGradient(0, -200, 0, 200);
  g.addColorStop(0, "#fff6ce");
  g.addColorStop(1, "#ffcf89");
  m.fillStyle = g;
  m.fillRect(-220, -220, 440, 440);
  for (let i = 0; i < 8500; i++) {
    m.beginPath();
    m.fillStyle = rand() > 0.52 ? "#fffae526" : "#c8964d22";
    m.arc(rand() * 440 - 220, rand() * 440 - 220, rand() ** 4 * 6 + 0.5, 0, Math.PI * 2);
    m.fill();
  }
  m.globalCompositeOperation = "destination-out";
  m.beginPath();
  m.arc(86, -67, 204, 0, 2 * Math.PI);
  m.fillStyle = "black";
  m.fill();
  c.shadowColor = "#ffdb8f91";
  c.shadowBlur = r * 0.48;
  c.drawImage(moon, x - r, y - r, 2 * r, 2 * r);
  c.shadowBlur = 0;
  star(x + r * 0.46, y - r * 0.25, r * 0.21, "#fff1c3");
  star(x + r * 0.79, y + r * 0.04, r * 0.07, "#fff1c3");
  // Layered mountain silhouettes with multi-scale ridge noise.
  ["#555681", "#393f70", "#252f59", "#172347", "#0c1530"].forEach((color, i) => {
    const noise = Array.from({ length: Math.ceil(w / 3) + 2 }, () => rand() - 0.5);
    const f = (u, s) => {
      const a = u / s,
        k = Math.floor(a);
      return noise[k] + (noise[k + 1] - noise[k]) * (a - k);
    };
    c.beginPath();
    c.moveTo(0, h);
    for (let u = 0; u <= w; u += 1) {
      const b =
        0.67 +
        i * 0.068 +
        0.048 * Math.sin(u / 69 + 3 * i) +
        0.11 * Math.cos((u - x) / 127 + i * 0.51) +
        f(u, 65) * 0.17 +
        f(u, 19) * 0.075 +
        f(u, 7) * 0.031 +
        f(u, 3) * 0.013;
      c.lineTo(u, b * h);
    }
    c.lineTo(w, h);
    c.fillStyle = color;
    c.fill();
  });
  const fade = c.createLinearGradient(0, 0, w, 0);
  fade.addColorStop(0, "#0b1227fe");
  fade.addColorStop(0.28, "#0b1227dd");
  fade.addColorStop(tiny ? 0.79 : 0.66, "#0b122700");
  fill(fade);
  const floor = c.createLinearGradient(0, h * 0.75, 0, h);
  floor.addColorStop(0, "#090f2000");
  floor.addColorStop(1, "#090f20");
  fill(floor);
}
let timer;
window.addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    drawSky();
    if (!inDiary()) draw();
  }, 90);
});
