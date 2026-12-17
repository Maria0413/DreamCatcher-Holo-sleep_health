// Diary mode has no persistent store. Dates, times and numbers come only from
// validated records. Device names may include arbitrary text: use Option.text.
const inDiary = () => location.hash.endsWith("-my");
const localDay = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const dayAt = (last, offset) =>
  new Date(Date.parse(last + "T00:00:00Z") + offset * 86400000).toISOString().slice(0, 10);
const duration = (m) => {
  m = Math.round(m);
  return (
    Math.floor(m / 60) +
    t(" 小时 ", " h ", "시간 ") +
    String(m % 60).padStart(2, "0") +
    t(" 分", " min", "분")
  );
};
let diary = [],
  incoming = null,
  readId = 0,
  busy = false,
  clocks = false,
  pageNo = 0,
  span = 14;
function renderMode() {
  const mine = inDiary();
  $("demoMode").textContent = t("示例图谱", "Sample atlas", "예시 데이터");
  $("myMode").textContent = t("我的睡眠", "My sleep", "내 수면");
  $("myMode").setAttribute("aria-pressed", mine);
  $("demoMode").setAttribute("aria-pressed", !mine);
  $("personal").hidden = !mine;
  $("explore").hidden = mine;
  $("source").hidden = mine;
  if (!mine) return;
  $("kicker").textContent = "SLEEP ATLAS   /   PERSONAL";
  $("title").innerHTML = t("我的睡眠<i>My Sleep</i>", "My <i>Sleep</i>", "내 수면<i>My Sleep</i>");
  $("lead").textContent = t(
    "从 Apple「健康」导入，或手动记一晚。看看每天睡了多久，最近两周差多少。",
    "Import Apple Health data or log a night. Explore daily totals and compare two weeks.",
    "Apple 건강 데이터를 가져오거나 직접 기록하고, 일별 수면 시간과 지난주 대비 변화를 확인하세요.",
  );
  $("privacy").innerHTML =
    icon("info") +
    "<span>" +
    t(
      "记录仅在当前页面处理，不上传。刷新或关闭前，请导出 CSV 保存，下次可重新导入。",
      "Processed only in this page. No uploads. Export a CSV before refreshing or closing to restore your log next time.",
      "기록은 현재 페이지에서만 처리되며 업로드되지 않습니다. 새로고침하거나 닫기 전에 CSV로 저장하면 다음에 다시 불러올 수 있습니다.",
    ) +
    "</span>";
  renderImport();
  renderManual();
  renderReport();
  help();
}
$("demoMode").onclick = () => (location.hash = lang);
$("myMode").onclick = () => (location.hash = lang + "-my");
function help() {
  $("help").innerHTML =
    `<details><summary>${t("睡眠记录从哪里来？", "Where do I find sleep data?", "수면 기록은 어디에서 확인하나요?")}</summary>
 <p>${t("先在 iPhone 的「健康」里搜索「睡眠」，按日查看实际睡眠时长。只有睡眠计划或卧床时间时，无法还原当时真正睡了多久。", "Search for Sleep in Health on iPhone. Check time asleep for a day. A schedule or time in bed alone cannot tell you how long you slept.", "iPhone 건강 앱에서 ‘수면’을 검색하고 일별 수면 시간을 확인하세요. 수면 일정이나 침대에 있던 시간만으로 실제 수면 시간을 알 수 없습니다.")}</p>
 <p>${t("戴 Apple Watch 睡觉前，在 iPhone 的 Watch App → 我的手表 → 睡眠，开启「通过 Apple Watch 跟踪睡眠」。已有其他设备写入「健康」的睡眠记录也可以尝试导入。", "For Apple Watch, open Watch → My Watch → Sleep on iPhone, enable Track Sleep with Apple Watch and wear it overnight. Other apps may also write sleep records to Health.", "iPhone의 Watch 앱 → 나의 시계 → 수면에서 ‘Apple Watch로 수면 추적’을 켜고 시계를 착용한 채 주무세요. 다른 앱에서 건강 앱에 저장한 수면 기록도 가져올 수 있습니다.")}</p>
 <p>${t("只想记录一天，直接填「睡眠时长」即可。没有设备时，可以根据入睡和醒来时间估算。CSV 每行一个醒来日期，例如 2026-01-02,450 表示睡了 7 小时 30 分。", "For a single day, enter time asleep. Without a tracker you can estimate from sleep and wake times. In CSV, use one wake date per row. 2026-01-02,450 means 7 h 30 min.", "하루씩 수면 시간을 직접 입력하거나 잠든 시각과 기상 시각으로 추정하세요. CSV는 기상일마다 한 줄씩 입력합니다. 2026-01-02,450은 7시간 30분을 뜻합니다.")}</p>
 <p>${t("手机本地导出包含其他健康项目，请勿发给别人。也可以在电脑下载本应用的 index.html，断网后打开并导入。", "Keep the full health export private. For offline use, download index.html on a computer, disconnect and open the file locally.", "건강 내보내기 파일에는 다른 건강 정보도 들어 있습니다. 다른 사람에게 보내지 마세요. 컴퓨터에서 index.html을 내려받은 후 인터넷을 끊고 열어도 됩니다.")}</p></details>`;
}
function csvDownload(filename, content) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
function problem(err) {
  const key = err.message;
  const messages = {
    date: t(
      "请用 YYYY-MM-DD 填写有效的醒来日期。",
      "Use a valid wake date in YYYY-MM-DD format.",
      "기상일을 YYYY-MM-DD 형식으로 확인하세요.",
    ),
    duplicate: t(
      "同一天有重复记录，请先合并为一行。",
      "Combine duplicate dates into a single row.",
      "같은 날짜의 기록을 한 행으로 합쳐 주세요.",
    ),
    duration: t(
      "请检查时长，须在 1 分钟到 24 小时之间。",
      "Enter 1 minute to 24 hours of sleep.",
      "수면 시간은 1분에서 24시간 사이여야 합니다.",
    ),
    time: t(
      "请填写不同的入睡和醒来时间，格式为 HH:MM。",
      "Enter two different times in HH:MM format.",
      "서로 다른 두 시각을 HH:MM 형식으로 입력하세요.",
    ),
    header: t(
      "请使用模板列名 sleep_date 和 sleep_minutes。",
      "Use the template headers sleep_date and sleep_minutes.",
      "템플릿의 sleep_date, sleep_minutes 열을 사용하세요.",
    ),
    empty: t(
      "未找到睡着的记录。请检查「健康」里是否只有卧床时间或睡眠计划，也可以手动填写。",
      "No time asleep found. Check whether Health only has time in bed or a schedule, or enter sleep manually.",
      "수면 기록이 없습니다. 침대에 있던 시간이나 일정만 있는지 확인하거나 직접 입력하세요.",
    ),
    unsupported: t(
      "此浏览器无法解压。请在「文件」里解压，选择主 XML 文件，或换新版浏览器。",
      "Unzip in Files and select the main XML, or try a newer browser.",
      "파일 앱에서 압축을 풀고 기본 XML을 선택하거나 최신 브라우저를 사용하세요.",
    ),
    large: t(
      "文件过大，请改用只包含每日睡眠时长的 CSV。",
      "File too large. Use a daily sleep CSV instead.",
      "파일이 너무 큽니다. 일별 수면 시간 CSV를 사용하세요.",
    ),
    invalid: t(
      "无法读取，请检查 CSV、Apple 健康 ZIP 或解压后的主 XML 文件。",
      "Check your CSV, Apple Health ZIP or extracted main XML file.",
      "CSV, Apple 건강 ZIP 또는 압축을 푼 기본 XML을 확인하세요.",
    ),
  };
  return (
    (err.line ? t("第 " + err.line + " 行 · ", "Line " + err.line + " · ", err.line + "행 · ") : "") +
    (Object.hasOwn(messages, key) ? messages[key] : messages.invalid)
  );
}
function renderImport() {
  $("importer").innerHTML = `
 <div class="entryTitle"><h2>${t("从 Apple「健康」导入", "Import from Apple Health", "Apple 건강에서 가져오기")}</h2><small>ZIP · XML · CSV</small></div>
 <ol><li>${t("iPhone「健康」→ 右上角头像 → 导出所有健康数据。", "In Health on iPhone, tap your profile picture → Export All Health Data.", "iPhone 건강 앱 → 프로필 사진 → 모든 건강 데이터 내보내기.")}</li>
 <li>${t("选择「存储到文件」→「我的 iPhone」。回到这里选择保存的 ZIP，无需先解压。", "Save to Files → On My iPhone. Come back and choose the ZIP file directly.", "‘파일에 저장’ → ‘나의 iPhone’에 저장한 뒤 여기에서 ZIP 파일을 선택하세요.")}</li></ol>
 <input id="pick" type="file" hidden accept=".csv,.xml,.zip,text/csv,text/xml,application/xml,application/zip">
 <div class="actions"><button class="primary" id="choose">${t("选择本机文件", "Choose local file", "파일 선택")}</button>
 <button id="template">${icon("down")}${t("下载 CSV 模板", "CSV template", "CSV 양식")}</button></div>
 <p class="muted">${t("健康导出包还包含其他隐私信息。请留在本机，无需分享。", "The export includes other sensitive health data. Keep it on your device.", "내보낸 파일에는 다른 건강 정보도 들어 있습니다. 기기에만 보관하세요.")}</p>
 <div id="stage" role="status"></div>`;
  $("choose").onclick = () => $("pick").click();
  $("template").onclick = () => csvDownload("SleepAtlas-template.csv", "sleep_date,sleep_minutes\r\n");
  $("pick").onchange = () => {
    const file = $("pick").files[0];
    $("pick").value = "";
    if (file) readFile(file);
  };
  preview();
}
async function readFile(file) {
  const id = ++readId;
  busy = true;
  incoming = null;
  preview();
  try {
    let list;
    const csv = /\.csv$/i.test(file.name);
    if (csv) {
      if (file.size > 5 * 1024 * 1024) throw Error("large");
      list = parseSleepCSV(await file.text());
    } else
      list = await readApple(file, (f) => {
        if (id !== readId) throw Error("cancel");
        if ($("reading")) $("reading").value = f;
      });
    if (id !== readId) return;
    const groups = new Map();
    for (const r of list) {
      if (!groups.has(r.source)) groups.set(r.source, []);
      groups.get(r.source).push(r);
    }
    incoming = { groups, csv, index: groups.size === 1 ? 0 : -1 };
    busy = false;
    preview();
  } catch (e) {
    if (id !== readId) return;
    busy = false;
    preview();
    $("stage").textContent = problem(e);
  }
}
function cancelImport() {
  readId++;
  busy = false;
  incoming = null;
  preview();
}
function preview() {
  const stage = $("stage");
  $("choose").disabled = busy || !!incoming;
  stage.replaceChildren();
  if (!busy && !incoming) return;
  const cancel = `<button id="cancelImport">${t("取消", "Cancel", "취소")}</button>`;
  if (busy) {
    stage.innerHTML = `<div class="actions">${t("正在本机读取…", "Reading locally…", "기기에서 읽는 중…")} <progress id="reading" max="1"></progress>${cancel}</div>`;
  } else {
    const { groups, index, csv } = incoming;
    stage.innerHTML = `<label ${csv ? "hidden" : ""}>${t("选择一个来源，避免重复计算", "Choose one source to avoid double counting", "중복을 피하려면 출처를 하나만 선택하세요")}<select id="device"></select></label>
 <p id="checkImport"></p>
 <div class="actions"><button class="primary" id="confirmImport">${t("导入并分析", "Import & analyse", "가져와 분석하기")}</button>${cancel}</div>`;
    const device = $("device");
    if (groups.size > 1) device.add(new Option(t("请选择来源", "Choose a source", "출처 선택"), "-1"));
    let i = 0;
    for (const [name, list] of groups)
      device.add(new Option(name + " (" + list.length + ")", String(i++)));
    device.value = String(index);
    device.onchange = () => {
      incoming.index = Number(device.value);
      preview();
    };
    const series = [...groups.values()][index];
    $("confirmImport").disabled = !series;
    if (series) {
      const dates = new Set(diary.map((r) => r.date)),
        duplicates = series.filter((r) => dates.has(r.date)).length;
      $("checkImport").textContent =
        series[0].date +
        " – " +
        series[series.length - 1].date +
        " · " +
        t(
          `${series.length} 天。将替换 ${duplicates} 条同日记录，其余保留。`,
          `${series.length} days. ${duplicates} matching dates will be replaced. Other dates stay.`,
          `${series.length}일. 중복된 ${duplicates}일은 교체하고 나머지는 유지합니다.`,
        ) +
        (csv
          ? ""
          : t(
              " 按醒来日汇总，含小睡，不计清醒和仅卧床时段。",
              " Totals include naps by wake date and exclude awake or in-bed-only intervals.",
              " 기상일 기준으로 낮잠을 포함하고 깨어 있거나 침대에만 있던 시간은 제외합니다.",
            ));
      $("confirmImport").onclick = () => {
        mergeDays(series.map((r) => ({ ...r, source: csv ? "CSV" : "Apple" })));
        cancelImport();
      };
    }
  }
  $("cancelImport").onclick = cancelImport;
}
function mergeDays(records) {
  const dates = new Map(diary.map((r) => [r.date, r]));
  for (const r of records) dates.set(r.date, r);
  diary = [...dates.values()].sort((a, b) => a.date.localeCompare(b.date));
  pageNo = 0;
  renderReport();
  preview();
  $("report").scrollIntoView({ block: "start" });
}
function renderManual() {
  const prev = (id) => $(id)?.value || "";
  const day = prev("day") || localDay(),
    h = prev("hrs"),
    m = prev("mins"),
    bed = prev("bed"),
    wake = prev("wake");
  $("manual").innerHTML = `
 <div class="entryTitle"><h2>${t("手动记一晚", "Log a night", "하루 기록하기")}</h2>
 <div class="toggle"><button id="byDuration" aria-pressed="${!clocks}">${t("填时长", "Duration", "시간 입력")}</button><button id="byClock" aria-pressed="${clocks}">${t("按时间估算", "Estimate", "시각으로 추정")}</button></div></div>
 <form id="night" autocomplete="off">
 <label>${t("醒来日期", "Wake date", "기상일")}<input type="date" id="day" max="${localDay()}" required></label>
 <div class="times">${
   clocks
     ? `<label>${t("入睡时间", "Fell asleep", "잠든 시각")}<input id="bed" type="time" required></label>
 <label>${t("醒来时间", "Woke up", "기상 시각")}<input id="wake" type="time" required></label>`
     : `<label>${t("小时", "Hours", "시간")}<input type="number" inputmode="numeric" id="hrs" placeholder="7" min="0" max="24" required></label>
 <label>${t("分钟", "Minutes", "분")}<input type="number" inputmode="numeric" id="mins" placeholder="00" min="0" max="59"></label>`
 }</div>
 <button type="submit" id="addNight" class="primary">${t("添加并分析", "Add & analyse", "기록하고 분석하기")}</button>
 <p class="muted">${clocks ? t("自动计算跨午夜时长，未扣除夜间清醒时间，标为估算。", "Clock span only, including time awake. Marked as estimated.", "자정을 넘겨도 계산됩니다. 중간에 깬 시간이 포함된 추정치입니다.") : t("可照填「健康」→「睡眠」的当日睡眠时长，空白分钟按 0 计。", "Copy time asleep for the day from Health → Sleep. Blank minutes count as zero.", "건강 → 수면에서 그날의 수면 시간을 확인하세요. 분을 비워 두면 0분으로 계산합니다.")}</p>
 <div id="manualError" role="alert"></div></form>`;
  $("day").value = day;
  if (clocks) {
    $("bed").value = bed;
    $("wake").value = wake;
  } else {
    $("hrs").value = h;
    $("mins").value = m;
  }
  $("byClock").onclick = () => {
    clocks = true;
    renderManual();
  };
  $("byDuration").onclick = () => {
    clocks = false;
    renderManual();
  };
  $("night").onsubmit = (e) => {
    e.preventDefault();
    const date = $("day").value;
    try {
      const [record] = parseSleepCSV(
        "sleep_date,sleep_minutes,bedtime,wake_time\n" +
          date +
          "," +
          (clocks
            ? "," + $("bed").value + "," + $("wake").value
            : +$("hrs").value * 60 + +$("mins").value + ",,"),
      );
      if (
        diary.some((r) => r.date === date) &&
        !confirm(
          t(
            "替换这一天原有的记录？",
            "Replace the existing record for this date?",
            "이 날짜의 기존 기록을 바꿀까요?",
          ),
        )
      )
        return;
      record.source = "Manual";
      mergeDays([record]);
      $("night").reset();
      $("day").value = localDay();
      $("manualError").textContent = "";
    } catch (err) {
      $("manualError").textContent = problem({ message: err.message });
    }
  };
}
function renderReport() {
  const area = $("report"),
    log = $("log");
  area.replaceChildren();
  log.replaceChildren();
  if (!diary.length) return;
  const latest = diary[diary.length - 1].date,
    first = dayAt(latest, 1 - span);
  const subset = diary.filter((r) => r.date >= first),
    s = sleepSummary(subset),
    all = sleepSummary(diary);
  const dates = new Map(subset.map((r) => [r.date, r])),
    max = Math.ceil(s.max / 120) * 120;
  const days = Array.from({ length: span }, (_, i) => dayAt(first, i));
  const delta = all.delta === null ? null : Math.round(all.delta);
  const compare =
    delta === null
      ? t(
          "两个 7 天区间各有至少 3 天记录后，再比较日均时长。",
          "A comparison needs at least three recorded days in each seven-day window.",
          "각 7일 구간에 기록이 3일 이상 있어야 비교할 수 있습니다.",
        )
      : t(
          `最近 7 天平均每天比前 7 天${delta === 0 ? "没有变化" : (delta > 0 ? "多睡 " : "少睡 ") + Math.abs(delta) + " 分钟"}。`,
          delta === 0
            ? "Average duration was unchanged across the two weeks."
            : `Daily average was ${Math.abs(delta)} min ${delta > 0 ? "higher" : "lower"} over the last seven days than in the previous seven.`,
          delta === 0
            ? "두 주의 일평균 수면 시간이 같습니다."
            : `최근 7일의 일평균 수면 시간이 이전 7일보다 ${Math.abs(delta)}분 ${delta > 0 ? "늘었습니다" : "줄었습니다"}.`,
        );
  const est = subset.filter((r) => r.estimated).length;
  area.innerHTML = `
 <div class="entryTitle"><h2>${t("睡眠时长趋势", "Sleep duration", "수면 시간 추이")}</h2>
 <div class="toggle">${[7, 14, 30].map((n) => `<button data-span="${n}" aria-pressed="${n === span}">${n}${t(" 天", " d", "일")}</button>`).join("")}</div></div>
 <div class="metrics">
 ${[
   [t("日均睡眠", "Daily average", "하루 평균"), duration(s.mean)],
   [t("中位数", "Median", "중앙값"), duration(s.median)],
   [t("最短", "Shortest", "최단"), duration(s.min)],
   [t("最长", "Longest", "최장"), duration(s.max)],
 ]
   .map(([k, v]) => `<div><small>${k}</small><strong>${v}</strong></div>`)
   .join("")}
 </div>
 <div class="rangeNote">${first} – ${latest} · ${t(`记录 ${s.count}/${span} 天，含 ${est} 天估算。缺失日期不计入平均值。`, `${s.count}/${span} days recorded, ${est} estimated. Missing days are excluded.`, `${span}일 중 ${s.count}일 기록, 추정치 ${est}일 포함. 누락일은 평균에서 제외합니다.`)}</div>
 <div class="trend"><div class="scale"><span>${max / 60} h</span><span>${max / 120} h</span><span>0</span></div>
 <div class="bars" style="--days:${span}">${days
   .map((day, i) => {
     const r = dates.get(day),
       text = day + " · " + (r ? duration(r.minutes) : t("无记录", "No record", "기록 없음"));
     return `<button data-day="${day}" title="${text}" aria-label="${text}" aria-pressed="${day === latest}"><i class="${r ? (r.estimated ? "est" : "filled") : "missing"}" style="height:${r ? (r.minutes / max) * 100 : 1}%"></i>${i % Math.ceil(span / 6) === 0 ? `<span>${day.slice(5).replace("-", "/")}</span>` : ""}</button>`;
   })
   .join("")}</div></div>
 <div id="readout" aria-live="polite"></div>
 <div class="compare"><strong>${t("两周对照", "Two-week comparison", "2주 비교")}</strong> · ${compare}
 <p class="muted">${dayAt(latest, -6)} – ${latest} (${all.recentCount}/7) &nbsp; · &nbsp; ${dayAt(latest, -13)} – ${dayAt(latest, -7)} (${all.previousCount}/7)</p></div>
 <div class="actions"><button class="primary" id="backup">${icon("down")}${t("导出全部记录 CSV", "Export all records", "전체 기록 CSV 저장")}</button>
 <button id="clearAll">${t("清空本页记录", "Clear this session", "현재 기록 지우기")}</button></div>`;
  function choose(day) {
    const r = dates.get(day);
    area
      .querySelectorAll("[data-day]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.day === day));
    $("readout").textContent =
      day +
      " · " +
      (r
        ? duration(r.minutes) +
          (r.estimated ? t("（估算）", " (estimate)", " (추정)") : "") +
          (r.bed && r.wake ? " · " + r.bed + " – " + r.wake : "")
        : t("无记录", "No record", "기록 없음"));
  }
  choose(latest);
  area.querySelectorAll("[data-day]").forEach((b) => (b.onclick = () => choose(b.dataset.day)));
  area.querySelectorAll("[data-span]").forEach(
    (b) =>
      (b.onclick = () => {
        span = +b.dataset.span;
        renderReport();
      }),
  );
  $("backup").onclick = () =>
    csvDownload(
      "SleepAtlas-diary.csv",
      [
        "sleep_date,sleep_minutes,bedtime,wake_time,estimated",
        ...diary.map((r) => [r.date, r.minutes, r.bed, r.wake, r.estimated ? 1 : 0].join(",")),
      ].join("\r\n") + "\r\n",
    );
  $("clearAll").onclick = () => {
    if (
      !confirm(
        t(
          "清空本页全部记录和待导入数据？请先导出要保留的记录。",
          "Clear all session and pending data? Export anything you need first.",
          "현재 기록과 가져오기 대기 데이터를 모두 지울까요? 필요한 내용은 먼저 저장하세요.",
        ),
      )
    )
      return;
    diary = [];
    cancelImport();
    $("manual").replaceChildren();
    renderMode();
  };
  renderLog();
}
function renderLog() {
  const entries = [...diary].reverse().slice(pageNo * 8, (pageNo + 1) * 8);
  $("log").innerHTML =
    `<div class="entryTitle"><h2>${t("全部记录", "All records", "전체 기록")} · ${diary.length}</h2><div class="actions">
 <button id="prevPage" ${pageNo ? "" : "disabled"}>← ${t("上一页", "Previous", "이전")}</button><button id="nextPage" ${(pageNo + 1) * 8 < diary.length ? "" : "disabled"}>${t("下一页", "Next", "다음")} →</button></div></div>
 ${entries.map((r) => `<div class="dayRow"><span>${r.date}</span><b>${duration(r.minutes)}</b><span>${r.estimated ? t("估算", "Estimated", "추정") : r.source === "Manual" ? t("手填", "Manual", "직접 입력") : r.source}</span><button data-remove="${r.date}">${t("移除", "Remove", "삭제")}</button></div>`).join("")}
 <p class="muted">${t("按醒来日期合计，含小睡。Apple 记录的起止时间仅对应最长一段。仅供个人回顾，不做诊断。", "Totals by wake date include naps. Apple times refer to the longest session. For personal reference only, not diagnosis.", "기상일 기준으로 낮잠을 포함합니다. Apple 시각은 가장 긴 수면 구간입니다. 개인 기록용이며 진단에 사용하지 마세요.")}</p>`;
  $("prevPage").onclick = () => {
    pageNo--;
    renderLog();
  };
  $("nextPage").onclick = () => {
    pageNo++;
    renderLog();
  };
  $("log")
    .querySelectorAll("[data-remove]")
    .forEach(
      (b) =>
        (b.onclick = () => {
          if (!confirm(t("移除这天的记录？", "Remove this record?", "이 기록을 삭제할까요?"))) return;
          diary = diary.filter((r) => r.date !== b.dataset.remove);
          pageNo = Math.max(0, Math.min(pageNo, Math.ceil(diary.length / 8) - 1));
          renderReport();
          preview();
        }),
    );
}
init();
drawSky();
