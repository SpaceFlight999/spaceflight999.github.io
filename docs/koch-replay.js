"use strict";

(() => {
  const replay = document.querySelector(".koch-replay");
  if (!replay) return;
  const cases = JSON.parse(replay.dataset.cases);
  const selector = replay.querySelector("select");
  const slider = replay.querySelector("input");
  const back = replay.querySelector("[data-back]");
  const forward = replay.querySelector("[data-forward]");
  const playBtn = replay.querySelector("[data-play]");
  const resetBtn = replay.querySelector("[data-reset]");
  const sourcesBox = replay.querySelector(".replay-sources");
  const targetsBox = replay.querySelector(".replay-targets");
  const moveTag = replay.querySelector(".replay-move-tag");
  const colors = { red: "红", blue: "蓝", green: "绿", yellow: "黄" };
  let timer = 0;

  function stopAuto() {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
    if (playBtn) {
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.textContent = "▶ 自动演示";
    }
  }

  function buildSlot(name, blocks, moved) {
    const slot = document.createElement("div");
    const label = document.createElement("b");
    label.textContent = name;
    slot.append(label);
    slot.className = "replay-slot" + (moved ? " moved" : "");
    for (let level = 0; level < 2; level++) {
      const block = document.createElement("span");
      const color = blocks[level];
      block.textContent = color ? colors[color] : "·";
      block.dataset.color = color || "empty";
      block.setAttribute("aria-label", name + " 第" + (level + 1) + "层，" + (color ? colors[color] + "块" : "空"));
      slot.append(block);
    }
    return slot;
  }

  function render() {
    const sample = cases[selector.selectedIndex];
    slider.max = sample.moves.length;
    const step = Number(slider.value);
    const stocks = new Map(Object.entries(sample.inventory).map(([name, blocks]) => [name, [...blocks]]));
    for (const name of Object.keys(sample.counts)) stocks.set(name, []);
    for (const move of sample.moves.slice(0, step)) stocks.get(move.target).push(stocks.get(move.source).pop());
    const last = sample.moves[step - 1];
    sourcesBox.replaceChildren();
    targetsBox.replaceChildren();
    for (const [name, blocks] of stocks) {
      const isMoved = Boolean(last && (name === last.source || name === last.target));
      const el = buildSlot(name, blocks, isMoved);
      if (name.startsWith("S")) sourcesBox.append(el);
      else targetsBox.append(el);
    }
    if (moveTag) {
      moveTag.textContent = last ? last.source + " → " + last.target + "（" + colors[last.color] + "）" : "就位";
    }
    const status = last ? colors[last.color] + "块从 " + last.source + " 移到 " + last.target : "积木就位，等待发单";
    replay.querySelector("output").textContent = "第 " + step + " / " + sample.moves.length + " 步 · " + status;
    back.disabled = step === 0;
    forward.disabled = step === sample.moves.length;
    slider.setAttribute("aria-valuetext", "第 " + step + " 步，" + status);
  }

  back.onclick = () => { stopAuto(); slider.stepDown(); render(); };
  forward.onclick = () => { stopAuto(); slider.stepUp(); render(); };
  resetBtn && (resetBtn.onclick = () => { stopAuto(); slider.value = 0; render(); });
  playBtn && (playBtn.onclick = () => {
    if (timer) { stopAuto(); return; }
    const max = Number(slider.max);
    if (Number(slider.value) >= max) { slider.value = 0; render(); }
    playBtn.setAttribute("aria-pressed", "true");
    playBtn.textContent = "⏸ 暂停演示";
    timer = setInterval(() => {
      if (Number(slider.value) >= max) { stopAuto(); return; }
      slider.stepUp();
      render();
    }, 1150);
  });
  slider.oninput = () => { stopAuto(); render(); };
  selector.onchange = () => { stopAuto(); slider.value = 0; render(); };
  replay.querySelector(".replay-interactive").hidden = false;
  render();
})();
