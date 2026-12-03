"use strict";

(() => {
  const replay = document.querySelector(".koch-replay");
  if (!replay) return;
  const cases = JSON.parse(replay.dataset.cases);
  const selector = replay.querySelector("select");
  const slider = replay.querySelector("input");
  const back = replay.querySelector("[data-back]");
  const forward = replay.querySelector("[data-forward]");
  const board = replay.querySelector(".replay-board");
  const colors = {red: "红", blue: "蓝", green: "绿", yellow: "黄"};
  function render() {
    const sample = cases[selector.selectedIndex];
    slider.max = sample.moves.length;
    const step = Number(slider.value);
    const stocks = new Map(Object.entries(sample.inventory).map(([name, blocks]) => [name, [...blocks]]));
    for (const name of Object.keys(sample.counts)) stocks.set(name, []);
    for (const move of sample.moves.slice(0, step)) stocks.get(move.target).push(stocks.get(move.source).pop());
    const last = sample.moves[step - 1];
    board.replaceChildren();
    for (const [name, blocks] of stocks) {
      const slot = document.createElement("div");
      const label = document.createElement("b");
      label.textContent = name;
      slot.append(label);
      slot.className = "replay-slot";
      if (last && (name === last.source || name === last.target)) slot.classList.add("moved");
      for (let level = 0; level < 2; level++) {
        const block = document.createElement("span");
        const color = blocks[level];
        block.textContent = color ? colors[color] : "·";
        block.dataset.color = color || "empty";
        block.setAttribute("aria-label", name + " 第" + (level + 1) + "层，" + (color ? colors[color] + "块" : "空"));
        slot.append(block);
      }
      board.append(slot);
    }
    const status = last ? colors[last.color] + "块从 " + last.source + " 移到 " + last.target : "积木就位";
    replay.querySelector("output").textContent = "第 " + step + " / " + sample.moves.length + " 步 · " + status;
    back.disabled = step === 0;
    forward.disabled = step === sample.moves.length;
    slider.setAttribute("aria-valuetext", "第 " + step + " 步，" + status);
  }
  back.onclick = () => { slider.stepDown(); render(); };
  forward.onclick = () => { slider.stepUp(); render(); };
  slider.oninput = render;
  selector.onchange = () => { slider.value = 0; render(); };
  replay.querySelector(".replay-interactive").hidden = false;
  render();
})();
