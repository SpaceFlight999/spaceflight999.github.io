"use strict";

(() => {
  const article = document.querySelector(".reader [data-page-id]");
  const list = document.querySelector("#bookmark-list");
  if (!article && !list) return;
  const keyPrefix = "bloom:marks:" + new URL(document.querySelector(".brand").href).pathname + ":";
  const note = document.querySelector(".bookmark-note");
  const bounded = value => Math.max(0, Math.min(1, value));

  function read(id) {
    try {
      const saved = JSON.parse(localStorage.getItem(keyPrefix + id));
      if (saved && Number.isFinite(saved.position) && Number.isFinite(saved.updated)) return saved;
    } catch {}
    return null;
  }
  function write(id, position) {
    try {
      if (position === null) localStorage.removeItem(keyPrefix + id);
      else localStorage.setItem(keyPrefix + id, JSON.stringify({ position, updated: Date.now() }));
      return true;
    } catch {
      if (note) note.textContent = "此浏览器无法保存书签。";
      return false;
    }
  }
  if (list) {
    const rows = Array.from(list.children);
    function render() {
      const saved = [];
      for (const row of rows) {
        const mark = read(row.dataset.pageId);
        row.hidden = !mark;
        if (!mark) continue;
        row.querySelector("small span").textContent = "读到 " + Math.round(100 * mark.position) + "%";
        saved.push({ row, updated: mark.updated });
      }
      saved.sort((a, b) => b.updated - a.updated);
      for (const item of saved) list.append(item.row);
      document.querySelector("#bookmark-empty").hidden = saved.length > 0;
    }
    list.addEventListener("click", e => {
      const button = e.target.closest("button");
      if (!button) return;
      const row = button.closest("article");
      const visible = rows.filter(item => !item.hidden && item !== row);
      if (!write(row.dataset.pageId, null)) return;
      render();
      note.textContent = "已移除书签。";
      (visible[0]?.querySelector("a") || document.querySelector(".ink-link")).focus();
    });
    window.addEventListener("storage", render);
    window.addEventListener("pageshow", render);
    render();
    return;
  }

  /* Reading Font Size Switcher */
  const fontButtons = [...document.querySelectorAll(".font-size-bar button[data-font]")];
  if (fontButtons.length) {
    const applyFont = (scale, save) => {
      document.documentElement.style.setProperty("--prose-scale", scale);
      for (const btn of fontButtons) btn.setAttribute("aria-pressed", String(btn.dataset.font === scale));
      if (save) try { localStorage.setItem("bloom-prose-scale", scale); } catch {}
    };
    let stored = "1";
    try { stored = localStorage.getItem("bloom-prose-scale") || "1"; } catch {}
    if (!fontButtons.some(b => b.dataset.font === stored)) stored = "1";
    applyFont(stored, false);
    for (const btn of fontButtons) btn.addEventListener("click", () => applyFont(btn.dataset.font, true));
  }

  /* Active Scroll-Spy for Article TOC */
  const tocLinks = [...document.querySelectorAll(".article-toc a[href^='#']")];
  if (tocLinks.length) {
    const headings = tocLinks.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    let tocFrame = 0;
    const syncToc = () => {
      tocFrame = 0;
      const offset = 130;
      let current = headings[0];
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= offset) current = h;
      }
      for (const a of tocLinks) {
        a.classList.toggle("toc-active", Boolean(current && decodeURIComponent(a.hash.slice(1)) === current.id));
      }
    };
    window.addEventListener("scroll", () => { if (!tocFrame) tocFrame = requestAnimationFrame(syncToc); }, { passive: true });
    syncToc();
  }

  const id = article.dataset.pageId;
  const toggle = document.querySelector("#bookmark-toggle");
  const toggleLabel = toggle?.querySelector("span") || toggle;
  const progress = document.querySelector(".reading-progress");
  const header = document.querySelector(".site-header");
  let marked = false, dirty = false, restoring = false, timer = 0;
  function sync() {
    marked = Boolean(read(id));
    toggle.setAttribute("aria-pressed", String(marked));
    toggleLabel.textContent = marked ? "已夹书签" : "夹一枚书签";
  }
  function range() {
    const box = article.getBoundingClientRect();
    const margin = header.offsetHeight + 8;
    return { start: scrollY + box.top - margin, length: Math.max(1, box.height - innerHeight + margin) };
  }
  function position() {
    const { start, length } = range();
    return bounded((scrollY - start) / length);
  }
  function save() {
    if (dirty && marked && read(id)) write(id, position());
    dirty = false;
  }
  function track() {
    progress.value = position() * 100;
    if (!marked || restoring) return;
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(save, 240);
  }
  toggle.addEventListener("click", () => {
    if (!write(id, marked ? null : position())) return;
    dirty = false;
    sync();
    note.textContent = marked ? "书签已夹好，阅读位置会随翻页自动更新。" : "已移除书签。";
  });
  document.querySelector("#share-article").addEventListener("click", async () => {
    const url = new URL(location.href);
    url.searchParams.delete("resume");
    try {
      await navigator.clipboard.writeText(url.href);
      note.textContent = "已复制文章地址。";
    } catch {
      const field = document.createElement("input");
      field.readOnly = true;
      field.value = url.href;
      field.setAttribute("aria-label", "文章地址");
      note.replaceChildren("可选中复制地址 ", field);
      field.focus();
      field.select();
    }
  });
  sync();
  progress.hidden = false;
  progress.value = position() * 100;
  window.addEventListener("scroll", track, { passive: true });
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); });
  window.addEventListener("storage", sync);
  const mark = read(id);
  if (mark && new URL(location.href).searchParams.get("resume") === "1") {
    restoring = true;
    Promise.all([document.fonts.ready, document.readyState === "complete" ? null : new Promise(resolve => window.addEventListener("load", resolve, { once: true }))]).then(() => {
      const { start, length } = range();
      scrollTo({ top: start + mark.position * length, behavior: "instant" });
      requestAnimationFrame(() => { progress.value = position() * 100; restoring = false; });
    });
  }
})();
