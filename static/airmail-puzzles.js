"use strict";

// The board belongs to one letter. Discard it when the dialog changes.
function postalPuzzles(root, mode, choice, level, play, deliver) {
  const rail = mode === 1;
  root.innerHTML = `<p class="hint">${rail ? "点击旋转铁轨，从左上角西侧接到右下角东侧。连通的路段会变绿。" : "每次翻两张邮票，找齐六对。记住它们的位置。"}</p>
    <div class="board ${rail ? "rail" : "stamps"}"></div>
    <div class="counter" role="status"></div><button class="assist"></button>`;
  const board = root.querySelector(".board"), counter = root.querySelector(".counter");
  const assist = root.querySelector(".assist");
  const cells = Array.from({ length: rail ? 16 : 12 }, () => {
    const cell = document.createElement("button");
    board.append(cell);
    return cell;
  });
  let turns = 0;
  function progress(limit, unit, done) {
    counter.textContent = `已用 ${turns} ${unit} · ${limit} ${unit}内送达解锁附言`;
    if (!done) return;
    const points = Math.max(2000, 8500 + (limit - turns) * (rail ? 100 : 200) * (1 + choice));
    cells.forEach(c => c.disabled = true);
    assist.disabled = true;
    counter.textContent = "邮件已送达";
    deliver(points, turns <= limit, `用了 ${turns} ${unit} · 目标 ${limit} ${unit}以内`);
  }
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  if (rail) {
    // Build a monotone path first, then rotate it and add decoy tracks.
    // Directions clockwise from north. Each tile has exactly two exits.
    const dirs = ["北", "东", "南", "西"];
    const moves = shuffle([1, 1, 1, 2, 2, 2]);
    const path = new Map();
    let index = 0, from = 3;
    for (const to of [...moves, 1]) {
      path.set(index, [from, to]);
      index += to === 1 ? 1 : 4;
      from = (to + 2) % 4;
    }
    let limit = choice ? 3 : 9;
    const tracks = cells.map((_, i) => {
      const pair = path.get(i) || [0, Math.random() < .5 ? 1 : 2];
      const straight = Math.abs(pair[0] - pair[1]) === 2;
      const period = straight ? 2 : 4;
      const turnsAway = i === 0 ? 1 : Math.floor(Math.random() * period);
      if (path.has(i)) limit += turnsAway;
      return pair.map(d => (d + 4 - turnsAway) % 4);
    });
    function trace() {
      const linked = new Set();
      let i = 0, input = 3, complete = false;
      while (!linked.has(i) && tracks[i].includes(input)) {
        linked.add(i);
        const exit = tracks[i].find(d => d !== input);
        if (i === 15 && exit === 1) { complete = true; break; }
        if ((exit === 0 && i < 4) || (exit === 1 && i % 4 === 3) ||
            (exit === 2 && i >= 12) || (exit === 3 && i % 4 === 0)) break;
        i += [-4, 1, 4, -1][exit];
        input = (exit + 2) % 4;
      }
      const ends = ["50 0", "100 50", "50 100", "0 50"];
      cells.forEach((cell, n) => {
        const [a, b] = tracks[n];
        cell.classList.toggle("linked", linked.has(n));
        cell.setAttribute("aria-label", `第${Math.floor(n / 4) + 1}行第${n % 4 + 1}列，${dirs[a]}接${dirs[b]}，顺时针旋转`);
        const d = `M${ends[a]} Q50 50 ${ends[b]}`;
        cell.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" stroke-width="23"/><path d="${d}" stroke="#f5e5c4" stroke-width="11" stroke-linecap="butt" stroke-dasharray="10 5"/></svg>`;
      });
      progress(limit, "步", complete);
    }
    cells.forEach((cell, i) => {
      cell.onclick = () => {
        turns++;
        tracks[i] = tracks[i].map(d => (d + 1) % 4);
        play([294], .13);
        trace();
      };
    });
    assist.textContent = "请薇尔莉特校准一段铁轨";
    assist.hidden = level < 3;
    assist.onclick = () => {
      for (const [i, pair] of path) {
        if (tracks[i].some(d => !pair.includes(d))) {
          tracks[i] = pair;
          assist.hidden = true;
          trace();
          break;
        }
      }
    };
    trace();
    return;
  }

  const stamps = [
    ["belltower-dawn", "钟楼"], ["hillside-train", "列车"], ["pressed-violet", "紫罗兰"],
    ["desk-typewriter", "打字机"], ["night-beacon", "灯塔"], ["sealed-post", "火漆信"]
  ];
  const deck = shuffle([...stamps, ...stamps]);
  let first = -1, pairs = 0, busy = false;
  const limit = choice ? 13 : 16;
  function flip(i, open) {
    const cell = cells[i];
    cell.classList.toggle("open", open);
    cell.setAttribute("aria-label", `第${i + 1}张，${open ? deck[i][1] : "未翻开"}`);
  }
  cells.forEach((cell, i) => {
    cell.innerHTML = `<img src="./assets/images/stationery/${deck[i][0]}.webp" alt=""><span>${deck[i][1]}</span>`;
    flip(i, false);
    cell.onclick = () => {
      if (busy || i === first) return;
      flip(i, true);
      play([440], .16);
      if (first === -1) { first = i; return; }
      turns++;
      if (deck[first] === deck[i]) {
        cells[first].disabled = cell.disabled = true;
        pairs++;
        first = -1;
        play([660, 880]);
      } else {
        busy = true;
        setTimeout(() => {
          flip(first, false);
          flip(i, false);
          first = -1;
          busy = false;
        }, 830);
      }
      progress(limit, "次", pairs === 6);
    };
  });
  assist.textContent = "请薇尔莉特展示全部邮票 2 秒";
  assist.hidden = level < 2;
  assist.onclick = () => {
    if (busy) return;
    busy = true;
    assist.hidden = true;
    cells.forEach((_, i) => flip(i, true));
    setTimeout(() => {
      cells.forEach((cell, i) => flip(i, cell.disabled || i === first));
      busy = false;
    }, 2000);
  };
  progress(limit, "次", false);
}
