// Synthetic journal entries only. Run with node --test tests/dream-patterns.cjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const { summary, related } = require("../src/dream-patterns.js");
const record = (id, date, stress = null, fields = {}) => ({
  id,
  date,
  stress,
  title: "",
  body: "",
  cue: "",
  emotion: "",
  association: "",
  motifs: [],
  ...fields,
});
const lake = { id: "water", label: "Lake" };

test("adjacent windows contain every date through leap day and a clock change", () => {
  const { current, previous, delta } = summary([], "2024-03-12", 7);
  assert.equal(current.start, "2024-03-06");
  assert.equal(previous.start, "2024-02-28");
  assert.equal(previous.end, "2024-03-05");
  assert.deepEqual(previous.days[1], { date: "2024-02-29", score: null, ids: [] });
  assert.deepEqual(
    current.days.map((d) => d.date.slice(-2)),
    ["06", "07", "08", "09", "10", "11", "12"],
  );
  assert.equal(current.mean, null);
  assert.equal(previous.rated, 0);
  assert.equal(delta, null);
  assert.equal(summary([], "2026-01-01", 30).previous.end, "2025-12-02");
  assert.throws(() => summary([], "2023-02-29", 7), RangeError);
  assert.throws(() => summary([], "2024-02-29", 0), RangeError);
});

test("each rated day has equal weight, zero is valid, and missing scores stay missing", () => {
  const entries = [
    record("outside", "2026-06-01", 10),
    record("a", "2026-06-02", 0),
    record("b", "2026-06-03", 3),
    record("c", "2026-06-06", 6),
    record("d", "2026-06-09", 0),
    record("e", "2026-06-09", 1),
    record("f", "2026-06-09"),
    record("g", "2026-06-10"),
    record("h", "2026-06-11", 10),
    record("i", "2026-06-15", 3),
    record("future", "2026-06-16", 0),
  ];
  const copy = JSON.stringify(entries);
  const { current, previous, delta } = summary(entries, "2026-06-15", 7);
  assert.equal(JSON.stringify(entries), copy);
  assert.equal(previous.mean, 3);
  assert.equal(previous.count, 3);
  assert.equal(current.rated, 3);
  assert.equal(current.count, 6);
  assert.equal(current.mean, 4.5);
  assert.deepEqual(current.days[0], { date: "2026-06-09", score: 0.5, ids: ["d", "e", "f"] });
  assert.deepEqual(current.days[1], { date: "2026-06-10", score: null, ids: ["g"] });
  assert.equal(delta, 1.5);
  for (const omit of ["a", "i"]) {
    assert.equal(
      summary(
        entries.filter((e) => e.id !== omit),
        "2026-06-15",
        7,
      ).delta,
      null,
    );
  }
});

test("themes deduplicate within one entry, remain drillable and compare distinct rated days", () => {
  const entries = [
    record("a", "2026-01-01", 6, { cue: "Lake", motifs: [lake, lake], emotion: "calm" }),
    record("b", "2026-01-01", 10, { cue: "  ＬＡＫＥ  ", emotion: "calm" }),
    record("c", "2026-01-02", 9, { motifs: [lake], emotion: "afraid" }),
    record("d", "2026-01-03", null, { cue: "lake" }),
    record("e", "2026-01-03", 4),
    record("f", "2026-01-04", 1, { cue: "__proto__" }),
    record("g", "2026-01-05", 2),
    record("h", "2026-01-06", 0),
    record("i", "2026-01-07", null, { cue: "lake" }),
  ];
  const { current } = summary(entries, "2026-01-07", 7);
  const theme = { key: "Lake", count: 5, ids: ["a", "b", "c", "d", "i"] };
  assert.deepEqual(current.themes, [theme, { key: "__proto__", count: 1, ids: ["f"] }]);
  assert.deepEqual(current.emotions, [
    { key: "calm", count: 2, ids: ["a", "b"] },
    { key: "afraid", count: 1, ids: ["c"] },
  ]);
  assert.deepEqual(current.links, [{ ...theme, days: 3, mean: 7, otherDays: 3, others: 1 }]);
  for (const omit of ["d", "e", "f"]) {
    assert.deepEqual(
      summary(
        entries.filter((e) => e.id !== omit),
        "2026-01-07",
        7,
      ).current.links,
      [],
    );
  }
});

test("exact cues rank first, then common motifs by recency, with no self match", () => {
  const active = record("current", "2026-12-11", 8, { cue: "blue mitten", motifs: [lake] });
  const entries = [
    active,
    record("motif", "2026-12-07", null, { motifs: [{ id: "water", label: "湖" }] }),
    record("cue", "2026-12-01", null, { cue: " Blue  Mitten " }),
    record("newer", "2026-12-10", 8, { motifs: [lake] }),
    record("same score", "2026-12-11", 8),
  ];
  assert.deepEqual(related(active, entries), [
    { id: "cue", shared: ["Blue Mitten"] },
    { id: "newer", shared: ["Lake"] },
    { id: "motif", shared: ["Lake"] },
  ]);
});

test("a personal association recalls a concrete phrase, not shared prompt language", () => {
  for (const [association, earlier, unrelated, shared] of [
    ["这让我想起外婆家的风筝。", "我想到外婆家的厨房", "这让我想起今晚要买菜", "外婆家"],
    [
      "It reminds me of a blue lantern.",
      "Blue lantern by the gate.",
      "It reminds me of a stranger.",
      "blue lantern",
    ],
    ["유리병을 보니 생각이 났다", "유리병이 떠올랐어", "어제 생각이 났다", "유리병"],
  ]) {
    const active = record("now", "2026-12-01", 1, { association });
    const other = record("earlier", "2026-11-30", 8, { association: earlier });
    const third = record("noise", "2026-11-29", 1, { association: unrelated });
    const expected = [{ id: "earlier", shared: [shared] }];
    assert.deepEqual(related(active, [other, third]), expected);
    assert.deepEqual(
      related({ ...active, body: association, association: "" }, [other, third]),
      expected,
    );
    assert.deepEqual(related(active, [{ ...other, body: earlier, association: "" }, third]), expected);
  }
});

test("matching bodies, scores and feelings alone do not create a personal association", () => {
  const active = record("a", "2026-01-25", 8, { body: "A midnight train", emotion: "afraid" });
  assert.deepEqual(related(active, [{ ...active, id: "b" }]), []);
});

test("explicit personal cues can reappear in prose, with English word boundaries", () => {
  const current = record("now", "2026-01-23", null, { cue: "Rain", body: "这次又梦到外婆家的院子。" });
  const old = [
    record("a", "2026-01-20", null, { title: "Waiting for the train" }),
    record("b", "2026-01-19", null, { association: "Watching the rain." }),
    record("c", "2026-01-21", null, { cue: "外婆" }),
  ];
  assert.deepEqual(related(current, old), [
    { id: "c", shared: ["外婆"] },
    { id: "b", shared: ["Rain"] },
  ]);
});

test("theme link ranking prioritizes distinct dates over extra dreams on a single date", () => {
  const entries = Array.from({ length: 7 }, (_, i) =>
    record("d" + i, "2026-01-0" + (i + 1), i, {
      cue: i < 4 ? "河流" : "",
      motifs: i < 3 ? [lake] : [],
    }),
  );
  entries.push(
    record("x", "2026-01-01", null, { motifs: [lake] }),
    record("y", "2026-01-02", null, { motifs: [lake] }),
  );
  const { links } = summary(entries, "2026-01-07", 7).current;
  assert.deepEqual(
    links.map((link) => [link.key, link.days, link.count]),
    [
      ["河流", 4, 4],
      ["Lake", 3, 5],
    ],
  );
});
