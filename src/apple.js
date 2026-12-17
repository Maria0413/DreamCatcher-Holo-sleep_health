/**
 * Stream a local Apple Health XML or ZIP export. Only sleep records are retained.
 * No XML engine, external entities, network access, persistent storage or extraction to disk.
 * The optional progress callback receives a fraction of the (uncompressed) XML read.
 */
async function readApple(file, onProgress) {
  const fail = (code) => {
    throw new Error(code);
  };
  const MiB = 1024 * 1024;
  const maxXML = 3 * 1024 * MiB;
  const maxTag = MiB;
  const bySource = new Map();
  let records = 0;

  // Read the ZIP directory first. Never inflate unrelated attachments or write any ZIP paths.
  async function bytes(offset, size) {
    if (offset < 0 || offset + size > file.size) fail("invalid");
    return new DataView(await file.slice(offset, offset + size).arrayBuffer());
  }
  const word = (v, p) => v.getUint16(p, true);
  const long = (v, p) => v.getUint32(p, true);
  async function openInput() {
    if (!file?.size) fail("invalid");
    if (typeof file.stream !== "function" || typeof TextDecoder === "undefined") fail("unsupported");
    const magic = long(await bytes(0, 4), 0);
    if (magic !== 0x04034b50) {
      if (file.size > maxXML) fail("large");
      return { stream: file.stream(), size: file.size };
    }
    if (file.size > 0xffffffff) fail("large");
    const tailSize = Math.min(file.size, 65535 + 22);
    const tail = await bytes(file.size - tailSize, tailSize);
    let e = tailSize - 22;
    while (e >= 0 && (long(tail, e) !== 0x06054b50 || e + 22 + word(tail, e + 20) !== tailSize)) e--;
    if (e < 0) fail("invalid");
    if (word(tail, e + 4) || word(tail, e + 6) || word(tail, e + 8) !== word(tail, e + 10))
      fail("unsupported");
    const entries = word(tail, e + 10),
      directorySize = long(tail, e + 12),
      offset = long(tail, e + 16);
    if (entries === 0xffff || directorySize === 0xffffffff || offset === 0xffffffff) fail("unsupported");
    if (directorySize > 24 * MiB) fail("large");
    if (offset + directorySize > file.size - tailSize + e) fail("invalid");
    const dir = await bytes(offset, directorySize);
    const decoder = new TextDecoder();
    const xml = [];
    for (let n = 0, p = 0; n < entries; n++) {
      if (long(dir, p) !== 0x02014b50) fail("invalid");
      const length = word(dir, p + 28);
      const name = decoder.decode(new Uint8Array(dir.buffer, p + 46, length)).replaceAll("\\", "/");
      const base = name.split("/").pop().toLowerCase();
      if (
        base.endsWith(".xml") &&
        !base.startsWith(".") &&
        !base.includes("cda") &&
        !name.startsWith("__MACOSX/")
      ) {
        xml.push({
          base,
          flags: word(dir, p + 8),
          method: word(dir, p + 10),
          crc: long(dir, p + 16),
          packed: long(dir, p + 20),
          size: long(dir, p + 24),
          local: long(dir, p + 42),
        });
      }
      p += 46 + length + word(dir, p + 30) + word(dir, p + 32);
      if (p > directorySize) fail("invalid");
    }
    // Localized exports can have other names. Only accept an unambiguous candidate.
    const known = xml.filter((x) => /^(export|导出|輸出|匯出|내보내기)\.xml$/.test(x.base));
    const choices = known.length ? known : xml;
    if (choices.length !== 1) fail("invalid");
    const { flags, method, crc, packed, size, local } = choices[0];
    if (size > maxXML) fail("large");
    if (flags & 1 || ![0, 8].includes(method) || local === 0xffffffff || packed === 0xffffffff)
      fail("unsupported");
    const header = await bytes(local, 30);
    if (long(header, 0) !== 0x04034b50 || word(header, 8) !== method || word(header, 6) !== flags)
      fail("invalid");
    const start = local + 30 + word(header, 26) + word(header, 28);
    if (!size || !packed || start + packed > offset) fail("invalid");
    let stream = file.slice(start, start + packed).stream();
    if (method === 8) {
      try {
        stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
      } catch {
        fail("unsupported");
      }
    }
    return { stream, size, crc };
  }

  // Apple exports carry an explicit UTC offset. Preserve its local date and clock even
  // if the computer reading the export is set to another timezone.
  function timestamp(value) {
    const match = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}):(\d{2})(?:\.(\d+))?\s*(Z|[+-]\d\d:?\d\d)$/.exec(
      value,
    );
    if (!match) fail("invalid");
    const [, date, clock, seconds, fraction = "", zone] = match;
    const wall = date + "T" + clock + ":" + seconds;
    const local = Date.parse(wall + "Z");
    if (!Number.isFinite(local) || new Date(local).toISOString().slice(0, 19) !== wall) fail("invalid");
    const offset =
      zone === "Z" ? 0 : (zone.startsWith("-") ? -1 : 1) * (+zone.slice(1, 3) * 60 + +zone.slice(-2));
    if (Math.abs(offset) > 14 * 60 || (zone !== "Z" && +zone.slice(-2) >= 60)) fail("invalid");
    return { date, clock, ms: local + Number((fraction + "000").slice(0, 3)) - offset * 60000 };
  }
  function sourceName(s) {
    const xmlEntities = { amp: "&", lt: "<", gt: ">", apos: "'", quot: '"' };
    return (
      (s || "Apple Health")
        .replace(/&(amp|lt|gt|apos|quot|#\d+|#x[\da-fA-F]+);/g, (_, entity) =>
          entity[0] === "#"
            ? String.fromCodePoint(Number(entity.slice(1).replace(/^x/, "0x")))
            : xmlEntities[entity],
        )
        .replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "")
        .trim() || "Apple Health"
    );
  }
  function addRecord(tag) {
    if (!tag.includes("HKCategoryTypeIdentifierSleepAnalysis")) return;
    const fields = Object.create(null);
    for (const m of tag.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
      fields[m[1]] = m[2] ?? m[3];
    }
    if (fields.type !== "HKCategoryTypeIdentifierSleepAnalysis") return;
    const awake = fields.value === "HKCategoryValueSleepAnalysisAwake";
    if (
      !awake &&
      !/^HKCategoryValueSleepAnalysisAsleep(?:Unspecified|Core|Deep|REM)?$/.test(fields.value)
    )
      return;
    const start = timestamp(fields.startDate),
      end = timestamp(fields.endDate);
    if (end.ms === start.ms) return;
    if (end.ms < start.ms || end.ms - start.ms > 86400000) fail("invalid");
    const source = sourceName(fields.sourceName);
    if (source.length > 512 || ++records > 500000 || (bySource.size >= 1000 && !bySource.has(source)))
      fail("large");
    if (!bySource.has(source)) bySource.set(source, { sleep: [], awake: [] });
    bySource.get(source)[awake ? "awake" : "sleep"].push({ start, end });
  }

  // Scan tags across arbitrary UTF-8 chunk boundaries. Ignore the Apple DTD, comments and
  // CDATA without interpreting them. A truncated file must not become a partial history.
  let pending = "",
    opened = false,
    closed = false;
  function scan(chunk) {
    const text = pending + chunk;
    pending = "";
    let p = 0;
    while ((p = text.indexOf("<", p)) !== -1) {
      let terminator = ">";
      if (text.startsWith("<!--", p)) terminator = "-->";
      else if (text.startsWith("<![CDATA[", p)) terminator = "]]>";
      const q = text.indexOf(terminator, p + 1);
      if (q < 0) {
        pending = text.slice(p);
        if (pending.length > maxTag) fail("large");
        break;
      }
      if (q - p > maxTag) fail("large");
      if (text.startsWith("<HealthData", p) && /[\s>]/.test(text[p + 11])) {
        if (opened || closed) fail("invalid");
        opened = true;
      } else if (text.startsWith("</HealthData>", p)) {
        if (!opened || closed) fail("invalid");
        closed = true;
      } else if (text.startsWith("<Record", p) && /\s/.test(text[p + 7])) {
        if (!opened || closed) fail("invalid");
        addRecord(text.slice(p, q + 1));
      }
      p = q + terminator.length;
    }
  }

  async function parse() {
    const { stream, size, crc } = await openInput();
    const table = Uint32Array.from({ length: 256 }, (_, n) => {
      for (let j = 0; j < 8; j++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
      return n;
    });
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const reader = stream.getReader();
    let read = 0,
      check = 0xffffffff,
      lastYield = Date.now();
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        read += value.length;
        if (read > size) fail("invalid");
        if (crc !== undefined) {
          for (let i = 0; i < value.length; i++) check = (check >>> 8) ^ table[(check ^ value[i]) & 255];
        }
        scan(decoder.decode(value, { stream: true }));
        if (Date.now() - lastYield > 60) {
          onProgress?.(read / size);
          await new Promise((resolve) => setTimeout(resolve, 0));
          lastYield = Date.now();
        }
      }
      scan(decoder.decode());
      if (!closed || pending || read !== size || (crc !== undefined && ~check >>> 0 !== crc))
        fail("invalid");
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }

  function merge(intervals) {
    intervals.sort((a, b) => a.start.ms - b.start.ms);
    const out = [];
    for (const item of intervals) {
      const prev = out[out.length - 1];
      if (!prev || prev.end.ms < item.start.ms) out.push({ ...item });
      else if (prev.end.ms < item.end.ms) prev.end = item.end;
    }
    return out;
  }
  function asleepOnly(sleep, awake) {
    const breaks = merge(awake),
      out = [];
    let i = 0;
    for (const interval of merge(sleep)) {
      let { start, end } = interval;
      while (i < breaks.length && breaks[i].end.ms <= start.ms) i++;
      for (let j = i; j < breaks.length && breaks[j].start.ms < end.ms; j++) {
        if (start.ms < breaks[j].start.ms) out.push({ start, end: breaks[j].start });
        start = breaks[j].end;
      }
      if (start.ms < end.ms) out.push({ start, end });
    }
    return out;
  }
  function aggregate() {
    const result = [];
    for (const [source, { sleep, awake }] of bySource) {
      // Adjacent stages and interruptions up to 90 minutes share a final wake date.
      // Gaps never add sleep minutes. Include naps, but show the longest session's times.
      const sessions = [];
      for (const { start, end } of asleepOnly(sleep, awake)) {
        const prev = sessions[sessions.length - 1],
          duration = end.ms - start.ms;
        if (!prev || start.ms - prev.end.ms > 90 * 60000 || end.ms - prev.start.ms > 86400000) {
          sessions.push({ start, end, duration });
        } else {
          prev.end = end;
          prev.duration += duration;
        }
      }
      const days = new Map();
      for (const session of sessions) {
        const date = session.end.date;
        if (!days.has(date)) days.set(date, { duration: 0, main: session });
        const day = days.get(date);
        day.duration += session.duration;
        if (session.duration > day.main.duration) day.main = session;
      }
      for (const [date, { duration, main }] of days) {
        const minutes = Math.round(duration / 60000);
        if (minutes > 1440) fail("invalid");
        if (minutes) result.push({ date, minutes, source, bed: main.start.clock, wake: main.end.clock });
      }
    }
    if (!result.length) fail("empty");
    return result.sort((a, b) => a.date.localeCompare(b.date) || a.source.localeCompare(b.source));
  }
  try {
    await parse();
    const result = aggregate();
    onProgress?.(1);
    return result;
  } catch (err) {
    if (["invalid", "empty", "unsupported", "large"].includes(err?.message)) throw err;
    fail("invalid");
  }
}
