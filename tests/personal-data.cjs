// All fixtures are artificial. Run with node --test tests/personal-data.cjs.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const code = readFileSync(join(__dirname, "../src/personal-data.js"), "utf8");
const { parseSleepCSV: parse, sleepSummary: summary } = new Function(
  code + "\nreturn {parseSleepCSV, sleepSummary};",
)();

function rejects(text, message, line) {
  const expected = line ? { message, line } : { message };
  assert.throws(() => parse(text), expected);
}

test("English columns, UTF-8 BOM, sorting, and explicit sleep vs. time in bed", () => {
  const csv =
    "\uFEFFSleep Date,Sleep Minutes,Bedtime,Wake_time,Notes\r\n" +
    '2027-01-02,425,22:50,7:35,"private, ""notes""\r\nignored"\r\n' +
    '2027/1/1,420,,,"=1+1"\r\n';
  assert.deepEqual(parse(csv), [
    { date: "2027-01-01", minutes: 420, source: "CSV", bed: "", wake: "" },
    { date: "2027-01-02", minutes: 425, source: "CSV", bed: "22:50", wake: "07:35" },
  ]);
});
test("Chinese and Korean headings support explicit units", () => {
  assert.equal(parse("醒来日期,睡眠时长（小时）\n2028-02-29,7.25")[0].minutes, 435);
  assert.equal(parse("日期,睡眠时长(分钟)\n2026-12-17,421")[0].minutes, 421);
  assert.equal(parse("기상일;수면 시간(분)\n2026-12-17;435")[0].minutes, 435);
  assert.equal(parse("날짜\t수면 시간(시간)\n2026-12-17\t7.333")[0].minutes, 440);
});
test("Clock-only entries estimate overnight and same-day spans", () => {
  const result = parse(
    "date,sleep_hours,bedtime,wake_time\n2026-12-15,,23:30,06:45\n2026-12-16,,1:10,6:10",
  );
  assert.deepEqual(
    result.map((r) => [r.minutes, r.estimated]),
    [
      [435, true],
      [300, true],
    ],
  );
  assert.equal(parse("기상 날짜,취침 시간,기상 시간\n2026-12-17,20:32,07:30")[0].minutes, 658);
  assert.equal(parse("日期,入睡时间,醒来时间\n2026-12-17,23:59,00:00")[0].minutes, 1);
});
test("Preserve the estimated flag on re-import and reject conflicting duration units", () => {
  const header = "sleep_date,sleep_minutes,sleep_hours,bedtime,wake_time,estimated\n";
  assert.equal(parse(header + "2027-02-01,450,7.5,23:30,07:00,1")[0].estimated, true);
  assert.equal(parse(header + "2027-02-01,450,,,,false")[0].estimated, undefined);
  rejects(header + "2027-02-01,480,7.5,,,0", "duration", 2);
  rejects(header + "2027-02-01,480,,,,<html>", "invalid", 2);
});
test("Invalid or ambiguous dates and duplicate dates identify the physical row", () => {
  for (const date of [
    "2026-02-29",
    "2026-04-31",
    "2026-13-01",
    "2026-00-02",
    "02/03/2026",
    "0000-01-01",
    "2026-01/01",
    "",
  ]) {
    rejects("date,sleep_minutes\n" + date + ",450", "date", 2);
  }
  rejects('date,sleep_hours,notes\n2026-12-01,7,"two\nlines"\n\n2026/12/1,8,x', "duplicate", 5);
});
test("Malformed clocks, missing durations and implausible values are explicit", () => {
  for (const clock of ["23:60", "24:05", "12:1", "5 PM", ""]) {
    rejects("date,bedtime,wake_time\n2026-12-17," + clock + ",07:00", "time", 2);
  }
  rejects("date,bedtime,wake_time\n2026-12-17,00:00,00:00", "time", 2);
  for (const input of ["", "NaN", "=20*60", "0", "1441", "-100", "3.5", "1e3", "Infinity"]) {
    rejects("date,sleep_minutes\n2026-12-17," + input, "duration", 2);
  }
  for (const h of ["25", "24.001", "0.001", "7h20", "08:30"]) {
    rejects("date,sleep_hours\n2026-12-17," + h, "duration", 2);
  }
});
test("Reject empty, malformed, unitless and mismatched files", () => {
  rejects("", "empty");
  rejects("date,sleep_hours\n", "empty");
  rejects("date,duration\n2026-12-17,7", "header", 1);
  rejects("date,sleep_date,minutes\n2026-12-17,2026-12-17,450", "header", 1);
  rejects("date,sleep_minutes\n2026-12-17,420,extra", "invalid", 2);
  rejects('date,sleep_hours\n2026-12-17,"7', "invalid", 2);
  rejects('date,sleep_hours\n2026-12-17,"7"extra', "invalid", 2);
  rejects("date,sleep_hours\n2026-12-17,7\0", "invalid");
});
test("Statistics use calendar boundaries, sparse intervals and earliest ties, independent of order", () => {
  // With Jan 6 as anchor the windows are Dec 31–Jan 6 and Dec 24–30.
  const records = parse(
    "date,minutes\n2026-12-23,200\n2026-12-24,360\n2026-12-25,420\n2026-12-30,390\n2026-12-31,450\n2027-01-03,480\n2027-01-06,480",
  ).reverse();
  const original = structuredClone(records);
  assert.deepEqual(summary(records), {
    count: 7,
    mean: 2780 / 7,
    median: 420,
    min: 200,
    max: 480,
    shortDate: "2026-12-23",
    longDate: "2027-01-03",
    previousCount: 3,
    recentCount: 3,
    delta: 80,
  });
  assert.deepEqual(records, original);
  assert.equal(summary(records.slice(0, 5)).delta, null);
  assert.equal(summary(records.filter((r) => r.date !== "2027-01-03")).delta, null);
});
test("Empty, one day and two days with non-integer median", () => {
  assert.deepEqual(summary([]), {
    count: 0,
    mean: null,
    median: null,
    min: null,
    max: null,
    shortDate: null,
    longDate: null,
    delta: null,
    previousCount: 0,
    recentCount: 0,
  });
  const records = parse("date,minutes\n2026-03-07,420\n2026-03-08,421");
  assert.equal(summary(records).median, 420.5);
  assert.equal(summary(records.slice(0, 1)).median, 420);
});
