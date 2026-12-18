"use strict";
const assert = require("node:assert/strict");
const { read } = require("../src/dream-lens.js");
const cases = [
  ["chase", "我被追着跑", "A fox chased me.", "누군가에게 쫓기는 꿈"],
  ["fall", "我踩空了", "I was falling.", "절벽에서 떨어졌다"],
  ["exam", "我在考试", "I took an exam", "시험을 봤다"],
  ["late", "差点迟到", "I was late", "지각했어요"],
  ["lost", "我迷路了", "I got lost", "길을 잃었다"],
  ["teeth", "我掉牙了", "My teeth were loose", "이가 빠졌다"],
  ["deceased", "一位已故的长辈", "My late grandmother", "돌아가신 삼촌"],
  ["ex", "见到前任", "I saw my ex", "첫사랑을 만났다"],
  ["snake", "小蛇", "A snake", "뱀"],
  ["flight", "我会飞", "I was flying", "하늘을 날고 있었다"],
  ["water", "一片大海", "I swam", "파도가 밀려온다"],
  ["travel", "开往北方的火车", "A train", "기차가 왔다"],
  ["school", "回到教室", "In the classroom", "교실에 앉았다"],
  ["family", "梦到了家人", "Family", "가족"],
  ["door", "一扇蓝色的门", "A door", "문이 열렸다"],
  ["rain", "窗外在下雨", "In the rain", "비가 내린다"],
  ["bridge", "木桥", "A bridge", "다리를 건너다"],
  ["home", "回到老家", "My room", "고향에 갔다"],
  ["work", "一个同事", "At the office", "야근을 했다"],
  ["fire", "远处的火焰", "A flame", "불꽃"],
  ["pet", "小狗", "A kitten", "고양이"],
];
for (const [id, ...bodies] of cases) {
  for (const [index, lang] of ["zh", "en", "ko"].entries()) {
    const entry = Object.freeze({ body: bodies[index], emotion: "afraid", stress: null });
    const res = read(entry, lang);
    assert.equal(res.motifs[0]?.id, id, lang + " " + id);
    assert.deepEqual(read({ ...entry, stress: 10 }, lang), res);
    for (const key of ["focus", "reflection", "folk", "association", "continuation"]) {
      assert.ok(res[key]);
      assert.doesNotMatch(res[key], /undefined|null/);
    }
    assert.equal(
      new Set([0, 1, 2].map((variant) => read({ ...entry, variant }, lang).continuation)).size,
      3,
    );
    assert.notEqual(read({ ...entry, emotion: "calm" }, lang).reflection, res.reflection);
    assert.ok(read({ ...entry, association: "abc123" }, lang).association.includes("abc123"));
    assert.equal(read({ ...entry, association: "海水" }, lang).motifs.length, res.motifs.length);
  }
}
assert.deepEqual(
  read({ body: "开着火车" }).motifs.map((m) => m.id),
  ["travel"],
);
assert.match(read({ body: "一只猫。我坐上火车。" }).continuation, /下一站/);
const record = { body: "一条蛇从海边追我。然后灯灭了。", cue: "海边", title: "坐火车" };
assert.deepEqual(
  read(record).motifs.map((m) => m.id),
  ["water", "chase", "snake", "travel"],
);
assert.ok(read(record).continuation.includes("然后灯灭了"));
assert.ok(read(record).reflection.includes("海边"));
assert.ok(read({ ...record, cue: "陶瓷杯" }).reflection.includes("陶瓷杯"));
for (const body of ["一盏蓝灯", "水果", "I fell asleep in a theater.", "그림을 그렸다"]) {
  assert.deepEqual(read({ body }).motifs, []);
  assert.ok(read({ body }).folk.includes("没有贴切"));
  assert.ok(read({ body }).reflection.includes(body.replace(/\.$/, "")));
}
assert.doesNotThrow(() => read({ body: "🌊".repeat(10000), emotion: "toString" }));
console.log(
  "Dream lens passed: three languages, " +
    cases.length +
    " motifs, three paths, fallback, user cues and stress independence.",
);
