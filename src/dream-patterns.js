"use strict";

// Use only the caller's journal. The synthetic survey and the sleep importer
// have no role in these comparisons. Dates are calendar keys, never local instants.
const DreamPatterns = (() => {
  const dayMs = 86400000;
  const mean = (values) =>
    values.length ? values.reduce((sum, n) => sum + n, 0) / values.length : null;
  const clean = (s) => (s ?? "").normalize("NFKC").trim().replace(/\s+/gu, " ");
  const key = (s) => clean(s).toLowerCase();
  const labels = (entry) => [entry.cue, ...(entry.motifs ?? []).map((m) => m.label)].filter(Boolean);

  function group(entries, select) {
    const groups = new Map();
    for (const entry of entries) {
      const seen = new Set();
      for (const raw of select(entry)) {
        const name = key(raw);
        if (!name || seen.has(name)) continue;
        seen.add(name);
        if (!groups.has(name)) groups.set(name, { key: clean(raw), count: 0, ids: [] });
        const group = groups.get(name);
        group.count++;
        group.ids.push(entry.id);
      }
    }
    return [...groups.values()].sort((a, b) => b.count - a.count);
  }

  function period(entries, endUTC, span) {
    const byDay = new Map();
    for (let i = span - 1; i >= 0; i--) {
      const date = new Date(endUTC - i * dayMs).toISOString().slice(0, 10);
      byDay.set(date, { date, ids: [], ratings: [] });
    }
    const within = entries.filter((entry) => byDay.has(entry.date));
    const dates = new Map();
    for (const { id, date, stress } of within) {
      dates.set(id, date);
      const day = byDay.get(date);
      day.ids.push(id);
      if (Number.isInteger(stress) && stress >= 0 && stress <= 10) day.ratings.push(stress);
    }
    // Equal weight for each rated date, even when several dreams share it.
    const days = [...byDay.values()].map(({ date, ids, ratings }) => ({
      date,
      score: mean(ratings),
      ids,
    }));
    const rated = days.filter((day) => day.score !== null);
    const emotions = group(within, (entry) => [entry.emotion]);
    const themes = group(within, labels);
    const links = [];
    if (rated.length >= 6) {
      for (const theme of themes) {
        if (theme.count < 3) continue;
        const included = new Set(theme.ids.map((id) => dates.get(id)));
        const yes = [],
          no = [];
        for (const day of rated) (included.has(day.date) ? yes : no).push(day.score);
        if (yes.length >= 3 && no.length >= 3)
          links.push({
            ...theme,
            days: yes.length,
            mean: mean(yes),
            others: mean(no),
            otherDays: no.length,
          });
      }
      links.sort((a, b) => b.days - a.days || b.count - a.count);
    }
    return {
      start: days[0].date,
      end: days[days.length - 1].date,
      count: within.length,
      days,
      rated: rated.length,
      mean: mean(rated.map((day) => day.score)),
      emotions,
      themes,
      links,
    };
  }

  function summary(entries, endDay, span) {
    const end = Date.parse(endDay + "T00:00:00Z");
    if (
      !Number.isInteger(span) ||
      span < 1 ||
      span > 366 ||
      !Number.isFinite(end) ||
      new Date(end).toISOString().slice(0, 10) !== endDay
    )
      throw new RangeError("Invalid journal period");
    const current = period(entries, end, span);
    const previous = period(entries, end - span * dayMs, span);
    const delta = current.rated >= 3 && previous.rated >= 3 ? current.mean - previous.mean : null;
    return { current, previous, delta };
  }

  // Select literal overlaps, never infer topics from the emotion or rating.
  // Remove common prompt language, keep distinctive words and short phrases.
  const fillers = new Set(
    (
      "dream dreams dreamed dreamt dreaming about this that feel feels felt like reminds reminded something someone " +
      "there those they them then when with from what where some have having been were could would last night " +
      "today yesterday recent recently really again always just time first think thinking thought remember " +
      "memory before after into myself very woke another remind makes made make still little back much " +
      "때문에 생각 생각이 느낌 떠올라 떠올랐어 어제 오늘 났다 났어 나요 났어요 나서 난다 떠올랐다 나더라 " +
      "다시 꿈에서 꿈에 최근 자꾸 어떤 같은 정말 그냥 내가 나는 나를 나의 많이 보니 너무 그때 자주"
    ).split(" "),
  );
  function phrases(text) {
    const result = new Set();
    let last = "";
    const chunks =
      key(text)
        .replace(
          /让我想起|让我想到|联想到|想到|想起|记得|最近|今天|昨[天晚]|前几天|梦[到见里中]|感觉|好像|的时候|我的|那个|这个|[的了在和也我]/gu,
          " ",
        )
        .match(/[\p{Script=Han}]+|[\p{Script=Hangul}]+|[\p{Script=Latin}]+/gu) ?? [];
    for (const chunk of chunks) {
      if (/\p{Script=Han}/u.test(chunk)) {
        // Overlapping fragments handle unspaced Chinese sentences. Prefer
        // exact full phrases, while still finding details inside longer text.
        const chars = Array.from(chunk);
        for (let n = 3; n <= Math.min(7, chars.length); n++) {
          for (let i = 0; i <= chars.length - n; i++) result.add(chars.slice(i, i + n).join(""));
        }
        if (chars.length === 2) result.add(chunk);
        last = "";
        continue;
      }
      const ko = /\p{Script=Hangul}/u.test(chunk);
      const word = ko
        ? chunk.replace(/^(.{2,}?)(에서|에게|에는|으로|은|는|이|가|을|를|에|와|과|의)$/u, "$1")
        : chunk;
      if (fillers.has(chunk) || fillers.has(word) || word.length < (ko ? 2 : 4)) {
        last = "";
        continue;
      }
      // Keep the original too. A final 이 may be part of a noun (고양이).
      if (ko && chunk.length <= 40) result.add(chunk);
      if (last && word.length <= 40) result.add(last + " " + word);
      if (word.length <= 40) result.add(word);
      last = word.length <= 40 ? word : "";
    }
    return result;
  }

  // Explicit cues can recur in prose even when there is no built-in motif
  // for them. Require word boundaries for Latin cues ("rain" vs "train").
  function mentioned(cue, text) {
    if (!cue || fillers.has(cue)) return false;
    if (/[\p{Script=Han}\p{Script=Hangul}]/u.test(cue))
      return [...cue].length >= 2 && text.includes(cue);
    if (cue.length < 4 || !/\p{Script=Latin}/u.test(cue)) return false;
    for (let i = text.indexOf(cue); i >= 0; i = text.indexOf(cue, i + 1)) {
      const left = text[i - 1] ?? "",
        right = text[i + cue.length] ?? "";
      if (!/[\p{Script=Latin}0-9]/u.test(left + right)) return true;
    }
    return false;
  }

  function related(entry, entries) {
    const cue = key(entry.cue);
    const symbols = new Set(labels(entry).map(key));
    const motifs = new Map((entry.motifs ?? []).filter((m) => m.id).map((m) => [m.id, m.label]));
    const associations = phrases(entry.association);
    const scene = (e) => phrases([e.title, e.body, e.cue].join(" "));
    const prose = (e) => key([e.title, e.body, e.association].join(" · "));
    const target = prose(entry);
    const details = scene(entry);
    const matches = [];
    for (const old of entries) {
      if (old.id === entry.id) continue;
      const shared = new Map();
      const add = (text) => {
        if (key(text)) shared.set(key(text), clean(text));
      };
      for (const label of labels(old)) if (symbols.has(key(label))) add(label);
      for (const motif of old.motifs ?? []) if (motifs.has(motif.id)) add(motifs.get(motif.id));
      const oldCue = key(old.cue);
      const sameCue = cue && cue === oldCue;
      if (cue && !shared.has(cue) && mentioned(cue, prose(old))) add(entry.cue);
      if (oldCue && !shared.has(oldCue) && mentioned(oldCue, target)) add(old.cue);
      let score = (sameCue ? 10 : 0) + 4 * shared.size;
      // Aside from explicit cues and motifs, at least one side must be a
      // personal association. Two passing mentions alone are not a link.
      let best = "",
        both = false;
      function consider(part, direct) {
        if ((direct && !both) || (both === direct && part.length > best.length)) {
          best = part;
          both = direct;
        }
      }
      for (const part of phrases(old.association)) {
        if (associations.has(part)) consider(part, true);
        else if (details.has(part)) consider(part, false);
      }
      if (!both && associations.size) {
        for (const part of scene(old)) if (associations.has(part)) consider(part, false);
      }
      if (best && !shared.has(best)) {
        score += both ? 6 : 3;
        add(best);
      }
      if (shared.size) matches.push({ id: old.id, shared: [...shared.values()], date: old.date, score });
    }
    return matches
      .sort((a, b) => b.score - a.score || b.date.localeCompare(a.date))
      .map(({ id, shared }) => ({ id, shared }));
  }
  return { summary, related };
})();
if (typeof module !== "undefined" && module.exports) module.exports = DreamPatterns;
