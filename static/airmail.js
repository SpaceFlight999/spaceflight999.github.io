"use strict";

(() => {
  // Each closing line has its own reply. The postscript belongs to the route.
  const routes = [
    {
      name: "灯塔湾", title: "灯亮以前",
      brief: "守塔人的女儿明天要出海。她请我写了三页行李清单，却在门口问，父亲会不会来送她。",
      lines: ["今晚的灯，能早一点亮吗？", "爸爸，明早我想在码头见到你。"],
      replies: [
        "你小时候把灯塔叫作家里的窗。今晚我提前一刻钟开了窗。船出湾的时候，记得往家里看一眼。",
        "我跟老安换了班。明早我会站在你一眼就能认出的地方，手里拿着那条你嫌扎的红围巾。"
      ],
      ps: "清单的最后一行漏了东西。你爱吃的杏子，藏在箱子最底下。"
    },
    {
      name: "山间车站", title: "一张过期的车票",
      brief: "列车员替一位老妇人留了十年的靠窗座位。她的孙子带着一张车票来找我，想把奶奶的消息告诉他。",
      lines: ["今后，请把那个座位留给看花的人。", "我能陪您把奶奶走过的路再走一遍吗？"],
      replies: [
        "今天有个小姑娘坐在那里。经过花坡时，她也把鼻尖贴在玻璃上，留下了一个小小的圆印。",
        "星期三，头班车。带两块面包来。你奶奶每次都说自己吃不下，到半路总要分走我一半。"
      ],
      ps: "你手上那张票没有过期。背面有我写的字，凭此票，春天随时可以回来。"
    },
    {
      name: "湖畔剧场", title: "幕布后的人",
      brief: "一位舞台木匠坐在打字机旁。他的女儿第一次登台，他却整晚都在后台拉绳。他说，女儿以为他没来。",
      lines: ["最后那片雪，落在你肩上了吗？", "我站在幕布后，听见了你的每一句台词。"],
      replies: [
        "落在鼻尖了。我差点笑场，因为那片雪是从旧账本上剪下来的，边上还写着半个我的名字。",
        "难怪我唱错的那一句，身后有人悄悄接上了。爸爸，下一场，换我到后台听你唱。"
      ],
      ps: "谢幕时我向空座位鞠了一躬。明晚我会转过身，再鞠一次。"
    },
    {
      name: "北境温室", title: "没有名字的花",
      brief: "两位园丁曾约好一同开花店。战后，其中一人寄来一包种子，没有署名。另一人认出了纸袋上的折痕。",
      lines: ["南面的窗台一直空着。", "我认得你折的纸袋。我们重新开始吧。"],
      replies: [
        "那扇窗的搭扣还松吗？我找到了当年配好的小铜钉。等雪一停，我就去把它修好。",
        "这一次，店名让你取。上次吵了三天也没定下来，我却一直记得你写在掌心的那两个字。"
      ],
      ps: "种子里混了一颗豌豆。留给你养的那只总来偷吃的鸽子。"
    },
    {
      name: "莱顿邮局", title: "寄给代笔人的信",
      brief: "最后一封委托没有正文。信封上却写着我的名字。同行了这么久，今天换您来敲下最后一行，好吗？",
      lines: ["薇尔莉特，今天的晚霞很漂亮。", "谢谢你。现在，有没有你想寄出的信？"],
      replies: [
        "读到这里，我停下了打字。窗外的云像一张被灯光照透的信纸。这是今天第一次，有人提醒我抬头。",
        "有的。我试着用自己的口吻写了第一行，打错了两次。我没有换纸。收信人是您。"
      ],
      ps: "附上五枚邮戳。把它们连起来，刚好是我们一起回家的路。"
    }
  ];

  const $ = selector => document.querySelector(selector);
  const game = $("#game"), canvas = $("canvas"), ctx = canvas.getContext("2d");
  const paper = $("#paper"), plane = $("#plane"), notice = $("#notice");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const saveKey = "bloom:airmail:1";
  let saved;
  try { saved = JSON.parse(localStorage.getItem(saveKey)); } catch {}
  const replies = routes.map((_, i) => (saved?.replies?.[i] | 0) & 3);
  const extras = routes.map((_, i) => !!saved?.extras?.[i]);
  let best = Math.max(0, saved?.best | 0);
  let sound = saved?.sound !== false;
  let audio;

  const modes = ["纸翼飞行", "铁路接驳", "邮票配对"];
  const stages = [
    [0, "初次见面", "今天多摆了一把椅子。我习惯把纸放在右手边，现在要给另一双手留些位置了。", "第一封信", "可以坐近些吗？我想听听，您读到哪一行会停下来。"],
    [3, "相识", "您总是先看邮票。我也试着记住那些小小的风景。今天一口气认出了六座不同的桥。", "配对时可请她翻看全部邮票一次", "您指的那座桥，在我回家的路上。下次一起走吧。"],
    [7, "搭档", "我们在月台上等了一下午。原来和一个人一起等车，连误点的钟声也不会那么难熬。", "铁路接驳可以请她校准一段铁轨", "下趟车还要二十分钟。够我们再分一块柠檬蛋糕了。"],
    [12, "知心", "您打了个喷嚏。等我意识到的时候，已经把围巾分了一半给您。这件事不在任何一份工作守则上。", "飞行时多一颗心", "今天的风那么大，您还是来了。请把手伸过来。"],
    [18, "长久同行", "第一天添的那把椅子，今天送去修了。师傅问我是不是要留两把一样的。我说不用，那把有磨痕的，您坐惯了。", "终章 · 两把椅子", "有时我也想过，倘若有一天，全城的人都学会了自己写信，我们还能做什么呢？今天我想到了。我们可以给彼此写信。"]
  ];
  const breaks = [
    ["desk-typewriter", ["把椅子挪近，和她一起读。", "您读到‘明天’的时候笑了。我把那里的句号换成了感叹号。"], ["在那句话下面画一道线。", "这道线歪了一点。没关系，我想把这份草稿留下。"]],
    ["harbor-evening", ["约好黄昏在桥边等。", "我早到了一刻钟。原来，在桥上看见您走来，是这样的心情。"], ["请她画一张地图。", "桥边的星号是卖热牛奶的店。我在这里多画了一颗。"]],
    ["train-window", ["把糖霜多的那半留给她。", "柠檬好酸。可是我还想再尝一口，您也要吗？"], ["把糕点盒折成纸飞机。", "它落在站长的帽子里了。幸好，他也喜欢纸飞机。"]],
    ["rain-garden", ["把手中攥着的花递给她。", "风把它吹得只剩三片花瓣。晾干以后，就夹在这一页吧。"], ["把伞往她那边倾一点。", "您的肩膀湿了。下次我来撑伞，请您稍微靠近一些。"]],
    ["authors-desk", ["给她写下第一封信。", "您写的第一行是‘见信好’。我想回您一句，我很好，您就在这里。"], ["把空信封放在她的椅子上。", "请明早再拆开。写这封信的时候，我第一次有点盼望邮差迟到。"]]
  ];
  const chats = stages.map((_, i) => (saved?.chats?.[i] | 0) & 3);
  function tea(page, answer = 0) {
    const [, title, , , line] = stages[page];
    const [scene, ...options] = breaks[page];
    const first = answer && !chats[page];
    if (answer) {
      chats[page] |= 1 << (answer - 1);
      save();
      unlockSound();
      play([523, 784]);
    }
    const intro = `<img class="memory" src="./assets/images/stationery/${scene}.webp" alt="">
      <div class="sender"><img src="./assets/images/airmail-portrait.webp" alt="">薇尔莉特</div>`;
    const back = ["翻回手记", () => diary(page)];
    if (answer) {
      const [action, reply] = options[answer - 1];
      sheet("茶歇 · " + title, intro + `<p><small>${action}</small></p><p>「${reply}」</p>
        <b>${first ? "已记入手记 · 默契 +1" : "已记入手记"}</b>`, [["一起工作", () => brief(nextRoute())], back]);
    } else {
      sheet("茶歇 · " + title, intro + `<p>「${line}」</p>`, []);
      options.forEach(([action], i) => button($("#body"), action + (chats[page] & (1 << i) ? " ✓" : ""), () => tea(page, i + 1)));
      button($("#actions"), ...back);
    }
  }
  const marks = routes.map((_, i) => (saved?.marks?.[i] | 0) & 7);
  const count = mask => mask.toString(2).split("1").length - 1;
  const total = list => list.reduce((n, mask) => n + count(mask), 0);
  function xp() {
    return chats.filter(Boolean).length + total(replies) * 2 + total(marks) + extras.filter(Boolean).length;
  }
  function level() {
    return stages.filter(([threshold]) => xp() >= threshold).length;
  }
  function diary(page = level() - 1) {
    const lv = level();
    const [, title, text, perk] = stages[page];
    const actions = [["和她聊聊", () => tea(page)]];
    if (page) actions.push(["上一页", () => diary(page - 1)]);
    if (page + 1 < lv) actions.push(["下一页", () => diary(page + 1)]);
    sheet("同行手记", `<div class="sender"><img src="./assets/images/airmail-portrait.webp" alt="">
      <div>第 ${page + 1} 页 · ${title}<br><small>默契 Lv.${lv}　${xp()} 点${lv < stages.length ? " / " + stages[lv][0] + " 点升级" : " · 满级"}</small></div></div>
      <p>${text}</p><p><b>${perk}</b></p>
      ${breaks[page].slice(1).map(([action], i) => chats[page] & (1 << i) ? `<p class="hint">◇ ${action}</p>` : "").join("")}
      <small>新回信 +2，每封委托首次用一种玩法送达、首次解锁附言、每页首次茶歇各 +1。${lv < stages.length ? "下一级解锁「" + stages[lv][3] + "」。" : ""}</small>`, actions);
  }
  $("#bond").onclick = () => diary();

  function save() {
    try { localStorage.setItem(saveKey, JSON.stringify({ best, sound, replies, extras, marks, chats })); } catch {}
  }

  function unlockSound() {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
  }
  function play(notes, duration = .3) {
    if (!audio || !sound) return;
    notes.forEach((frequency, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain();
      const t = audio.currentTime + i * .09;
      osc.frequency.value = frequency;
      osc.type = frequency < 180 ? "triangle" : "sine";
      gain.gain.setValueAtTime(.001, t);
      gain.gain.exponentialRampToValueAtTime(.085, t + .014);
      gain.gain.exponentialRampToValueAtTime(.001, t + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + duration);
    });
  }
  function soundButton() {
    $("#audio").setAttribute("aria-pressed", String(sound));
    $("#audio use").setAttribute("href", sound ? "#sound" : "#mute");
  }
  soundButton();
  $("#audio").onclick = () => {
    sound = !sound;
    soundButton();
    unlockSound();
    play([660, 880]);
    save();
  };
  const full = $("#full");
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await game.requestFullscreen();
    } catch { full.hidden = true; }
  };
  document.onfullscreenchange = () => {
    const active = !!document.fullscreenElement;
    full.title = active ? "退出全屏" : "全屏";
    full.setAttribute("aria-label", full.title);
    $("#full use").setAttribute("href", active ? "#shrink" : "#expand");
  };

  let state = "home", route = 0, choice = 0;
  function showFlight(active) {
    game.classList.toggle("playing", active);
    for (const id of ["#lobby", "#back", "#record"]) $(id).hidden = active;
    $("#hud").hidden = $("#stop").hidden = !active;
    notice.hidden = true;
  }
  function home() {
    state = "home";
    paper.close();
    showFlight(false);
    $("#post small").textContent = total(replies) + "/10";
    $("#bond small").textContent = "默契 Lv." + level();
    $("#record b").textContent = best;
    $("#bay").style.backgroundPosition = "";
    ctx.clearRect(0, 0, width, height);
  }

  function button(parent, label, action, primary = false) {
    const b = document.createElement("button");
    b.innerHTML = label;
    b.onclick = action;
    if (primary) b.className = "primary";
    parent.append(b);
  }
  function sheet(title, body, actions) {
    $("#heading").textContent = title;
    $("#body").innerHTML = body;
    $("#actions").replaceChildren();
    actions.forEach(([label, action], i) => button($("#actions"), label, action, !i));
    if (!paper.open) paper.showModal();
    paper.scrollTop = 0;
    ($("#actions button") || $("#close")).focus({ preventScroll: true });
  }
  $("#close").onclick = () => state === "paused" ? resume() : home();
  paper.oncancel = event => { event.preventDefault(); $("#close").click(); };

  function nextRoute() {
    const first = replies.indexOf(0);
    return first >= 0 ? first : Math.max(0, replies.findIndex(mask => mask !== 3));
  }
  function brief(index, method = index % modes.length) {
    if (state === "over") {
      state = "home";
      showFlight(false);
      ctx.clearRect(0, 0, width, height);
    }
    route = index;
    const r = routes[index];
    const options = modes.map((m, i) => `<button aria-pressed="${method === i}">${m}${marks[index] & (1 << i) ? " ✓" : ""}</button>`).join("");
    const effects = [
      ["多 1 颗心，连穿 4 环触发顺风", "连穿 3 环触发顺风"],
      ["多 6 步解锁附言", "每省一步多得 100 分"],
      ["多 3 次配对机会解锁附言", "每省一次多得 200 分"]
    ];
    sheet(r.title, `<div class="sender"><img src="./assets/images/airmail-portrait.webp" alt="">
      <div>薇尔莉特 · 伊芙加登<br><small>委托 0${index+1}　莱顿 → ${r.name}</small></div></div>
      <p>${r.brief}</p><div class="modes">${options}</div>
      <p class="hint">${["上下滑动或按 ↑ ↓，穿过至少 6 个金环，避开雷云。", "旋转铁轨，接通从左上到右下的邮路。", "翻开邮票，找出六对相同的风景。"][method]}</p>
      <b>选一句作结，开始送信</b>`, []);
    document.querySelectorAll(".modes button").forEach((b, i) => {
      b.onclick = () => {
        brief(index, i);
        $(".modes [aria-pressed=true]").focus();
      };
    });
    r.lines.forEach((line, i) => button($("#body"),
      `<span>${line}<small>${i ? "坦率" : "温柔"} · ${effects[method][i]}${replies[index] & (1 << i) ? "　已送达" : ""}</small></span> →`, () => {
        if (!method) return launch(i);
        unlockSound();
        choice = i;
        sheet(modes[method], "", [["换玩法", () => brief(index, method)]]);
        postalPuzzles($("#body"), method, choice, level(), play, (points, extra, summary) => {
          deliver(method, points, extra, summary);
        });
        paper.scrollTop = 0;
      }));
  }
  function deliver(method, points, extra, summary) {
    const old = xp(), before = level(), record = points > best;
    replies[route] |= 1 << choice;
    marks[route] |= 1 << method;
    extras[route] ||= extra;
    best = Math.max(points, best);
    save();
    play([523, 659, 784, 1047, 988, 1047], .55);
    const change = xp() - old;
    const gain = change ? " · 默契 +" + change : "";
    const unlock = before < level() ? `<b>同行手记更新 · ${stages[level()-1][1]}</b><br>` : "";
    const openReply = () => read(route, choice, `<p class="stats">${unlock}${record ? "新纪录 · " : ""}${points} 分${gain}<br>${summary}</p>`);
    if (!method) return openReply();
    const board = $(".board");
    setTimeout(() => {
      if (paper.open && board.isConnected) openReply();
    }, 480);
  }
  $("#start").onclick = () => brief(nextRoute());
  $("#manual").onclick = () => sheet("玩法指南", `
    <p>与薇尔莉特代笔，选择玩法和结尾。解锁回信、附言和不同玩法的邮戳，提升默契。点「同行手记」查看新能力。</p>
    <p><b>铁路接驳与邮票配对</b>　不限时。步数或次数达标可读附言，超出仍能送达。</p>
    <p><b>纸翼飞行</b>　移动鼠标、轻点、上下滑动或按 ↑ ↓ / W S。按空格或 Esc 暂停。</p>
    <p><b>追风</b>　至少穿过 6 个金环并抵达终点。穿环得 100 分，贴近中心再加 50。连续穿环触发顺风，短暂加速、无敌、得分翻倍。漏环会中断连击。</p>
    <p><b>岔路</b>　红蜡信值 250 分。每条航线另有 3 封蓝色羽信，一次集齐并送达可解锁附言。</p>
    <p><b>雷云</b>　撞上会掉一颗心。抵达终点时每颗余心加 200 分。</p>`, [["接受委托", () => brief(nextRoute())]]);
  $("#post").onclick = archive;
  function archive() {
    sheet("回信集", "<small>可自由选委托。每封有两种回信，每种玩法都能解锁附言。</small>", []);
    routes.forEach((r, i) => {
      const count = (replies[i] & 1) + (replies[i] >> 1);
      button($("#body"), `0${i+1}　${r.title}<small>${extras[i] ? "附言 · " : ""}${count}/2　›</small>`,
        () => count ? read(i, replies[i] & 1 ? 0 : 1) : brief(i));
    });
  }
  function read(index, ending, result = "") {
    const r = routes[index];
    const actions = result ? [[replies.every(Boolean) ? "回信集" : "下一封", replies.every(Boolean) ? archive : () => brief(nextRoute())],
      ["重新代笔", () => brief(index)]] : [["重新代笔", () => brief(index)], ["回信集", archive]];
    if (result) actions.push(["同行手记", () => diary()]);
    else if (replies[index] === 3) actions.push(["另一封", () => read(index, 1 - ending)]);
    sheet(r.name + "的回信", `${result}<small>你写下了「${r.lines[ending]}」</small>
      <p>${r.replies[ending]}</p>
      <p>${extras[index] ? "<b>附言　</b>" + r.ps : "<small>附言未拆封 · 集齐羽信或在解谜中达标</small>"}</p>`, actions);
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const tau = Math.PI * 2;
  let width, height, top, span, scale, px, speed;
  function resize() {
    width = game.clientWidth;
    height = game.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const stacked = height > 530 ? width <= 780 : width <= 650;
    top = $("header").getBoundingClientRect().top + (stacked ? 102 : 66);
    span = Math.max(100, height - top - Math.min(68, height * .14));
    scale = clamp(Math.min(span / 510, width / 770), .55, 1.6);
    px = width * .19;
    speed = (width - px) / clamp(width / 365, 2.5, 4.1);
    if (state === "paused") draw();
  }
  window.addEventListener("resize", resize);

  let objects, distance, end, y, target, tilt, lives, score, streak, boost, safe, feathers, rings;
  let last, frame, messageTime, trail, particles;
  const keys = new Set();

  // Arrival distances are in seconds at cruising speed. Resizing never moves a
  // gate across the player or changes the available time between two gates.
  function course() {
    objects = [];
    let at = 2.5, lane = .5;
    function add(kind, at, level, sway = 0) {
      objects.push({ kind, at, level, sway, done: false });
    }
    for (let i = 0; i < 45; i++) {
      const part = Math.floor(i / 15);
      const gap = 1.44 - .13 * part - .065 * route;
      const next = clamp(lane + (Math.random() > .5 ? 1 : -1) * (.16 + Math.random() * .21), .1, .9);
      const fork = i % 15 === 9;
      const red = i % 5 === 2;
      const other = lane < .5 ? lane + .42 : lane - .42;
      add("ring", at, lane);
      if (fork || red) {
        add(fork ? "blue" : "red", at, other);
        if (i > 4) add("storm", at, (lane + other) / 2);
      } else if (i >= 3) {
        const side = lane < .5 ? 1 : -1;
        add("storm", at, lane + side * .31, part || route ? .06 : 0);
        if ((part === 2 || route >= 2) && lane > .32 && lane < .68) add("storm", at, lane - side * .29);
      }
      if (!fork && !red && i % 3 === 0 && i < 44) add("red", at + gap / 2, (lane + next) / 2);
      lane = next;
      at += gap;
    }
    end = at;
  }
  function say(text, seconds = 2) {
    messageTime = seconds;
    notice.hidden = false;
    notice.textContent = text;
  }
  function hud() {
    $("#points").textContent = score;
    $("#lives").textContent = "♥".repeat(lives);
    $("#lives").setAttribute("aria-label", "剩余生命 " + lives);
    $("#letters").textContent = (rings < 6 ? "金环 " + rings + "/6 · " : "金环 ✓ · ") + "羽信 " + feathers + "/3";
    $("#destination").textContent = routes[route].name;
  }
  function run() {
    paper.close();
    state = "flying";
    canvas.focus({ preventScroll: true });
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function launch(ending) {
    unlockSound();
    play([392, 494, 587, 784]);
    choice = ending;
    lives = (choice ? 3 : 4) + (level() >= 4 ? 1 : 0);
    y = target = .5;
    distance = score = tilt = streak = boost = safe = feathers = rings = 0;
    trail = [];
    particles = [];
    course();
    showFlight(true);
    say("上下滑动或按 ↑ ↓　穿过 6 环并抵达终点", 4);
    hud();
    run();
  }
  function pause() {
    if (state !== "flying") return;
    state = "paused";
    cancelAnimationFrame(frame);
    keys.clear();
    sheet("飞行暂停", `<p class="stats">${routes[route].name} · 已飞行 ${Math.floor(distance / end * 100)}%</p>
      <p>穿过金环，避开雷云。连穿 ${choice ? 3 : 4} 环后顺风加速，雷云也伤不到你。</p>`,
      [["继续飞行", resume], ["重新起飞", () => launch(choice)], ["返回邮局", home]]);
  }
  function resume() {
    if (state === "paused") run();
  }
  function finish() {
    state = "over";
    keys.clear();
    const won = lives && rings >= 6;
    if (won) score += lives * 200;
    notice.hidden = true;
    hud();
    if (won) return deliver(0, score, feathers === 3, `穿环 ${rings} 次 · 羽信 ${feathers}/3`);
    const record = score > best;
    best = Math.max(score, best);
    save();
    play([392, 330, 262], .5);
    const reason = lives ? `只穿过了 ${rings} 个金环。要穿过至少 6 个金环，才能把信送到。`
      : `飞完了 ${Math.floor(distance / end * 100)}% 的航程。信件已收好，等风小一点再试一次吧。`;
    sheet(lives ? "还差一点" : "暂避风雨", `<p class="stats">${record ? "新纪录 · " : ""}${score} 分　羽信 ${feathers}/3</p><p>${reason}</p>`,
      [["再飞一次", () => launch(choice)], ["换一句话", () => brief(route, 0)], ["返回邮局", home]]);
  }
  $("#stop").onclick = pause;
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  const controls = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };
  window.addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey || (e.repeat && !controls[e.code])) return;
    if (state !== "flying") return;
    if (e.code === "Escape" || e.code === "Space" || e.code === "KeyP") {
      e.preventDefault();
      pause();
    } else if (controls[e.code]) {
      e.preventDefault();
      keys.add(e.code);
    }
  });
  window.addEventListener("keyup", e => keys.delete(e.code));
  function steer(e) {
    if (!e.isPrimary || state !== "flying") return;
    if (e.type === "pointerdown") canvas.setPointerCapture(e.pointerId);
    target = clamp((e.clientY - top) / span, 0, 1);
  }
  canvas.addEventListener("pointerdown", steer);
  canvas.addEventListener("pointermove", steer);

  const altitude = o => o.level + Math.sin(distance * 3 + o.at) * o.sway;
  function burst(label, color) {
    particles.push({ x: px, y: top + y * span - 26 * scale, dx: 20, dy: -65, life: .82, label, color });
    if (reduce.matches) return;
    for (let i = 0; i < 14; i++) {
      const angle = Math.random() * tau, v = Math.random() * 130 + 60;
      particles.push({ x: px, y: top + y * span, dx: v * Math.cos(angle), dy: v * Math.sin(angle), life: .55, color });
    }
  }
  function encounter(o) {
    const diff = Math.abs(y - altitude(o));
    const radius = clamp(44 * scale / span, .06, .105);
    if (o.kind === "storm") {
      if (diff < radius && !safe && !boost) {
        lives--;
        safe = 1.6;
        streak = 0;
        burst("−1 ♥", "#ff9e93");
        play([138, 104], .26);
        hud();
      }
      return;
    }
    if (diff > Math.max(.075, radius * 1.1)) {
      if (o.kind === "ring") streak = 0;
      return;
    }
    const ring = o.kind === "ring", blue = o.kind === "blue";
    const perfect = ring && diff < .036;
    const points = (ring ? (perfect ? 150 : 100) : blue ? 500 : 250) * (boost ? 2 : 1);
    score += points;
    burst((perfect ? "精准 " : "") + "+" + points, blue ? "#87faff" : "#ffe390");
    if (ring) {
      rings++;
      if (!boost) streak++;
      play([[523, 587, 659, 784, 880][streak]]);
      if (streak >= (choice ? 3 : 4)) {
        boost = 4;
        streak = 0;
        play([784, 988, 1175]);
        say("顺风 · 无敌加速　得分 ×2", 4);
      }
    } else {
      if (blue) feathers++;
      play(blue ? [698, 880, 1047] : [784, 988]);
    }
    o.collected = true;
    hud();
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    const step = dt * (boost ? 1.3 : 1);
    distance += step;
    boost = Math.max(0, boost - dt);
    safe = Math.max(0, safe - dt);
    messageTime -= dt;
    if (messageTime <= 0) notice.hidden = true;
    const direction = Number(keys.has("KeyS") || keys.has("ArrowDown")) - Number(keys.has("KeyW") || keys.has("ArrowUp"));
    target = clamp(target + direction * dt * 1.15, 0, 1);
    const dy = clamp((target - y) * (1 - Math.exp(-16 * dt)), -dt * 1.65, dt * 1.65);
    y += dy;
    tilt += (dy / Math.max(.001, dt) * .28 - tilt) * Math.min(1, dt * 10);
    for (const o of objects) {
      if (!o.done && distance >= o.at) {
        o.done = true;
        encounter(o);
      }
    }
    if (!lives || distance >= end) return finish();
    trail.push({ d: distance, y });
    while (trail[0].d < distance - 1.2) trail.shift();
    particles = particles.filter(p => (p.life -= dt) > 0);
    for (const p of particles) {
      p.x += p.dx * dt;
      p.y += p.dy * dt;
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function star(x, y, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? r * .31 : r;
      ctx.lineTo(x + Math.cos(i * tau / 8) * d, y + Math.sin(i * tau / 8) * d * 1.4);
    }
    ctx.fillStyle = color;
    ctx.fill();
  }
  function ring() {
    ctx.rotate(.12);
    const gold = ctx.createLinearGradient(0, -55, 0, 55);
    ["#fff4b4", "#ffae23", "#fffbd4", "#f78918", "#ffef94"].forEach((c, i) => gold.addColorStop(i / 4, c));
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 51, 0, 0, tau);
    ctx.strokeStyle = "#a45c18";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = "#ffe27244";
    ctx.fill();
    ctx.strokeStyle = gold;
    ctx.lineWidth = 7;
    ctx.stroke();
    star(0, -52, 10, "#fff9ce");
    star(-24, 23, 7, "white");
    star(0, 0, 6, "#fffaac");
  }
  function letter(blue) {
    ctx.rotate(-.15);
    const color = blue ? "#1763a8" : "#952730";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    if (blue) {
      ctx.fillStyle = "#e5ffff";
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.beginPath();
        ctx.moveTo(16, -7);
        ctx.lineTo(47, -23);
        ctx.quadraticCurveTo(46, -10, 36, -7);
        ctx.lineTo(42, -7);
        ctx.quadraticCurveTo(36, 8, 16, 7);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      star(4, -29, 7, "#fff");
    }
    ctx.fillStyle = blue ? "#a5ebff" : "#ffe3af";
    ctx.fillRect(-23, -16, 46, 32);
    ctx.strokeRect(-23, -16, 46, 32);
    ctx.beginPath();
    ctx.moveTo(-23, -16);
    ctx.lineTo(0, 3);
    ctx.lineTo(23, -16);
    ctx.fillStyle = "#fff9e9";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 3, 6, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
    star(0, 3, 3, "#ffe594");
  }
  function storm() {
    const ink = ctx.createLinearGradient(0, -40, 0, 31);
    ink.addColorStop(0, "#77789d");
    ink.addColorStop(.65, "#383855");
    ink.addColorStop(1, "#22203b");
    ctx.beginPath();
    ctx.moveTo(-32, 22);
    ctx.bezierCurveTo(-66, 18, -55, -19, -31, -16);
    ctx.bezierCurveTo(-26, -48, 16, -47, 22, -23);
    ctx.quadraticCurveTo(40, -25, 42, -7);
    ctx.bezierCurveTo(68, 0, 48, 27, 28, 22);
    ctx.quadraticCurveTo(0, 32, -32, 22);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.strokeStyle = "#c6c0e6";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -16);
    for (const [x, y] of [[-14, 10], [0, 10], [-10, 40], [18, 2], [6, 2], [15, -16]]) ctx.lineTo(x, y);
    ctx.fillStyle = "#ffe372";
    ctx.fill();
  }
  function draw() {
    ctx.clearRect(0, 0, width, height);
    $("#meter").style.width = distance / end * 100 + "%";
    if (!reduce.matches) {
      $("#bay").style.backgroundPosition = (distance / end * 100) + "% 50%";
      ctx.fillStyle = "#fffffca0";
      for (let i = 0; i < 35; i++) {
        const x = width - (i * 167 + distance * speed * (.25 + i % 4 * .35)) % width;
        ctx.fillRect(x, (i * 97) % height, (boost ? 40 : 4) + i % 10, 1.4);
      }
    }
    const sunset = Math.min(.38, Math.max(0, distance / end - .55));
    if (sunset) {
      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, "#553471");
      sky.addColorStop(.65, "#ffa473");
      sky.addColorStop(1, "#91426b");
      ctx.globalAlpha = sunset;
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
    for (const o of objects) {
      const x = px + (o.at - distance) * speed;
      if (o.collected || x < -100 || x > width + 100) continue;
      ctx.save();
      ctx.translate(x, top + altitude(o) * span);
      ctx.scale(scale, scale);
      if (o.done) ctx.globalAlpha = .4;
      if (o.kind === "ring") ring();
      else if (o.kind === "storm") storm();
      else letter(o.kind === "blue");
      ctx.restore();
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    for (const point of trail) ctx.lineTo(px - (distance - point.d) * speed, top + point.y * span);
    ctx.lineWidth = (boost ? 9 : 4) * scale;
    ctx.strokeStyle = boost ? "#ffdc70" : "#fff9ddcc";
    ctx.stroke();
    ctx.save();
    ctx.translate(px, top + y * span);
    ctx.scale(scale, scale);
    ctx.shadowColor = "#082244ad";
    ctx.shadowBlur = 6;
    if (boost || safe) {
      ctx.beginPath();
      ctx.arc(0, 0, 54, 0, tau);
      ctx.fillStyle = "#fff4bc55";
      ctx.fill();
      ctx.strokeStyle = boost ? "#ffdf68" : "#ff9892";
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    for (let i = 0; i < (choice ? 3 : 4); i++) {
      ctx.beginPath();
      ctx.arc(i * 13 - (choice ? 13 : 19.5), 45, 4.5, 0, tau);
      ctx.fillStyle = boost || i < streak ? "#ffca52" : "#27345c";
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = "white";
      ctx.stroke();
    }
    ctx.rotate(tilt + .11);
    if (plane.naturalWidth) ctx.drawImage(plane, -53, -31, 106, 62);
    ctx.restore();
    for (const p of particles) {
      ctx.globalAlpha = Math.min(1, p.life * 3);
      if (p.label) {
        ctx.font = "bold " + Math.max(18, 22 * scale) + "px sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#163152";
        ctx.lineWidth = 4;
        ctx.strokeText(p.label, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.label, p.x, p.y);
      } else star(p.x, p.y, 5 * p.life * scale, p.color);
    }
    ctx.globalAlpha = 1;
  }
  resize();
  home();
})();
