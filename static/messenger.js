"use strict";

(() => {
  const pet = document.querySelector("#messenger");
  if (!pet) return;
  const trigger = pet.querySelector(".letter-perch");
  const panel = pet.querySelector("#violet-letter");
  const reply = pet.querySelector(".letter-reply");
  const form = pet.querySelector("form");
  const input = form.querySelector("input");
  const entries = Array.from(pet.querySelector("template").content.querySelectorAll("a"));
  const projects = entries.filter(entry => entry.dataset.section === "projects");
  const journal = entries.filter(entry => entry.dataset.section === "journal");
  const music = document.querySelector(".music-dock");
  const song = music?.querySelector("#music-title")?.textContent || "";
  const portrait = trigger.querySelector("img");
  const still = portrait.src;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gestures = [
    ["offer", "给您的信。小心，封蜡才刚刚凉。", "paper"],
    ["skip", "呀……差一点就让风把信带走了。", "knock"],
    ["wink", "这一句悄悄话，我会替您收好。", "chime"],
    ["tilt", "嗯？还有一句要添在落款前面吗？", "paper"],
    ["bow", "那么，我出发了。回信也请交给我。", "knock"],
  ];
  const soundToggle = pet.querySelector(".letter-sound");
  const effect = new Audio();
  const audioDir = new URL("audio/", document.currentScript.src);
  effect.volume = .42;
  let soundOn = true;
  try { soundOn = localStorage.getItem("bloom:pet-sound") !== "off"; } catch {}
  function showSoundSetting() {
    soundToggle.setAttribute("aria-pressed", String(soundOn));
    soundToggle.textContent = soundOn ? "音效开" : "音效关";
  }
  showSoundSetting();
  soundToggle.addEventListener("click", () => {
    soundOn = !soundOn;
    if (!soundOn) effect.pause();
    try { localStorage.setItem("bloom:pet-sound", soundOn ? "on" : "off"); } catch {}
    showSoundSetting();
  });
  let gestureIndex = 0;
  let lastTap = -Infinity;
  let restTimer;
  let poseVersion = 0;
  let lastLetter;
  let turn = 0;

  function write(message, links = []) {
    reply.replaceChildren(document.createTextNode(message));
    for (const entry of links) {
      const link = document.createElement("a");
      link.href = entry.getAttribute("href");
      link.textContent = entry.textContent;
      reply.append(link);
    }
  }

  function open(value, focusInput = false) {
    panel.hidden = !value;
    trigger.setAttribute("aria-expanded", String(value));
    if (focusInput) (value ? input : trigger).focus({ preventScroll: true });
  }

  function motionAllowed() {
    return !document.hidden && !reduced.matches &&
      !document.body.matches(".scenery-only, .motion-off");
  }

  function poseURL(name) {
    return new URL("violet-" + name + ".webp", still).href;
  }

  function rest() {
    clearTimeout(restTimer);
    poseVersion++;
    delete portrait.dataset.pose;
    const src = motionAllowed() ? poseURL("idle") : still;
    if (portrait.src !== src) portrait.src = src;
  }

  async function gesture(name) {
    if (!motionAllowed()) return;
    clearTimeout(restTimer);
    const version = ++poseVersion;
    const frame = new Image();
    frame.src = poseURL(name);
    try { await frame.decode(); } catch {
      if (version === poseVersion) rest();
      return;
    }
    if (version !== poseVersion) return;
    portrait.src = frame.src;
    portrait.dataset.pose = name;
    restTimer = setTimeout(rest, 1300);
  }

  async function answer(raw) {
    const q = raw.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
    if (!q) return;
    const current = ++turn;
    const sectionEntry = entries.find(entry => {
      const title = entry.textContent.trim().toLowerCase().replace(/\s+/g, "");
      return q.includes(title) || (entry.dataset.section === "projects" &&
        [entry.dataset.key, ...title.split(/[^a-z0-9]+/)].some(key => key?.length > 2 && q.includes(key)));
    });
    if (sectionEntry) return write(sectionEntry.dataset.description, [sectionEntry]);
    if (/作者|站长|博主/.test(q)) {
      const author = entries.find(entry => entry.dataset.section === "author");
      if (author) return write("站长在自述里写道：“" + author.dataset.description + "”", [author]);
    }
    if (/项目|作品|机械臂|机器人/.test(q)) {
      const matches = projects.filter(entry => q.includes("机械臂") || q.includes("机器人")
        ? entry.textContent.includes("机械臂") : true);
      if (matches.length === 1) return write(matches[0].dataset.description, matches);
      return write("我替您把项目页找来了。想看哪一份？", matches.length ? matches : projects);
    }
    if (/手记|文章|随笔|挑一|随机|换一|推荐/.test(q) && journal.length) {
      const others = journal.filter(entry => entry !== lastLetter);
      const choices = others.length ? others : journal;
      lastLetter = choices[Math.floor(Math.random() * choices.length)];
      return write(lastLetter.dataset.description, [lastLetter]);
    }
    if (/音乐|背景乐|放首歌|听歌|暂停|关掉声音|停止播放|播放|歌名|什么歌/.test(q) && music) {
      if (/歌名|什么|哪首|叫什么/.test(q)) return write("留声机上放着《" + song + "》。");
      const play = !/暂停|停止|别放|关掉|关闭|关音乐|不要放|静音/.test(q);
      const request = { play };
      music.dispatchEvent(new CustomEvent("listening:request", { detail: request }));
      const playing = await request.result;
      if (turn !== current) return;
      return write(playing ? "为您放上了《" + song + "》。" : play ? "唱针还没有落下。您可以点左下角的播放键再试一次。" : "音乐已经暂停了。");
    }
    if (/几点|时间|几号|日期|星期/.test(q)) return write("按您这里的时间，现在是" +
      new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date()) + "。");
    if (/写信|开头|代笔/.test(q)) return write("先写下收信人的称呼吧。下一行，可以从今天让您想起对方的那件小事写起。");
    if (/你是谁|名字|薇尔莉特|violet|薇尔利特/.test(q)) return write("我是薇尔莉特·伊芙加登，一名自动手记人偶。今天，我在这里替来访的人整理信件。");
    if (/你好|您好|早安|晚上好|hello|^hi$/.test(q)) return write("您好。很高兴收到您的来信。要一起读一篇手记吗？");
    if (/谢谢|多谢/.test(q)) return write("能把心意送到您手中，我也很高兴。");
    write("这件事我还答不上来。您可以问我“这里有什么项目”，或托我“挑一篇手记”“播放音乐”。");
  }

  trigger.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" && panel.hidden && motionAllowed()) gesture("look");
  });
  trigger.addEventListener("click", () => {
    const now = performance.now();
    gestureIndex = now - lastTap < 2500 ? (gestureIndex + 1) % gestures.length : 0;
    lastTap = now;
    const [pose, message, sound] = gestures[gestureIndex];
    if (soundOn) {
      effect.src = new URL("violet-" + sound + ".wav", audioDir).href;
      effect.play().catch(() => {});
    }
    turn++;
    write(message);
    open(true);
    gesture(pose);
  });
  pet.querySelector(".letter-close").addEventListener("click", () => open(false, true));
  pet.querySelector(".letter-prompts").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) answer(button.textContent);
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const question = input.value.trim();
    if (question) { input.value = ""; answer(question); }
  });
  document.addEventListener("pointerdown", event => {
    if (!panel.hidden && !pet.contains(event.target)) open(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !panel.hidden) open(false, true);
  });
  reduced.addEventListener("change", rest);
  document.addEventListener("visibilitychange", rest);
  let wasAllowed = motionAllowed();
  new MutationObserver(() => {
    const allowed = motionAllowed();
    if (allowed !== wasAllowed) { wasAllowed = allowed; rest(); }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  pet.hidden = false;
  rest();
})();
