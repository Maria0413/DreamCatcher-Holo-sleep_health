"use strict";

// One complete journal per origin. Only an explicit save or erase writes to disk.
// DreamCatcher/1 fixes the KDF parameters. Backups carry no executable settings.
const DreamStore = (() => {
  const name = "DreamCatcher.Holo.dreams.v1",
    format = "DreamCatcher/1";
  const limit = 10 * 1024 * 1024;
  const lengths = {
    id: 80,
    date: 10,
    title: 120,
    body: 20000,
    cue: 120,
    emotion: 10,
    association: 8000,
    continuation: 8000,
    note: 8000,
  };
  const emotions = ["", "calm", "happy", "afraid", "sad", "angry", "confused", "relieved"];
  let session = null,
    generation = 0;

  function fail(code) {
    throw Object.assign(new Error(code), { code });
  }
  function storage(operation) {
    try {
      return operation(globalThis.localStorage);
    } catch {
      fail("storage");
    }
  }
  const read = () => storage((s) => s.getItem(name));
  function validate(entries, code) {
    if (!Array.isArray(entries) || entries.length > 5000) fail(code);
    const ids = new Set();
    let chars = 0;
    for (const e of entries) {
      if (!e || typeof e !== "object" || Object.keys(e).length !== 11) fail(code);
      for (const [key, n] of Object.entries(lengths)) {
        if (typeof e[key] !== "string" || e[key].length > n) fail(code);
        chars += e[key].length;
      }
      if (chars > limit) fail("storage");
      if (
        !/^[a-zA-Z0-9-]+$/.test(e.id) ||
        ids.has(e.id) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(e.date) ||
        e.date.startsWith("0000") ||
        !Number.isFinite(Date.parse(e.date)) ||
        new Date(e.date).toISOString().slice(0, 10) !== e.date ||
        !e.body.trim() ||
        !emotions.includes(e.emotion) ||
        !(e.stress === null || (Number.isInteger(e.stress) && e.stress >= 0 && e.stress <= 10)) ||
        ![0, 1, 2].includes(e.variant)
      )
        fail(code);
      ids.add(e.id);
    }
    return entries;
  }
  function parse(text, code = "corrupt") {
    if (typeof text !== "string" || text.length > limit) fail(code);
    try {
      return JSON.parse(text);
    } catch {
      fail(code);
    }
  }
  function encode(buffer) {
    const bytes = new Uint8Array(buffer);
    let raw = "";
    for (let i = 0; i < bytes.length; i += 8192)
      raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(raw);
  }
  function decode(text, size) {
    if (typeof text !== "string") fail("corrupt");
    try {
      const raw = atob(text);
      if ((size ? raw.length !== size : raw.length < 18) || btoa(raw) !== text) fail("corrupt");
      const bytes = new Uint8Array(raw.length);
      for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return bytes;
    } catch {
      fail("corrupt");
    }
  }
  function unpack(text) {
    const doc = parse(text);
    if (!doc || doc.format !== format) fail("corrupt");
    const fields = Object.keys(doc).length;
    if (fields === 2) return { entries: validate(doc.entries, "corrupt") };
    if (fields !== 4) fail("corrupt");
    return { salt: decode(doc.salt, 16), iv: decode(doc.iv, 12), data: decode(doc.ciphertext) };
  }
  function status() {
    const text = read();
    return text === null ? "empty" : unpack(text).entries ? "plain" : "locked";
  }
  function subtle() {
    if (!globalThis.crypto?.subtle) fail("crypto");
    return globalThis.crypto.subtle;
  }
  const utf8 = (text) => new TextEncoder().encode(text);
  async function derive(password, salt) {
    const api = subtle();
    if (typeof password !== "string" || !password.trim() || password.length > 256) fail("invalid");
    try {
      const base = await api.importKey("raw", utf8(password), "PBKDF2", false, ["deriveKey"]);
      return await api.deriveKey(
        { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"],
      );
    } catch {
      fail("crypto");
    }
  }
  const params = (iv) => ({ name: "AES-GCM", iv, additionalData: utf8(format) });
  async function unlock(text, password) {
    const doc = unpack(text);
    if (doc.entries) return doc;
    if (!password) fail("locked");
    const key = await derive(password, doc.salt);
    let bytes;
    try {
      bytes = await subtle().decrypt(params(doc.iv), key, doc.data);
    } catch {
      fail("locked");
    } // A changed ciphertext and a wrong key both fail authentication.
    const entries = validate(parse(new TextDecoder().decode(bytes)), "corrupt");
    return { entries, key, salt: doc.salt };
  }
  function lock() {
    session = null;
    generation++;
  }
  async function open(password = "") {
    lock();
    const version = generation,
      raw = read();
    const { entries, key, salt } = raw === null ? { entries: [] } : await unlock(raw, password);
    if (version !== generation || raw !== read()) fail("conflict");
    session = { raw, key, salt };
    return entries;
  }
  function current() {
    if (!session) fail("locked");
    if (session.raw !== read()) fail("conflict");
    return session;
  }
  async function commit(previous, next) {
    // Compare after all async crypto work, inside a cross-tab lock when supported.
    // Browsers without Web Locks use the same synchronous stale-snapshot check.
    const write = () => {
      if (session !== previous || previous.raw !== read()) fail("conflict");
      if (next.raw === null) storage((s) => s.removeItem(name));
      else storage((s) => s.setItem(name, next.raw));
      session = next;
    };
    if (!globalThis.navigator?.locks) return write();
    try {
      await navigator.locks.request(name, write);
    } catch (e) {
      fail(e.code === "conflict" ? "conflict" : "storage");
    }
  }
  async function save(entries, password = "") {
    const previous = current();
    validate(entries, "invalid");
    // Snapshot before awaiting key derivation. Subsequent edits stay in the editor.
    const json = JSON.stringify(entries);
    if (json.length > limit) fail("storage");
    let { key, salt } = previous,
      raw;
    if (!key && password !== "") {
      subtle();
      salt = crypto.getRandomValues(new Uint8Array(16));
      key = await derive(password, salt);
    }
    if (key) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      let data;
      try {
        data = await subtle().encrypt(params(iv), key, utf8(json));
      } catch {
        fail("crypto");
      }
      raw = JSON.stringify({ format, salt: encode(salt), iv: encode(iv), ciphertext: encode(data) });
    } else {
      raw = '{"format":"' + format + '","entries":' + json + "}";
    }
    if (raw.length > limit) fail("storage");
    await commit(previous, { raw, key, salt });
  }
  async function erase() {
    await commit(current(), { raw: null });
  }
  function backup() {
    const text = read();
    if (text === null) fail("empty");
    unpack(text);
    return text;
  }
  async function restore(text, password = "") {
    return (await unlock(text, password)).entries;
  }
  return { status, open, save, lock, erase, backup, restore };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DreamStore;
