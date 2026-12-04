"use strict";

function navigation() {
  const groups = all(".nav-group");
  const mobile = find("#menu-switch");
  const nav = find(".main-nav");
  const compact = matchMedia("(max-width: 820px)");
  if (!hero) {
    const here = new URL(location.href);
    for (const link of all(".nav-panel a", nav)) {
      const url = new URL(link.href);
      if (url.origin === here.origin && url.pathname === here.pathname && !url.hash) link.setAttribute("aria-current", "page");
    }
  }
  let timer;
  function closeGroups(except) {
    for (const group of groups) if (group !== except) group.open = false;
  }
  function setMobile(open) {
    nav.classList.toggle("expanded", open);
    mobile.setAttribute("aria-expanded", String(open));
    if (!open) closeGroups();
  }
  mobile?.addEventListener("click", () => setMobile(!nav.classList.contains("expanded")));
  compact.addEventListener("change", () => setMobile(false));
  for (const group of groups) {
    group.addEventListener("pointerenter", (e) => {
      if (compact.matches || e.pointerType !== "mouse") return;
      clearTimeout(timer); closeGroups(group); group.open = true;
    });
    group.addEventListener("pointerleave", () => {
      if (!compact.matches) timer = setTimeout(() => { if (!group.contains(document.activeElement)) group.open = false; }, 180);
    });
    group.querySelector("summary").addEventListener("click", (e) => {
      if (group.open && !compact.matches && e.detail && group.matches(":hover")) { e.preventDefault(); return; }
      closeGroups(group);
    });
    group.addEventListener("focusout", (e) => { if (!group.contains(e.relatedTarget)) group.open = false; });
  }
  document.addEventListener("click", (e) => {
    if (dialog?.contains(e.target)) return;
    if (e.target.closest(".main-nav a") || !e.target.closest(".masthead")) setMobile(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || dialog?.open || document.querySelector(".pswp--open")) return;
    const group = groups.find(node => node.open);
    if (group) { group.open = false; group.querySelector("summary").focus(); }
    else if (nav.classList.contains("expanded")) { setMobile(false); mobile.focus(); }
  });
  const theme = find(".theme-switch");
  if (theme) {
    function syncLabel() {
      theme.setAttribute("aria-label", document.documentElement.dataset.theme === "night" ? "切换为日间纸笺" : "切换为夜间灯火");
      theme.title = theme.getAttribute("aria-label");
    }
    theme.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "night" ? "day" : "night";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("bloom-theme", next); } catch {}
      syncLabel();
    });
    syncLabel();
  }
}
navigation();

for (const filter of all(".tool-filter")) {
  const entries = all("[data-group]", filter.nextElementSibling);
  filter.addEventListener("click", (e) => {
    const selected = e.target.closest("[data-show]");
    if (!selected) return;
    for (const button of filter.children) button.setAttribute("aria-pressed", String(selected === button));
    for (const entry of entries) entry.hidden = Boolean(selected.dataset.show && entry.dataset.group !== selected.dataset.show);
  });
}

/* Flowing scroll-spy for homepage project index (no nested scrollbar) */
function projectScrollSpy() {
  const cards = all("#project-list .work-entry");
  const links = all(".work-index a");
  if (!cards.length || !links.length) return;
  let frame = 0;
  function update() {
    frame = 0;
    const mid = window.innerHeight * 0.36;
    let active = cards[0];
    for (const card of cards) {
      if (card.getBoundingClientRect().top <= mid) active = card;
    }
    for (const a of links) {
      if (a.hash === "#" + active.id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    }
  }
  window.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
  update();
}
projectScrollSpy();

/* Gallery PhotoSwipe + Tactile Darkroom */
function setupGallery() {
  const gallery = find("#gallery");
  gallery.addEventListener("click", e => {
    const link = e.target.closest("a");
    if (!link || !window.PhotoSwipe || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const images = all("a:not([hidden])", gallery);
    const viewer = new PhotoSwipe({
      dataSource: images.map(a => ({ src: a.href, width: +a.dataset.width, height: +a.dataset.height, alt: a.querySelector("img").alt })),
      index: images.indexOf(link),
      bgOpacity: 0.94,
      showHideAnimationType: reduceMotion.matches ? "none" : "fade",
      closeTitle: "关闭", zoomTitle: "放大或缩小", arrowPrevTitle: "上一幅", arrowNextTitle: "下一幅"
    });
    viewer.init();
  });

  const canvas = find(".negative canvas");
  const img = find(".negative img");
  const ctx = canvas?.getContext("2d");
  if (!ctx) return;
  const pixel = document.createElement("canvas");
  const mask = document.createElement("canvas");
  const small = pixel.getContext("2d");
  const ink = mask.getContext("2d");
  const pctLabel = find("#darkroom-percent");
  const pctBar = find("#darkroom-bar");
  let drag = false;
  let brushRatio = 0.085;
  let strokeCount = 0;

  for (const btn of all(".brush-sizes button")) {
    btn.addEventListener("click", () => {
      brushRatio = Number(btn.dataset.brush) || 0.085;
      for (const b of all(".brush-sizes button")) b.setAttribute("aria-pressed", String(b === btn));
    });
  }

  function updateRevealPercent(forceFull) {
    if (!pctLabel || !pctBar) return;
    if (forceFull) {
      pctLabel.textContent = "已显影 100%";
      pctBar.style.width = "100%";
      return;
    }
    const sample = ink.getImageData(0, 0, mask.width, mask.height).data;
    let lit = 0, total = 0;
    for (let i = 3; i < sample.length; i += 64) {
      total++;
      if (sample[i] > 80) lit++;
    }
    const pct = total ? Math.min(100, Math.round((lit / total) * 100)) : 0;
    pctLabel.textContent = "已显影 " + pct + "%";
    pctBar.style.width = pct + "%";
  }

  function spot(context, p) {
    const r = canvas.width * brushRatio;
    const grad = context.createRadialGradient(p.x, p.y, r * 0.25, p.x, p.y, r);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.72, "rgba(0,0,0,0.85)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    context.fillStyle = grad;
    context.beginPath();
    context.arc(p.x, p.y, r, 0, Math.PI * 2);
    context.fill();
  }

  function render(cursor) {
    if (!img.naturalWidth) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixel, 0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(38, 30, 44, 0.26)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(mask, 0, 0);
    if (cursor) spot(ctx, cursor);
    ctx.globalCompositeOperation = "source-over";
  }

  function reset() {
    if (!img.naturalWidth) return;
    canvas.width = mask.width = 800;
    canvas.height = mask.height = Math.round(800 * img.naturalHeight / img.naturalWidth);
    pixel.width = 46;
    pixel.height = Math.max(1, Math.round(46 * canvas.height / 800));
    small.drawImage(img, 0, 0, pixel.width, pixel.height);
    ink.clearRect(0, 0, mask.width, mask.height);
    canvas.hidden = false;
    strokeCount = 0;
    updateRevealPercent(false);
    render();
  }

  function brush(e) {
    const r = canvas.getBoundingClientRect();
    const p = { x: (e.clientX - r.x) * canvas.width / r.width, y: (e.clientY - r.y) * canvas.height / r.height };
    if (drag) {
      spot(ink, p);
      if (++strokeCount % 6 === 0) updateRevealPercent(false);
    }
    render(p);
  }

  canvas.addEventListener("pointerdown", e => { drag = true; canvas.setPointerCapture(e.pointerId); brush(e); });
  canvas.addEventListener("pointermove", brush);
  canvas.addEventListener("lostpointercapture", () => { drag = false; updateRevealPercent(false); render(); });
  canvas.addEventListener("pointerleave", () => { if (!drag) render(); });
  find("#reveal-reset").onclick = reset;
  find("#reveal-all").onclick = () => { canvas.hidden = true; updateRevealPercent(true); };
  find("#dark-slide").onchange = e => { const selected = e.target.selectedOptions[0]; img.alt = selected.textContent; img.src = selected.value; };
  img.addEventListener("load", reset);
  reset();
}
if (find("#gallery")) setupGallery();

function setupLookup() {
  const input = find("#lookup"), form = input.form;
  const run = () => { const count = matchResults(find("#lookup-results"), input.value); find("#lookup-count").textContent = "共找到 " + count + " 篇"; };
  input.value = new URL(location.href).searchParams.get("q") || "";
  run();
  input.oninput = run;
  form.onsubmit = e => {
    e.preventDefault();
    const url = new URL(location.href);
    if (input.value.trim()) url.searchParams.set("q", input.value.trim()); else url.searchParams.delete("q");
    try { history.replaceState(null, "", url); } catch {}
    run();
  };
}
if (find("#lookup")) setupLookup();

/* Dashboard with Custom Sleek Bar Charts */
function dashboard() {
  const records = all(".activity-record"), map = find("#heatmap"), year = find("#activity-year"), links = find("#activity-links"), detail = find("#activity-detail");
  const since = find("[data-since]"), today = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Shanghai" }));
  since.textContent = String(Math.max(1, 1 + Math.floor((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.parse(since.dataset.since)) / 86400000)));

  function bars(root, names, counts, unit = "") {
    root.replaceChildren();
    const max = Math.max(1, ...counts);
    names.forEach((name, i) => {
      const row = document.createElement("div");
      row.className = "bar-item";
      const label = document.createElement("span");
      label.textContent = name;
      const track = document.createElement("span");
      track.className = "bar-track";
      track.setAttribute("aria-hidden", "true");
      const fill = document.createElement("i");
      fill.className = "bar-fill";
      fill.style.width = Math.round((counts[i] / max) * 100) + "%";
      track.append(fill);
      const val = document.createElement("span");
      val.textContent = counts[i] + unit;
      row.append(label, track, val);
      root.append(row);
    });
  }

  function draw() {
    map.replaceChildren(); links.replaceChildren(); detail.textContent = "有颜色的日期可以展开阅读。";
    const picker = find("#published-day");
    picker.replaceChildren();
    const y = Number(year.value) || today.getFullYear(), days = new Map(), week = Array(7).fill(0), hours = Array(24).fill(0);
    for (const a of records.filter(a => a.dataset.day.startsWith(String(y)))) {
      const day = a.dataset.day; if (!days.has(day)) days.set(day, []); days.get(day).push(a);
      week[(new Date(day).getUTCDay() + 6) % 7]++;
      if (a.dataset.hour !== "00:00:00") hours[Number(a.dataset.hour.slice(0, 2))]++;
    }
    for (let i = 0; i < (new Date(Date.UTC(y, 0, 1)).getUTCDay() + 6) % 7; i++) map.append(document.createElement("i"));
    for (let t = Date.UTC(y, 0, 1); t < Date.UTC(y + 1, 0, 1); t += 86400000) {
      const day = new Date(t).toISOString().slice(0, 10), matches = days.get(day) || [], cell = document.createElement(matches.length ? "button" : "i");
      cell.title = day + " · " + matches.length + " 篇";
      cell.dataset.month = String(new Date(t).getUTCMonth() + 1);
      if (matches.length) {
        cell.setAttribute("aria-label", cell.title);
        cell.dataset.level = String(Math.min(3, matches.length));
        cell.dataset.day = day;
        picker.add(new Option(cell.title, day));
        cell.onclick = () => {
          picker.value = day;
          detail.textContent = cell.title;
          links.replaceChildren(...matches.map(a => {
            const copy = a.cloneNode(true);
            copy.removeAttribute("class");
            copy.hidden = false;
            return copy;
          }));
          for (const button of map.querySelectorAll("[aria-pressed=true]")) button.removeAttribute("aria-pressed");
          cell.setAttribute("aria-pressed", "true");
        };
      }
      map.append(cell);
    }
    const activeDays = all("button", map);
    const latest = activeDays.at(-1);
    function selectDay(cell) {
      map.scrollLeft += cell.getBoundingClientRect().left - map.getBoundingClientRect().left - map.clientWidth / 2;
      cell.click();
    }
    picker.disabled = !latest;
    function showMonths() {
      const cells = map.children;
      if (!cells.length) return;
      const pitch = cells[0].getBoundingClientRect().width + parseFloat(getComputedStyle(map).columnGap);
      if (pitch <= 0) return;
      const first = Math.max(0, Math.floor(map.scrollLeft / pitch)) * 7;
      const last = Math.min(cells.length - 1, Math.ceil((map.scrollLeft + map.clientWidth) / pitch) * 7 - 1);
      const from = cells[first]?.dataset.month || "1", to = cells[last].dataset.month;
      find("#calendar-range").textContent = y + " 年 · " + from + " 月" + (to === from ? "" : " 至 " + to + " 月");
    }
    map.onscroll = showMonths;
    if (latest) selectDay(latest);
    showMonths();
    picker.onchange = () => selectDay(activeDays[picker.selectedIndex]);
    bars(find("#week-bars"), Array.from("一二三四五六日").map(x => "周" + x), week, " 篇");
    if (hours.some(Boolean)) bars(find("#hour-bars"), hours.map((_, i) => i + " 时"), hours, " 篇");
    else find("#hour-bars").innerHTML = '<p style="color:var(--muted);font-size:0.88rem">这一年的文章只记录了日期，尚未标注具体时分。</p>';
  }
  year.onchange = draw;
  draw();
}
if (find("#heatmap")) dashboard();

/* Split-Pane Writing Studio with Safe Live Preview & Hugo TOML Export */
const desk = find(".desk");
if (desk) {
  const title = desk.elements.title;
  const body = desk.elements.body;
  const category = desk.elements.category;
  const tags = desk.elements.tags;
  const description = desk.elements.description;
  const out = desk.querySelector("output");
  const wc = find("#desk-wordcount");
  const savedTime = find("#desk-saved-time");
  const pTitle = find("#desk-preview-title");
  const pCat = find("#desk-preview-cat");
  const pMeta = find("#desk-preview-meta");
  const pBody = find("#desk-preview-body");
  const key = "bloom-writer-draft-v2";

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function inlineMd(line) {
    return escapeHtml(line)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }
  function renderPreview() {
    const raw = body.value.trim();
    const count = raw.replace(/\s+/g, "").length;
    const mins = Math.max(1, Math.ceil(count / 380));
    if (wc) wc.textContent = count + " 字 · 约 " + mins + " 分钟阅读";
    if (pTitle) pTitle.textContent = title.value.trim() || "未命名手记";
    if (pCat) pCat.textContent = category.value.trim() || "手记";
    if (pMeta) {
      const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" }).replace(/-/g, ".");
      const tagList = (tags?.value || "").split(/[,，]/).map(s => s.trim()).filter(Boolean).map(t => "#" + t).join(" ");
      pMeta.textContent = [date, description?.value.trim(), tagList].filter(Boolean).join(" · ");
    }
    if (!pBody) return;
    if (!raw) {
      pBody.innerHTML = '<p style="color:var(--muted)">在左侧写下文字，右侧会即时呈现阅读排版效果。</p>';
      return;
    }
    const blocks = raw.split(/\n{2,}/).map(block => {
      const trimmed = block.trim();
      if (trimmed.startsWith("### ")) return "<h3>" + inlineMd(trimmed.slice(4)) + "</h3>";
      if (trimmed.startsWith("## ")) return "<h2>" + inlineMd(trimmed.slice(3)) + "</h2>";
      if (trimmed.startsWith("> ")) return "<blockquote>" + trimmed.split("\n").map(l => inlineMd(l.replace(/^>\s?/, ""))).join("<br>") + "</blockquote>";
      return "<p>" + trimmed.split("\n").map(inlineMd).join("<br>") + "</p>";
    });
    pBody.innerHTML = blocks.join("");
  }

  function buildMarkdown() {
    const date = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Shanghai" });
    const esc = s => (s || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const tagArr = (tags?.value || "").split(/[,，]/).map(s => s.trim()).filter(Boolean);
    const lines = [
      "+++",
      'title = "' + esc(title.value.trim()) + '"',
      "date = " + date,
      'category = "' + esc(category.value.trim()) + '"'
    ];
    if (tagArr.length) lines.push("tags = [" + tagArr.map(t => '"' + esc(t) + '"').join(", ") + "]");
    if (description?.value.trim()) lines.push('description = "' + esc(description.value.trim()) + '"');
    lines.push("+++", "", body.value.trim(), "");
    return { date, content: lines.join("\n") };
  }

  try {
    const saved = JSON.parse(localStorage.getItem(key) || localStorage.getItem("bloom-writer-draft"));
    if (saved) {
      title.value = saved.title || "";
      body.value = saved.body || "";
      category.value = saved.category || "纸上日常";
      if (tags && saved.tags) tags.value = saved.tags;
      if (description && saved.description) description.value = saved.description;
    }
  } catch {}
  renderPreview();

  desk.oninput = () => {
    renderPreview();
    try {
      localStorage.setItem(key, JSON.stringify({
        title: title.value, body: body.value, category: category.value,
        tags: tags?.value || "", description: description?.value || ""
      }));
      if (savedTime) savedTime.textContent = "已保存 · " + new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    } catch {
      out.textContent = "可导出文件保存草稿。";
    }
  };

  for (const btn of all(".desk-toolbar button")) {
    btn.addEventListener("click", () => {
      const start = body.selectionStart, end = body.selectionEnd;
      const sel = body.value.slice(start, end);
      let insert = "";
      if (btn.dataset.wrap) insert = btn.dataset.wrap + (sel || "文字") + btn.dataset.wrap;
      else insert = btn.dataset.md + sel;
      body.setRangeText(insert, start, end, "end");
      body.focus();
      desk.dispatchEvent(new Event("input"));
    });
  }

  find("#copy-markdown")?.addEventListener("click", async () => {
    const { content } = buildMarkdown();
    try {
      await navigator.clipboard.writeText(content);
      out.textContent = "已复制完整 Hugo Markdown 到剪贴板。";
    } catch {
      out.textContent = "浏览器限制了剪贴板访问，请直接使用导出功能。";
    }
  });

  find("#clear-draft").onclick = () => {
    if (confirm("清空这台设备上的草稿？")) {
      desk.reset();
      try { localStorage.removeItem(key); localStorage.removeItem("bloom-writer-draft"); } catch {}
      renderPreview();
      out.textContent = "草稿已清空。";
    }
  };

  desk.onsubmit = e => {
    e.preventDefault();
    const { date, content } = buildMarkdown();
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = date + "-" + title.value.replace(/[^\p{L}\p{N}-]/gu, "-").slice(0, 70) + ".md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    out.textContent = "已导出标准 Hugo TOML 格式手记，放进 content/journal/ 即可发布。";
  };
}
