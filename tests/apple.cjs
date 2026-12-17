// Node.js 22+; all samples and ZIP archives are generated in memory.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { deflateRawSync, crc32 } = require("node:zlib");
const code = fs.readFileSync(path.join(__dirname, "../src/apple.js"), "utf8");
const readApple = vm.runInThisContext("(()=>{" + code + ";return readApple})()");
const xml = (records) =>
  '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE HealthData [<!ELEMENT HealthData (Record*)>]>\n<HealthData locale="ko_KR">' +
  records +
  "</HealthData>";
const record = (
  type,
  start,
  end,
  source = "손목 &amp; 手表",
) => `<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="${source}"
startDate="${start}" endDate="${end}" value="HKCategoryValueSleepAnalysis${type}"/>`;
const t = (day, clock) => "2025-03-" + day + " " + clock + ":00 +0900";
const evening = t("01", "22:00"),
  midnight = t("02", "00:00"),
  wake = t("02", "07:00");
const sample = xml(
  [
    record("AsleepREM", t("02", "05:50"), wake),
    record("InBed", evening, t("02", "08:00")),
    record("AsleepCore", t("01", "23:00"), midnight),
    record("AsleepDeep", midnight, t("02", "04:00")),
    record("AsleepUnspecified", t("02", "04:30"), t("02", "06:00")),
    record("AsleepDeep", midnight, t("02", "04:00")),
    record("Awake", t("02", "02:30"), t("02", "02:40")),
    record("Asleep", t("02", "13:00"), t("02", "13:20")),
    record("Asleep", evening, wake, "Watch"),
    "<!--" + record("Asleep", evening, wake, "hidden") + "-->",
    "<![CDATA[" + record("Asleep", evening, wake, "skip") + "]]>",
  ].join("\n"),
);
const expected = [
  { date: "2025-03-02", source: "손목 & 手表", bed: "23:00", wake: "07:00", minutes: 460 },
  { date: "2025-03-02", source: "Watch", bed: "22:00", wake: "07:00", minutes: 540 },
].sort((a, b) => a.source.localeCompare(b.source));
function zip(body, method = 8, flags = 0, badCRC = false) {
  const content = Buffer.from(body);
  const name = Buffer.from("apple_health_export/导出.xml");
  const packed = method === 8 ? deflateRawSync(content) : content;
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(flags | 0x0800, 6);
  local.writeUInt16LE(method, 8);
  local.writeUInt32LE(badCRC ? 0 : crc32(content), 14);
  local.writeUInt32LE(packed.length, 18);
  local.writeUInt32LE(content.length, 22);
  local.writeUInt16LE(name.length, 26);
  const dir = Buffer.alloc(46);
  dir.writeUInt32LE(0x02014b50);
  local.copy(dir, 6, 4, 30);
  const tail = Buffer.alloc(22);
  tail.writeUInt32LE(0x06054b50);
  tail.writeUInt16LE(1, 8);
  tail.writeUInt16LE(1, 10);
  tail.writeUInt32LE(dir.length + name.length, 12);
  tail.writeUInt32LE(local.length + name.length + packed.length, 16);
  return new Blob([local, name, packed, dir, name, tail]);
}
module.exports = { zip, sample };
if (require.main === module)
  (async () => {
    for (const file of [new Blob([sample]), zip(sample, 0), zip(sample)]) {
      let last = 0;
      assert.deepEqual(await readApple(file, (p) => (last = p)), expected);
      assert.equal(last, 1);
    }
    class SplitFile extends Blob {
      stream() {
        const binary = new TextEncoder().encode(sample);
        return new ReadableStream({
          start(c) {
            for (const byte of binary) c.enqueue(Uint8Array.of(byte));
            c.close();
          },
        });
      }
    }
    assert.deepEqual(await readApple(new SplitFile([sample])), expected);
    const dst = xml(record("Asleep", "2025-03-08 23:15:00 -0800", "2025-03-09 07:15:00 -0700"));
    assert.equal((await readApple(new Blob([dst])))[0].minutes, 420);
    const large = xml(
      '<Record type="HKQuantityTypeIdentifierHeartRate" value="68"/>'.repeat(60000) +
        record("Asleep", evening, wake),
    );
    assert.equal((await readApple(zip(large)))[0].minutes, 540);
    for (const [file, error] of [
      [zip(sample, 8, 1), "unsupported"],
      [zip(sample, 8, 0, true), "invalid"],
      [zip(sample).slice(0, -1), "invalid"],
      [new Blob([xml(record("InBed", evening, wake))]), "empty"],
      [new Blob([xml(record("Awake", evening, wake))]), "empty"],
      [new Blob([sample.slice(0, -1)]), "invalid"],
      [new Blob([xml(record("Asleep", wake, evening))]), "invalid"],
      [new Blob(["<not-a-health-export/>"]), "invalid"],
    ])
      await assert.rejects(readApple(file), { message: error });
    console.log("Apple XML and ZIP checks passed.");
  })().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
