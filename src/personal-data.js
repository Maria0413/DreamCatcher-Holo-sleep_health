"use strict";

// One record per wake-up date. Only validated fields leave the parser, never
// source-file notes, identifiers, formulas, or untrusted column names.
function parseSleepCSV(text) {
  function fail(code, line) {
    const error = new Error(code);
    if (line !== undefined) error.line = line;
    throw error;
  }
  if (typeof text !== "string" || /[\0\uFFFD]/.test(text)) fail("invalid");
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!text.trim()) fail("empty");

  // Excel may use a semicolon or tab. The first unquoted separator in the
  // header establishes the dialect. Keep physical line numbers for errors.
  function* csvRows() {
    let separator,
      line = 1,
      start = 1,
      fields = [],
      value = "",
      quoted = false,
      closed = false;
    for (let i = 0; i <= text.length; i++) {
      const c = i === text.length ? "\n" : text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            value += '"';
            i++;
          } else {
            quoted = false;
            closed = true;
          }
        } else {
          if (c === "\n") line++;
          value += c;
        }
        continue;
      }
      if (!separator && ",;\t".includes(c)) separator = c;
      if (c === separator || c === "\n") {
        fields.push(value.trim());
        value = "";
        closed = false;
        if (c === "\n") {
          if (fields.length > 1 || fields[0]) yield { fields, start };
          fields = [];
          start = ++line;
        }
      } else if (c === '"' && !value.trim() && !closed) {
        quoted = true;
        value = "";
      } else if (closed) {
        if (c !== " ") fail("invalid", start);
      } else if (c === '"') fail("invalid", start);
      else value += c;
    }
    if (quoted) fail("invalid", start);
  }

  const aliases = {
    date: [
      "sleep_date",
      "date",
      "wake_date",
      "日期",
      "睡眠日期",
      "醒来日期",
      "起床日期",
      "날짜",
      "수면 날짜",
      "기상일",
      "기상 날짜",
    ],
    minutes: [
      "sleep_minutes",
      "minutes",
      "sleep_duration_minutes",
      "睡眠分钟",
      "睡眠时长(分钟)",
      "睡眠时间(分钟)",
      "睡眠时长(分)",
      "分钟",
      "수면 시간(분)",
      "수면(분)",
      "분",
    ],
    hours: [
      "sleep_hours",
      "hours",
      "sleep_duration_hours",
      "睡眠小时",
      "睡眠时长(小时)",
      "睡眠时间(小时)",
      "小时",
      "수면 시간(시간)",
      "수면(시간)",
      "시간",
    ],
    bed: [
      "bedtime",
      "bed_time",
      "sleep_start",
      "入睡时间",
      "就寝时间",
      "上床时间",
      "취침 시각",
      "취침 시간",
      "잠든 시간",
    ],
    wake: [
      "wake_time",
      "wake_up_time",
      "sleep_end",
      "起床时间",
      "醒来时间",
      "醒床时间",
      "기상 시각",
      "기상 시간",
      "깬 시간",
    ],
    estimated: ["estimated", "估算", "是否估算", "추정", "추정 여부"],
  };
  const normalize = (s) =>
    s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s_()\-]/g, "");
  const rows = csvRows();
  const header = rows.next().value;
  if (!header) fail("empty");
  const names = header.fields.map(normalize);
  const col = {};
  for (const [key, labels] of Object.entries(aliases)) {
    const accepted = new Set(labels.map(normalize));
    names.forEach((name, index) => {
      if (!accepted.has(name)) return;
      if (key in col) fail("header", header.start);
      col[key] = index;
    });
  }
  if (!("date" in col) || !("minutes" in col || "hours" in col || ("bed" in col && "wake" in col))) {
    fail("header", header.start);
  }

  const records = [],
    seen = new Set();
  for (const { fields, start } of rows) {
    if (fields.length !== names.length) fail("invalid", start);
    const read = (key) => fields[col[key]] || "";
    // An explicit year first avoids interpreting a day as a month. Reject
    // automatic calendar rollovers such as February 30 becoming March 2.
    const parts = /^(\d{4})([-/])(\d{1,2})\2(\d{1,2})$/.exec(read("date"));
    if (!parts || parts[1] === "0000") fail("date", start);
    const date = [parts[1], parts[3].padStart(2, "0"), parts[4].padStart(2, "0")].join("-");
    const day = new Date(date + "T00:00:00Z");
    if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) fail("date", start);
    if (seen.has(date)) fail("duplicate", start);
    seen.add(date);

    const clock = (s) => {
      if (!s) return "";
      if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(s)) fail("time", start);
      return s.padStart(5, "0");
    };
    const bed = clock(read("bed")),
      wake = clock(read("wake"));
    const m = read("minutes"),
      h = read("hours");
    const flag = read("estimated").toLowerCase();
    if (!["", "1", "0", "true", "false", "yes", "no"].includes(flag)) fail("invalid", start);
    let minutes,
      estimated = ["1", "true", "yes"].includes(flag);
    if (m || h) {
      // Reported sleep takes precedence over time in bed. Never add two
      // duration columns together or silently resolve conflicting values.
      if (m && !/^\d+$/.test(m)) fail("duration", start);
      if (h && (!/^\d+(\.\d+)?$/.test(h) || Number(h) > 24)) fail("duration", start);
      const hourMinutes = Math.round(Number(h) * 60);
      if (m && h && Number(m) !== hourMinutes) fail("duration", start);
      minutes = m ? Number(m) : hourMinutes;
    } else {
      if (!bed && !wake) fail("duration", start);
      if (!bed || !wake || bed === wake) fail("time", start);
      const toMinutes = (s) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
      minutes = (toMinutes(wake) - toMinutes(bed) + 1440) % 1440;
      estimated = true; // Clock span only, without wake periods or DST adjustments.
    }
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440) fail("duration", start);
    const record = { date, minutes, source: "CSV", bed, wake };
    if (estimated) record.estimated = true;
    records.push(record);
  }
  if (!records.length) fail("empty");
  return records.sort((a, b) => a.date.localeCompare(b.date));
}

// Input is a single series with one validated entry per wake date. Missing
// dates do not contribute zeroes. Keep fractional minutes until presentation.
function sleepSummary(records) {
  const count = records.length;
  const ordered = [...records].sort((a, b) => a.minutes - b.minutes || a.date.localeCompare(b.date));
  const meanOf = (items) => items.reduce((sum, item) => sum + item.minutes, 0) / items.length;
  const shortest = ordered[0],
    max = ordered[count - 1]?.minutes ?? null;
  const longest = ordered.find((item) => item.minutes === max);
  // UTC midnight is only a day index here. Consecutive wake dates must be
  // exactly one index apart even across time-zone or daylight-saving changes.
  const dayIndex = (r) => Date.parse(r.date + "T00:00:00Z") / 86400000;
  const last = records.reduce((end, item) => Math.max(end, dayIndex(item)), -Infinity);
  const recent = [],
    previous = [];
  for (const item of records) {
    const age = last - dayIndex(item);
    if (age < 7) recent.push(item);
    else if (age < 14) previous.push(item);
  }
  return {
    count,
    mean: count ? meanOf(records) : null,
    median: count
      ? (ordered[Math.floor((count - 1) / 2)].minutes + ordered[Math.floor(count / 2)].minutes) / 2
      : null,
    min: shortest?.minutes ?? null,
    max,
    shortDate: shortest?.date ?? null,
    longDate: longest?.date ?? null,
    delta: recent.length >= 3 && previous.length >= 3 ? meanOf(recent) - meanOf(previous) : null,
    previousCount: previous.length,
    recentCount: recent.length,
  };
}
