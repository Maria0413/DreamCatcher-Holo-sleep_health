// Synthetic in-memory Web Storage only. No dependency on a local browser profile.
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const engine = require.resolve("../src/dream-store.js");
const mock = (key, value) => Object.defineProperty(globalThis, key, { configurable: true, value });
const tab = () => {
  delete require.cache[engine];
  return require(engine);
};
const fixture = {
  id: "fixture-1",
  date: "2024-02-29",
  title: "우산",
  body: "模拟记录 · a red balloon in the sky",
  emotion: "calm",
  cue: "气球",
  stress: 0,
  association: "Birthday",
  continuation: "바다 위로",
  note: "<img src=x onerror=alert(1)>",
  variant: 1,
};
const entries = [fixture, { ...fixture, id: "fixture-2", stress: null }];
const password = "合成示例 123";
const store = new Map([["unrelated", "unchanged"]]);
let denied = false,
  full = false;
mock("localStorage", {
  getItem(key) {
    if (denied) throw Error("denied");
    return store.get(key) ?? null;
  },
  setItem(key, text) {
    if (full) throw Error("quota");
    store.set(key, text);
  },
  removeItem(key) {
    store.delete(key);
  },
});
mock("crypto", webcrypto);
mock("navigator", {});

(async function run() {
  const journal = tab();
  assert.equal(journal.status(), "empty");
  assert.throws(() => journal.backup(), { code: "empty" });
  await assert.rejects(journal.save(entries), { code: "locked" });
  assert.deepEqual(await journal.open(), []);
  assert.equal(store.size, 1);
  await journal.save(entries);
  assert.equal(journal.status(), "plain");
  const plain = journal.backup();
  assert.deepEqual(await tab().open(), entries);
  assert.deepEqual(await journal.restore(plain), entries);
  for (const bad of [
    { id: "../" },
    { date: "2023-02-29" },
    { date: "2024-11-31" },
    { body: "  " },
    { association: "a".repeat(8001) },
    { cue: "x".repeat(121) },
    { emotion: "other" },
    { stress: 11 },
    { stress: -1 },
    { stress: "0" },
    { stress: 3.5 },
    { variant: 3 },
    { unexpected: "field" },
  ]) {
    const list = [{ ...fixture, ...bad }];
    await assert.rejects(journal.save(list), { code: "invalid" });
    await assert.rejects(journal.restore(JSON.stringify({ format: "DreamCatcher/1", entries: list })), {
      code: "corrupt",
    });
  }
  await assert.rejects(journal.save([fixture, fixture]), { code: "invalid" });
  await assert.rejects(journal.save(entries, "    "), { code: "invalid" });
  for (const invalid of [
    null,
    "",
    "{",
    "{}",
    "[]",
    JSON.stringify({ format: "DreamCatcher/2", entries }),
    JSON.stringify({ format: "DreamCatcher/1", entries, extra: 42 }),
  ]) {
    await assert.rejects(journal.restore(invalid), { code: "corrupt" });
  }
  full = true;
  await assert.rejects(journal.save([]), { code: "storage" });
  full = false;
  assert.equal(journal.backup(), plain);
  const other = tab();
  await other.open();
  await other.save([fixture]);
  await assert.rejects(journal.save(entries), { code: "conflict" });
  await assert.rejects(journal.erase(), { code: "conflict" });
  assert.deepEqual(await journal.open(), [fixture]);
  mock("crypto", undefined);
  await assert.rejects(journal.save(entries, password), { code: "crypto" });
  assert.equal(journal.status(), "plain");
  mock("crypto", webcrypto);

  // Simulate a queued Web Lock. A pending save must not commit after lock().
  mock("navigator", {
    locks: {
      request: async (name, fn) => {
        await Promise.resolve();
        return fn();
      },
    },
  });
  const pending = journal.save([]);
  journal.lock();
  await assert.rejects(pending, { code: "conflict" });
  assert.deepEqual(await journal.open(), [fixture]);
  await journal.save(entries, password);
  assert.equal(journal.status(), "locked");
  const protectedText = journal.backup();
  const doc = JSON.parse(protectedText);
  assert.deepEqual(Object.keys(doc).sort(), ["ciphertext", "format", "iv", "salt"]);
  assert.ok(!protectedText.includes(fixture.body));
  assert.ok(!protectedText.includes(password));
  journal.lock();
  await assert.rejects(journal.open(), { code: "locked" });
  await assert.rejects(journal.open("incorrect"), { code: "locked" });
  await assert.rejects(journal.save(entries), { code: "locked" });
  await assert.rejects(journal.erase(), { code: "locked" });
  assert.deepEqual(await journal.open(password), entries);
  doc.ciphertext = (doc.ciphertext[0] === "A" ? "B" : "A") + doc.ciphertext.slice(1);
  await assert.rejects(journal.restore(JSON.stringify(doc), password), { code: "locked" });
  await assert.rejects(journal.restore(JSON.stringify({ ...doc, iv: "abc" }), password), {
    code: "corrupt",
  });
  assert.deepEqual(await journal.restore(plain), entries);
  assert.equal(journal.backup(), protectedText);
  await journal.save(entries);
  assert.notEqual(JSON.parse(journal.backup()).iv, doc.iv);
  await journal.save([]);
  assert.equal(journal.status(), "locked");
  assert.deepEqual(await tab().open(password), []);
  await journal.erase();
  assert.equal(journal.status(), "empty");
  assert.deepEqual(await journal.restore(protectedText, password), entries);
  assert.equal(journal.status(), "empty");
  assert.deepEqual([...store], [["unrelated", "unchanged"]]);
  await journal.save(entries, password);
  assert.notEqual(JSON.parse(journal.backup()).salt, doc.salt);

  denied = true;
  assert.throws(() => journal.status(), { code: "storage" });
  await assert.rejects(journal.open(), { code: "storage" });
  denied = false;
  const key = [...store.keys()].find((k) => k !== "unrelated");
  store.set(key, "broken");
  assert.throws(() => journal.status(), { code: "corrupt" });
  await assert.rejects(journal.open(), { code: "corrupt" });
  await assert.rejects(journal.save(entries), { code: "locked" });
  assert.equal(store.get(key), "broken");
  console.log(
    "Dream store passed: validation, persistence, conflicts, quota, lock, backup, restore, tampering.",
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
