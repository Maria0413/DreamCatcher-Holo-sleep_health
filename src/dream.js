// Dream pages. Keep drafts in memory, derived readings out of storage and all
// diary content out of navigation, network requests and diagnostic messages.
const inDreams = () => location.hash.endsWith("-dream");
const DreamBook = (() => {
  const root = $("dreams"),
    dialog = $("dreamPrompt");
  const blank = () => ({
    id: "",
    date: localDay(),
    title: "",
    body: "",
    cue: "",
    emotion: "",
    stress: null,
    association: "",
    continuation: "",
    note: "",
    variant: 0,
  });
  let list = [],
    enriched = [],
    draft,
    dirty = false,
    reading = false,
    angle = 0,
    mode = "initial",
    active = false,
    days = 14,
    end = "",
    query = "",
    filterIds = null,
    limit = 6,
    waiting = false,
    readOnly = false;
  const feelings = () => ({
    "": t("还说不清", "Not sure", "잘 모르겠어요"),
    calm: t("平静", "Calm", "평온함"),
    happy: t("开心", "Happy", "기쁨"),
    afraid: t("害怕", "Scared", "두려움"),
    sad: t("难过", "Sad", "슬픔"),
    angry: t("生气", "Angry", "화남"),
    confused: t("困惑", "Confused", "혼란스러움"),
    relieved: t("松了一口气", "Relieved", "안도감"),
  });
  const esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  const clip = (s, n) => (Array.from(s).length > n ? Array.from(s).slice(0, n).join("") + "…" : s);
  const nameOf = (e) => e.title.trim() || clip(e.body.trim(), 34);
  const message = (s, err = false) => {
    const el = $("dNotice");
    if (el) {
      el.textContent = s;
      el.classList.toggle("d-error", err);
    }
  };
  const fail = (err) =>
    ({
      storage: t(
        "浏览器无法保存。请检查可用空间和网站存储权限。",
        "Storage unavailable. Check space and site permissions.",
        "저장 공간과 사이트 권한을 확인하세요.",
      ),
      corrupt: t(
        "手记格式损坏或版本不匹配。",
        "Damaged or incompatible journal.",
        "파일이 손상되었거나 버전이 다릅니다.",
      ),
      locked: t(
        "密码不对，或文件已损坏。",
        "Wrong password or damaged file.",
        "비밀번호가 다르거나 파일이 손상됐어요.",
      ),
      crypto: t(
        "这里无法使用加密，请用更新的浏览器打开 HTTPS 在线版。",
        "Use the HTTPS version in a recent browser for encryption.",
        "최신 브라우저에서 HTTPS 버전을 열어 주세요.",
      ),
      conflict: t(
        "其他页面改过这本手记。请先复制未保存的内容，再刷新。",
        "Journal changed elsewhere. Copy unsaved text before reloading.",
        "다른 창에서 변경됐어요. 글을 복사한 뒤 새로고침하세요.",
      ),
      invalid: t(
        "检查日期与内容。每本最多 5,000 篇。",
        "Check date and text. Limit 5,000 entries.",
        "날짜와 내용을 확인하세요. 최대 5,000개까지 저장됩니다.",
      ),
    })[err?.code] ||
    t(
      "操作没有完成，请重试。",
      "Couldn’t complete that action. Please retry.",
      "완료하지 못했어요. 다시 시도하세요.",
    );
  const changed = () => {
    dirty = true;
    if ($("dKeep")) $("dKeep").textContent = $("dSave").textContent;
    message(t("有改动，记得保存。", "Unsaved changes", "저장하지 않은 내용이 있어요."));
  };
  const leave = () =>
    !dirty ||
    confirm(t("放弃这次没保存的改动吗？", "Discard unsaved edits?", "저장하지 않은 내용을 버릴까요?"));
  const go = (id) => {
    const el = $(id);
    if (el && inDreams()) {
      el.scrollIntoView({ block: "nearest" });
      el.focus({ preventScroll: true });
    }
  };
  const setList = (rows) => {
    list = rows.slice().sort((a, b) => b.date.localeCompare(a.date));
    index();
  };
  const index = () => (enriched = list.map((e) => ({ ...e, motifs: DreamLens.read(e, lang).motifs })));
  function passwordFields(newKey) {
    return `<label>${t("手记密码", "Journal password", "일기 비밀번호")}<input id="dPass" type="password" autocomplete="off" maxlength="256" required></label>${newKey ? `<label>${t("再输入一次", "Repeat password", "비밀번호 확인")}<input id="dAgain" type="password" autocomplete="off" maxlength="256" required></label>` : ""}`;
  }
  // Use a dedicated dialog, never a URL or an HTML form submission.
  function askPassword(newKey, canSkip = false) {
    return new Promise((resolve) => {
      const close = (p) => {
        dialog.oncancel = null;
        dialog.close();
        dialog.replaceChildren();
        resolve(p);
      };
      dialog.innerHTML = `<section class="entry"><h2 id="dpTitle">${newKey ? t("给手记上锁", "Protect this journal", "일기 잠금 설정") : t("备份密码", "Backup password", "백업 비밀번호")}</h2>
      <p>${newKey ? t("密码至少 8 位。手记和以后的备份一起加密，忘记密码无法找回。", "Use 8 or more characters. The journal and future backups will be encrypted. Lost passwords cannot be recovered.", "8자 이상 입력하세요. 일기와 이후 백업이 암호화됩니다. 비밀번호를 잊으면 복구할 수 없어요.") : t("输入导出时的密码。", "Enter the password used for this backup.", "백업할 때 사용한 비밀번호를 입력하세요.")}</p>
      ${passwordFields(newKey)}<p id="dpError" role="alert" class="d-error"></p>
      <div class="actions"><button id="dpOK" class="primary">${newKey ? t("加密保存", "Encrypt & save", "암호화 저장") : t("打开", "Open", "열기")}</button><button id="dpCancel">${t("取消", "Cancel", "취소")}</button></div>
      ${canSkip ? `<button id="dpPlain" class="d-link">${t("跳过密码，明文保存在此浏览器", "Save unencrypted in this browser", "비밀번호 없이 이 브라우저에 저장")}</button>` : ""}</section>`;
      dialog.oncancel = (e) => {
        e.preventDefault();
        close(null);
      };
      $("dpCancel").onclick = () => close(null);
      if (canSkip) $("dpPlain").onclick = () => close("");
      $("dpOK").onclick = () => {
        const p = $("dPass").value;
        if (!p.trim() || (newKey && (p.length < 8 || p !== $("dAgain").value))) {
          $("dpError").textContent = t(
            "请检查密码和重复输入。",
            "Check your password and confirmation.",
            "비밀번호를 다시 확인하세요.",
          );
          return;
        }
        close(p);
      };
      dialog.onkeydown = (e) => {
        if (e.key === "Enter" && e.target.tagName === "INPUT" && !e.isComposing) $("dpOK").click();
      };
      dialog.showModal();
      $("dPass").focus();
    });
  }
  const statusLine = () => '<p id="dNotice" role="status" aria-live="polite"></p>';
  function locked() {
    root.innerHTML = `<section class="entry d-locked"><div class="entryTitle">${drawings.lock}<h2>${t("打开手记", "Unlock journal", "일기 잠금 해제")}</h2></div>${passwordFields(false)}
    <button class="primary" id="dUnlock">${t("解锁", "Unlock", "잠금 해제")}</button>${statusLine()}</section>`;
    $("dUnlock").onclick = () =>
      run(async () => {
        let rows = await DreamStore.open($("dPass").value);
        setList(rows);
        active = true;
        render();
      });
    $("dPass").onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing) $("dUnlock").click();
    };
  }
  async function run(fn) {
    if (waiting) return;
    waiting = true;
    root.inert = true;
    try {
      await fn();
    } catch (e) {
      message(fail(e), true);
      $("dNotice")?.scrollIntoView({ block: "nearest" });
    } finally {
      root.inert = false;
      waiting = false;
    }
  }
  async function show() {
    if (waiting) return;
    if (active || readOnly) {
      index();
      render();
      return;
    }
    draft = blank();
    try {
      mode = DreamStore.status();
      if (mode === "locked") {
        locked();
        return;
      }
      setList(await DreamStore.open());
      active = true;
      render();
    } catch (e) {
      readOnly = true;
      render();
      message(fail(e), true);
    }
  }
  function lock() {
    DreamStore.lock();
    active = false;
    dirty = false;
    reading = false;
    draft = blank();
    setList([]);
    query = "";
    filterIds = null;
    limit = 6;
    angle = 0;
    end = "";
    locked();
  }
  function toolbar() {
    const normal = mode !== "locked";
    return `<div class="d-tools"><span>${drawings.lock}${readOnly ? t("只能试读，无法保存", "Reading only, storage unavailable", "저장 불가") : mode === "empty" ? t("仅存此浏览器，首次可加密", "Only in this browser. Encrypt on first save.", "이 브라우저에만 저장돼요. 처음 저장할 때 암호화할 수 있어요.") : normal ? t("此浏览器 · 未加密", "This browser · Unencrypted", "이 브라우저 · 암호화 안 됨") : t("此浏览器 · 已加密", "This browser · Encrypted", "이 브라우저 · 암호화됨")}</span>
     ${normal ? "" : `<button id="dLock" class="d-link">${t("上锁", "Lock", "잠그기")}</button>`}
     <button class="d-link" id="dJump">${t("回看与趋势", "Review & trends", "기록과 추이")} ↓</button></div>`;
  }
  function render() {
    root.innerHTML =
      toolbar() +
      `<div class="entryGrid" id="dBook">
    <section class="entry d-write">
     <div class="entryTitle">${drawings.pen}<h2 id="dHeading"></h2><button class="d-link" id="dNew">${drawings.plus}${t("新梦", "New", "새 일기")}</button></div>
     <div class="d-pair"><label>${t("醒来日期", "Woke on", "일어난 날")}<input type="date" id="dDate" max="${localDay()}" min="0001-01-01"></label>
     <label>${t("给梦起个名字", "Title", "제목")}<input id="dTitle" maxlength="120" placeholder="${t("选填", "Optional", "선택")}"></label></div>
     <label class="d-text">${t("我梦见…", "I dreamed…", "내가 꾼 꿈…")}<textarea spellcheck="false" id="dBody" maxlength="20000" rows="4" placeholder="${t("只记得一句话、一个画面也可以。", "Even a single image or sentence is enough.", "한 장면이나 한마디만 기억나도 괜찮아요.")}"></textarea></label>
     <label>${t("最在意的细节", "Key detail", "마음에 남은 장면")}<input id="dCue" maxlength="120" placeholder="${t("如，没赶上的末班车", "e.g. the last train", "예) 놓친 막차")}"></label>
     <div class="d-pair">
     <label>${t("醒来的心情", "Mood on waking", "깨어난 기분")}<select id="dEmotion">${Object.entries(
       feelings(),
     )
       .map(([k, v]) => `<option value="${k}">${v}</option>`)
       .join("")}</select></label>
     <label>${t("当天压力 · 自评", "Stress that day", "그날 느낀 스트레스")}<select id="dStress"><option value="">${t("先不打分", "Skip rating", "건너뛰기")}</option>${Array.from({ length: 11 }, (_, i) => `<option value="${i}">${i}${i === 0 ? t(" · 没压力", " · None", " · 없음") : i === 10 ? t(" · 非常大", " · Extreme", " · 매우 큼") : ""}</option>`).join("")}</select></label>
     </div>
     <div class="actions"><button id="dRead" class="primary">${t("帮我解梦", "Read my dream", "꿈 풀이")} ${drawings.arrow}</button>
     <button class="d-link" id="dSave"></button><button class="d-danger" id="dDelete">${t("删除", "Delete", "삭제")}</button></div>${statusLine()}
    </section>
    <section class="entry d-right" id="dRight" tabindex="-1">
       <div class="entryTitle">${drawings.book}<h2>${t("换个角度看梦", "Another angle", "다른 시선으로")}</h2></div>
       <div id="dReading"></div>
    </section>
   </div>
   <section id="dReview" tabindex="-1"></section><section id="dArchive"></section>
   <div id="dStorage"></div>`;
    $("dHeading").textContent = draft.id
      ? t("重读这个梦", "Revisit a dream", "다시 읽기")
      : t("记一个梦", "A new dream", "꿈 기록하기");
    $("dSave").textContent = draft.id
      ? t("保存修改", "Save edits", "수정 저장")
      : t("保存手记", "Save entry", "일기 저장");
    $("dDelete").hidden = !draft.id;
    $("dSave").disabled = readOnly;
    bind(["date", "title", "body", "cue", "emotion", "stress"]);
    $("dRead").onclick = () => {
      if (!draft.body.trim()) {
        emptyBody();
        return;
      }
      message(dirty ? t("尚未保存", "Not saved yet", "아직 저장하지 않았어요.") : "");
      reading = true;
      renderReading();
      go("dRight");
    };
    $("dNew").onclick = () => loadEntry();
    $("dJump").onclick = () => {
      $("dReview").scrollIntoView();
      $("dReview").focus({ preventScroll: true });
    };
    $("dSave").onclick = save;
    $("dDelete").onclick = removeEntry;
    if ($("dLock"))
      $("dLock").onclick = () => {
        if (leave()) lock();
      };
    if (dirty) changed();
    renderReading();
    review();
    archive();
    storage();
  }
  function bind(keys) {
    for (const key of keys) {
      const el = $("d" + key[0].toUpperCase() + key.slice(1));
      if (!el) continue;
      el.value = draft[key] ?? "";
      el.oninput = () => {
        draft[key] = key === "stress" ? (el.value === "" ? null : +el.value) : el.value;
        changed();
        if (["body", "cue", "emotion", "title"].includes(key) && reading) {
          reading = false;
          renderReading();
        }
      };
    }
  }
  function emptyBody() {
    message(
      t(
        "先写下一句梦里的画面。",
        "Write a detail from your dream first.",
        "꿈에서 본 장면을 한 줄 적어 주세요.",
      ),
      true,
    );
    go("dBody");
  }
  function loadEntry(row) {
    if (!leave()) return;
    draft = row ? { ...row } : blank();
    angle = 0;
    dirty = false;
    reading = !!row;
    render();
    $("dBook").scrollIntoView({ block: "start" });
    if (!row) $("dBody").focus({ preventScroll: true });
  }

  function renderReading() {
    const out = $("dReading"),
      footer = t(
        "本地关键词提示 · 民俗仅供参考，续想是虚构的。",
        "Local keyword prompts. Folklore is cultural context and the next scene is fiction.",
        "기기에 내장된 키워드로 풀이해요. 민속 해석은 참고용이며 다음 장면은 상상입니다.",
      );
    if (!reading) {
      const choices = [
        [
          t("解梦", "Interpret", "꿈 풀이"),
          t(
            "从醒来的感受读一遍，再对照《周公解梦》里的意象。",
            "Start with how you felt. Compare an image with Chinese dream lore.",
            "깨어난 감정과 《주공해몽》에 등장하는 상징을 함께 살펴봐요.",
          ),
        ],
        [
          t("联想", "Associate", "연상"),
          t(
            "梦里的那个人、那扇门，让你想起了什么？",
            "Who or what does that door, or that face, remind you of?",
            "꿈에 나온 사람이나 문을 보면 어떤 기억이 떠오르나요?",
          ),
        ],
        [
          t("续想", "Continue", "이어 쓰기"),
          t(
            "从醒来前的最后一幕，试着往下走一步。",
            "Pick up the scene a moment before you woke.",
            "잠에서 깨기 직전 장면을 조금 더 이어 가 봐요.",
          ),
        ],
      ];
      out.innerHTML = `<div class="d-suggestions">${choices.map(([k, v], i) => `<button data-try="${i}"><strong>${k}</strong><span>${v}</span></button>`).join("")}</div><p class="muted">${footer}</p>`;
      out.querySelectorAll("button").forEach(
        (b) =>
          (b.onclick = () => {
            angle = +b.dataset.try;
            $("dRead").click();
          }),
      );
      return;
    }
    const r = DreamLens.read(draft, lang);
    const tabNames = [
      t("解梦", "Reading", "꿈 풀이"),
      t("联想", "Associate", "연상"),
      t("续想", "Continue", "이어 쓰기"),
    ];
    const tab = `<div class="toggle d-angles">${tabNames.map((s, i) => `<button data-angle="${i}" aria-pressed="${angle === i}">${s}</button>`).join("")}</div>`;
    const field = (id, label, placeholder) =>
      `<label class="d-text">${label}<textarea id="d${id}" spellcheck="false" rows="3" maxlength="8000" placeholder="${placeholder}"></textarea></label>`;
    const alternative = r.otherAngles.length
      ? `<details class="d-alt">
    <summary>${t("也可以从这里看", "Other details to explore", "다른 장면도 살펴보기")} · ${r.otherAngles.map((a) => esc(a.label)).join(" / ")}</summary>
    ${r.otherAngles.map((a) => `<h3>${esc(a.label)}</h3><p>${esc(a.idea)} ${esc(a.question)}</p>`).join("")}</details>`
      : "";
    const content = [
      `<h3>${t("从感受出发", "Start with the feeling", "감정부터 살펴봐요")}</h3><p>${esc(r.reflection)}</p>${alternative}
      <h3>${t("民俗对照 · 周公解梦", "Chinese folklore · Zhougong", "민속 이야기 · 주공해몽")}</h3><p>${esc(r.folk)}</p>
      ${field("Note", t("我的理解", "My take", "나의 해석"), t("我觉得这个梦是在说…", "To me, this dream is about…", "내가 느끼기에 이 꿈은…"))}`,
      `<h3>${t("最先想到什么？", "What comes to mind?", "가장 먼저 떠오르는 것은?")}</h3><p>${esc(r.association)}</p>
      ${field("Association", t("我的联想", "My associations", "떠오른 기억"), t("突然想起一件事…", "It brings me back to…", "문득 생각난 일이 있어요…"))}`,
      `<h3>${t("如果梦还没结束", "If the dream went on", "꿈이 계속됐다면")} · ${draft.variant + 1}/3</h3><p>${esc(r.continuation)}</p>
       <button id="dNext" class="d-link">${icon("reset")}${t("换个走向", "Another direction", "다르게 상상하기")}</button>
       ${field("Continuation", t("我想这样接下去", "My next scene", "내가 이어 쓴 장면"), t("接着，我…", "Then I…", "그다음 나는…"))}`,
    ][angle];
    out.innerHTML =
      tab +
      `<div class="d-prose" aria-live="polite">${content}</div>
       <div class="actions"><button id="dKeep" class="primary" ${readOnly ? "disabled" : ""}>${$("dSave").textContent}</button><button class="d-link" id="dAdvance">${tabNames[(angle + 1) % 3]} ${drawings.arrow}</button></div>
       <div id="dRelated"></div><p class="muted">${footer}</p>`;
    bind(["association", "continuation", "note"]);
    $("dKeep").onclick = save;
    if ($("dNext"))
      $("dNext").onclick = () => {
        draft.variant = (draft.variant + 1) % 3;
        changed();
        renderReading();
        go("dNext");
      };
    out.querySelectorAll("[data-angle]").forEach(
      (b) =>
        (b.onclick = () => {
          angle = +b.dataset.angle;
          renderReading();
          out.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        }),
    );
    $("dAdvance").onclick = () => {
      angle = (angle + 1) % 3;
      renderReading();
      go("dRight");
    };
    const related = DreamPatterns.related({ ...draft, motifs: r.motifs }, enriched).slice(0, 3);
    if (related.length) {
      $("dRelated").innerHTML =
        `<h3>${t("以前也梦到过", "Echoes in your journal", "전에 꾼 비슷한 꿈")}</h3>` +
        related
          .map(({ id, shared }) => {
            const other = list.find((e) => e.id === id);
            const then = other.association.trim() || other.note.trim();
            const comparison = then
              ? t(
                  `上次你写过「${esc(clip(then, 100))}」。今天再读这句话，还是同样的感觉吗？`,
                  `Last time you wrote “${esc(clip(then, 100))}”. Does that still ring true today?`,
                  `그때 ‘${esc(clip(then, 100))}’라고 적었어요. 오늘도 같은 느낌인가요?`,
                )
              : "";
            return `<details><summary>${other.date} · ${esc(clip(shared.join(" · "), 52))}</summary>
          <strong>${esc(nameOf(other))}</strong><p>${esc(clip(other.body, 160))}</p>
          ${comparison ? `<p>${comparison}</p>` : ""}
          <button data-recall="${id}" class="d-link">${t("打开这篇", "Reopen entry", "이 일기 열기")}</button></details>`;
          })
          .join("");
      out
        .querySelectorAll("[data-recall]")
        .forEach((b) => (b.onclick = () => loadEntry(list.find((e) => e.id === b.dataset.recall))));
    }
  }
  function resetArchive() {
    filterIds = null;
    query = "";
    limit = 6;
  }
  function save() {
    if (!draft.body.trim()) {
      emptyBody();
      return;
    }
    if (!draft.date || draft.date > localDay() || !$("dDate").validity.valid) {
      message(
        t(
          "请检查醒来日期，最晚可填今天。",
          "Check the wake date. Use today or earlier.",
          "오늘까지의 날짜로 입력해 주세요.",
        ),
        true,
      );
      go("dDate");
      return;
    }
    run(async () => {
      const p = mode === "empty" ? await askPassword(true, true) : "";
      if (p === null) return;
      const id =
        draft.id ||
        Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
      const copy = { ...draft, id };
      await persist([copy, ...list.filter((e) => e.id !== id)], p);
      draft = copy;
      dirty = false;
      reading = true;
      end = "";
      resetArchive();
      render();
      const text = t(
        "已保存，可以从下方回看。",
        "Saved. Find it in your journal below.",
        "저장했어요. 아래에서 다시 읽을 수 있어요.",
      );
      message(text);
      $("dKeep").textContent = t("已保存 ✓", "Saved ✓", "저장 완료 ✓");
    });
  }
  async function persist(rows, p = "") {
    await DreamStore.save(rows, p);
    mode = DreamStore.status();
    setList(rows);
  }
  function removeEntry() {
    if (
      !draft.id ||
      !confirm(
        t(
          "从此浏览器删除这个梦和笔记？",
          "Delete this dream and its notes from this browser?",
          "이 브라우저에서 꿈과 메모를 삭제할까요?",
        ),
      )
    )
      return;
    run(async () => {
      await persist(list.filter((e) => e.id !== draft.id));
      draft = blank();
      dirty = false;
      reading = false;
      angle = 0;
      resetArchive();
      render();
      message(t("已删除。", "Deleted.", "삭제했어요."));
    });
  }
  function storage() {
    if (readOnly) return;
    const enc = mode === "locked";
    $("dStorage").innerHTML =
      `<details><summary>${drawings.lock}${t("隐私、备份与恢复", "Privacy & backups", "개인정보와 백업")}</summary>
      <p>${t("点保存才会写入此浏览器，不上传、不跨设备同步。清除网站数据或结束无痕浏览可能丢失手记。未加密时，同一浏览器的使用者和同源网页可能读到内容。建议加密，离开前上锁，定期导出。", "Save writes to this browser only. No upload or sync. Clearing site data or ending private browsing may erase entries. Other users of this browser and pages on this origin can potentially read unencrypted data. Encrypt, lock before leaving and keep backups.", "저장한 내용은 이 브라우저에만 남으며 업로드하거나 동기화하지 않아요. 사이트 데이터를 지우거나 비공개 모드를 종료하면 사라질 수 있어요. 암호화하지 않으면 이 브라우저를 쓰는 사람이나 같은 출처의 페이지가 읽을 수 있어요. 암호화 후 떠나기 전에 잠그고 주기적으로 백업하세요.")}</p>
      <p>${t("备份只含已保存的梦。恢复时只添加新条目，相同编号保留本机版本。", "Backups contain saved entries only. Restore adds new IDs and keeps the local version of existing IDs.", "저장한 꿈만 백업해요. 복원할 때는 새로운 항목만 추가하고 같은 ID의 기존 일기는 유지해요.")}</p>
      <div class="actions">
      ${mode === "plain" ? `<button class="d-link" id="dEncrypt">${t("给已有手记加密", "Encrypt journal", "기존 일기 암호화")}</button>` : ""}
      <button class="d-link" id="dExport" ${list.length ? "" : "disabled"}>${icon("down")}${enc ? t("导出加密备份", "Encrypted backup", "암호화 백업") : t("导出明文备份", "Unencrypted backup", "암호화 없이 백업")}</button>
      <button id="dImport" class="d-link">${t("恢复备份", "Restore backup", "복원")}</button>
      <input type="file" id="dFile" accept=".json,application/json" hidden>
      ${mode !== "empty" ? `<button id="dErase" class="d-danger">${t("清空手记", "Erase journal", "모두 삭제")}</button>` : ""}</div><p id="dStatus" role="status"></p></details>`;
    if ($("dEncrypt"))
      $("dEncrypt").onclick = () =>
        run(async () => {
          const p = await askPassword(true);
          if (p) {
            await persist(list, p);
            render();
            message(t("已加密。", "Encrypted.", "암호화했어요."));
            $("dNotice").scrollIntoView({ block: "nearest" });
          }
        });
    $("dExport").onclick = () =>
      run(async () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([DreamStore.backup()], { type: "application/json" }));
        a.download = "DreamCatcher-" + localDay() + ".json";
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      });
    $("dImport").onclick = () => $("dFile").click();
    $("dFile").onchange = (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      if (!file) return;
      run(async () => {
        const corrupt = () => {
          throw { code: "corrupt" };
        };
        if (file.size > 32 * 1024 * 1024) corrupt();
        const raw = await file.text();
        let protectedBackup;
        try {
          protectedBackup = typeof JSON.parse(raw)?.ciphertext === "string";
        } catch {
          corrupt();
        }
        let p = protectedBackup ? await askPassword(false) : "";
        if (p === null) return;
        const rows = await DreamStore.restore(raw, p);
        const ids = new Set(list.map((e) => e.id));
        const fresh = rows.filter((e) => !ids.has(e.id));
        if (!fresh.length) {
          $("dStatus").textContent = t("没有新条目。", "No new entries.", "새로운 항목이 없어요.");
          return;
        }
        if (
          !confirm(
            t(
              `添加 ${fresh.length} 篇，保留本机已有内容。`,
              `Add ${fresh.length} entries and keep existing ones?`,
              `기존 기록을 유지하고 ${fresh.length}개를 추가할까요?`,
            ) +
              (protectedBackup && !enc
                ? t(
                    " 整本手记将使用备份密码。",
                    " This journal will use the backup password.",
                    " 일기 전체에 백업 비밀번호를 사용해요.",
                  )
                : ""),
          )
        )
          return;
        if (!protectedBackup && mode === "empty") p = await askPassword(true, true);
        if (p === null) return;
        await persist([...list, ...fresh], p);
        resetArchive();
        render();
        document.querySelector("#dStorage details").open = true;
        $("dStatus").textContent = t("已恢复", "Restored", "복원 완료") + " · " + fresh.length;
        $("dStatus").scrollIntoView({ block: "nearest" });
      });
    };
    if ($("dErase"))
      $("dErase").onclick = () => {
        if (
          !confirm(
            t(
              "清空这台设备上的全部梦境和草稿？此操作无法撤销。",
              "Permanently erase all dreams and drafts from this browser?",
              "모든 꿈과 초안을 삭제할까요? 되돌릴 수 없어요.",
            ),
          )
        )
          return;
        run(async () => {
          await DreamStore.erase();
          setList([]);
          mode = "empty";
          draft = blank();
          dirty = false;
          reading = false;
          angle = 0;
          end = "";
          resetArchive();
          render();
        });
      };
  }

  function review() {
    const view = $("dReview"),
      fmt = (n) => (n === null ? "—" : n.toFixed(1));
    const { current: c, previous: p, delta } = DreamPatterns.summary(enriched, end || localDay(), days);
    const filters = [];
    const pick = (ids, content, cls = "d-link", name = "") => {
      const n = filters.push(ids) - 1;
      return `<button data-pick="${n}" class="${cls}" ${ids.length ? "" : "disabled"} ${name ? `aria-label="${esc(name)}" title="${esc(name)}"` : ""}>${content}</button>`;
    };
    const compared =
      delta === null
        ? t(
            "两个时段各有 3 天评分后，再比较变化。",
            "Rate at least 3 days in each period for a comparison.",
            "각 기간에 3일 이상 점수를 매기면 변화를 비교할 수 있어요.",
          )
        : Math.abs(delta) < 0.05
          ? t("和上一段持平。", "About the same as before.", "이전과 비슷해요.")
          : delta > 0
            ? t(
                `比前 ${days} 天高 ${fmt(delta)} 分。`,
                `Up ${fmt(delta)} from the previous ${days} days.`,
                `이전 ${days}일보다 ${fmt(delta)}점 높아요.`,
              )
            : t(
                `比前 ${days} 天低 ${fmt(-delta)} 分。`,
                `Down ${fmt(-delta)} from the previous ${days} days.`,
                `이전 ${days}일보다 ${fmt(-delta)}점 낮아요.`,
              );
    const above = c.days.filter((x) => x.score !== null && x.score >= 7);
    const series = c.days
      .map((d, i) => {
        const label =
          d.date + " · " + (d.score === null ? t("未评分", "Unrated", "미기록") : fmt(d.score) + "/10");
        return pick(
          d.ids,
          `<i style="height:${d.score === null ? 0 : Math.max(3, d.score * 10)}%"></i><small>${days <= 7 || i === 0 || i === days - 1 || (days === 14 && i % 3 === 0) ? d.date.slice(8) : ""}</small>`,
          "d-mark" + (d.score === null ? " d-gap" : ""),
          label,
        );
      })
      .join("");
    const tags = (items, get) =>
      items
        .slice(0, 6)
        .map((item) => pick(item.ids, esc(get(item.key)) + " × " + item.count, "d-tag"))
        .join("");
    const compareLink = (link) =>
      link
        ? `<p class="d-compare">${t(`记录了「${esc(link.key)}」的 ${link.days} 天，压力自评平均 ${fmt(link.mean)} 分。其余有评分的 ${link.otherDays} 天平均 ${fmt(link.others)} 分。两者同时出现，不代表因果。`, `On ${link.days} days featuring “${esc(link.key)}”, stress averaged ${fmt(link.mean)}. On ${link.otherDays} other rated days it averaged ${fmt(link.others)}. This comparison cannot establish cause.`, `‘${esc(link.key)}’ 기록이 있는 ${link.days}일의 스트레스 평균은 ${fmt(link.mean)}점, 그 외 점수를 기록한 ${link.otherDays}일은 ${fmt(link.others)}점이에요. 인과관계는 알 수 없어요.`)}</p>`
        : "";
    const themeNote =
      compareLink(c.links[0]) +
      (c.links.length > 1
        ? `<details class="d-alt"><summary>${t("其他画面与压力", "Other images & stress", "다른 장면과 스트레스")}</summary>${c.links.slice(1, 6).map(compareLink).join("")}</details>`
        : "");
    view.innerHTML = `<div class="entryTitle">${drawings.calendar}<h2>${t("这段时间的我", "Looking back", "요즘의 나")}</h2>
    <div class="toggle">${[7, 14, 30].map((n) => `<button aria-pressed="${n === days}" data-period="${n}">${n}${t(" 天", " days", "일")}</button>`).join("")}</div></div>
    <div class="d-dates"><label>${t("截至", "Through", "마지막 날")} <input type="date" id="dEnd" min="0001-01-01" max="${localDay()}" value="${c.end}"></label>
    ${pick(
      c.days.flatMap((d) => d.ids),
      t(
        `这 ${days} 天的梦 · ${c.count} 篇`,
        `Dreams in this period · ${c.count}`,
        `이 기간의 꿈 · ${c.count}개`,
      ),
    )}</div>
    ${
      !c.count
        ? `<p class="muted">${t("这段时间还没有手记。保存后，这里会汇总反复出现的画面、醒来的心情和压力自评。", "No entries in this period. Save dreams to compare recurring images, moods and stress ratings.", "이 기간에 기록이 없어요. 꿈을 저장하면 반복된 장면과 기분, 스트레스 점수를 볼 수 있어요.")}</p>`
        : `<div class="d-summary">
     <div><h3>${t("压力自评", "Self-rated stress", "스트레스 자가 점수")} · ${c.rated}/${days} ${t("天", "days", "일")}</h3>
      <div class="d-score"><strong>${fmt(c.mean)}</strong> / 10</div>
      <p>${c.rated ? compared : t("记录一次当天的感受就能开始。", "Start with a rating for one day.", "하루의 느낌부터 기록해 보세요.")}</p>
      ${
        c.rated
          ? `<div class="d-chart">${series}</div>
      <div class="d-scale"><span>${c.start}</span><span>${c.end}</span></div>
      ${pick(
        above.flatMap((d) => d.ids),
        t(
          `自评达到 7 分的有 ${above.length} 天`,
          `Rated 7 or above on ${above.length} days`,
          `7점 이상인 날 · ${above.length}일`,
        ),
      )}
      <p class="muted">${t("上一段", "Previous period", "이전 기간")} · ${p.start} – ${p.end} · ${fmt(p.mean)} / 10 (${p.rated}/${days})</p>`
          : ""
      }
     </div>
     <div><h3>${t("常见画面", "Common images", "자주 나온 장면")}</h3>
       <div class="d-tags">${tags(c.themes, (k) => k) || t("写下最在意的细节，就可以按它回看。", "Add a key detail to find it again.", "마음에 남은 장면을 적으면 다시 찾을 수 있어요.")}</div>
       <h3>${t("醒来时", "On waking", "깨어났을 때")}</h3>
       <div class="d-tags">${tags(c.emotions, (k) => feelings()[k]) || "—"}</div>${themeNote}
       <p class="muted">${t("点柱形图、画面或心情，翻回对应的梦。", "Tap a bar, theme or feeling to find the entries.", "막대나 장면, 감정을 누르면 해당 일기를 볼 수 있어요.")}</p>
     </div></div>
     <p class="muted">${t("仅统计你填的 0–10 分。同一天取平均，漏记留空。7 分只用于筛选，梦境和分数不用于诊断。", "Only your 0–10 ratings count. Same-day ratings are averaged and gaps stay blank. 7 is a filter only. No diagnosis is made.", "직접 매긴 0~10점만 사용해요. 같은 날은 평균을 내고 빈 날은 제외해요. 7점은 검색 기준일 뿐이며 진단에 사용하지 않아요.")}</p>`
    }`;
    view.querySelectorAll("[data-period]").forEach(
      (b) =>
        (b.onclick = () => {
          days = +b.dataset.period;
          filterIds = null;
          review();
          archive();
        }),
    );
    $("dEnd").onchange = (e) => {
      if (!e.target.value || !e.target.validity.valid) return;
      end = e.target.value;
      filterIds = null;
      review();
      archive();
    };
    view.querySelectorAll("[data-pick]").forEach(
      (b) =>
        (b.onclick = () => {
          filterIds = new Set(filters[+b.dataset.pick]);
          query = "";
          limit = 6;
          archive();
          $("dArchive").scrollIntoView({ block: "start" });
          $("dAll").focus({ preventScroll: true });
        }),
    );
  }
  function archive() {
    const el = $("dArchive");
    el.innerHTML = `<div class="entryTitle">${drawings.book}<h2>${t("翻翻旧梦", "Past dreams", "지난 꿈")}</h2>
    <button class="d-link" id="dAll">${t("全部", "All", "전체")} · ${list.length}</button></div>
    <label class="d-search">${t("查找", "Search", "검색")} <input id="dSearch" type="search" maxlength="200" autocomplete="off" placeholder="${t("梦、日期、联想、续想或笔记", "Dream, date, notes or next scene", "꿈, 날짜, 연상, 이어 쓴 글, 메모")}"></label>
    <div id="dResults"></div>`;
    $("dSearch").value = query;
    $("dSearch").oninput = (e) => {
      query = e.target.value;
      limit = 6;
      results();
    };
    $("dAll").onclick = () => {
      resetArchive();
      archive();
    };
    results();
  }
  function results() {
    const key = query.toLowerCase().trim();
    const matches = enriched.filter(
      (e) =>
        (!filterIds || filterIds.has(e.id)) &&
        (!key ||
          [
            e.date,
            e.title,
            e.cue,
            e.body,
            e.note,
            e.association,
            e.continuation,
            feelings()[e.emotion],
            ...e.motifs.map((m) => m.label),
          ].some((v) => v.toLowerCase().includes(key))),
    );
    $("dResults").innerHTML =
      (filterIds
        ? `<button id="dUnfilter" class="d-link">${t("已按上方统计筛选 · 取消", "Filtered by trend · Clear", "추이로 필터링 중 · 해제")} ×</button>`
        : "") +
      (matches.length
        ? matches
            .slice(0, limit)
            .map(
              (e) =>
                `<button class="d-row" data-entry="${e.id}"><time>${e.date}</time><strong>${esc(nameOf(e))}</strong><span>${[feelings()[e.emotion], e.stress === null ? "" : e.stress + "/10"].filter((s, i) => (i === 0 ? e.emotion : s)).join(" · ")} ›</span></button>`,
            )
            .join("")
        : `<p class="muted">${list.length ? t("没有找到，换个词试试。", "No matches. Try another word.", "다른 단어를 찾아보세요.") : t("保存第一篇后，可以在这里重读和修改。", "Save an entry to revisit or edit it here.", "일기를 저장하면 여기에서 읽고 수정할 수 있어요.")}</p>`) +
      (matches.length > limit
        ? `<button id="dMore" class="d-link">${t("再看几篇", "Show more", "더 보기")}</button>`
        : "");
    if ($("dUnfilter"))
      $("dUnfilter").onclick = () => {
        filterIds = null;
        results();
      };
    if ($("dMore"))
      $("dMore").onclick = () => {
        limit += 12;
        results();
      };
    $("dResults")
      .querySelectorAll("[data-entry]")
      .forEach((b) => (b.onclick = () => loadEntry(list.find((e) => e.id === b.dataset.entry))));
  }
  window.addEventListener("beforeunload", (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  window.addEventListener("pagehide", () => {
    if (active && mode === "locked") lock();
  });
  return { show };
})();
