"use strict";

(() => {
  const dock = document.querySelector(".music-dock");
  const audio = dock.querySelector("audio");
  const title = dock.querySelector("#music-title").textContent;
  const toggle = dock.querySelector(".music-toggle");
  const timeline = dock.querySelector(".music-timeline");
  const seek = timeline.querySelector("input");
  const clock = timeline.querySelector(".music-clock");
  const bars = timeline.querySelectorAll("i");
  const volumePanel = dock.querySelector(".music-volume");
  const volume = volumePanel.querySelector("input");
  const storageKey = "bloom:music:" + new URL(audio.src).pathname;
  let wantsMusic = true;
  let waitingForGesture = false;

  function remember() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({time:audio.currentTime, volume:audio.volume, play:wantsMusic}));
    } catch {}
  }
  function face() {
    const label = (audio.paused ? "播放" : "暂停") + title;
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
    toggle.querySelector("use").setAttribute("href", audio.paused ? "#i-play" : "#i-pause");
  }
  function progress() {
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    seek.disabled = false;
    seek.max = audio.duration;
    seek.value = audio.currentTime;
    if (clock) clock.textContent = formatTime(audio.currentTime) + " / " + formatTime(audio.duration);
    seek.setAttribute("aria-valuetext", Math.floor(audio.currentTime) + " 秒，共 " + Math.round(audio.duration) + " 秒");
    const played = bars.length * audio.currentTime / audio.duration;
    timeline.style.setProperty("--elapsed", 100 * audio.currentTime / audio.duration + "%");
    bars.forEach((bar, index) => bar.classList.toggle("heard", index < played));
  }
  function formatTime(seconds) {
    return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
  }
  async function start() {
    wantsMusic = true;
    waitingForGesture = false;
    try {
      await audio.play();
    } catch (error) {
      waitingForGesture = wantsMusic && error.name === "NotAllowedError";
      face();
      if (waitingForGesture) toggle.title = "点击播放" + title;
    }
  }
  function enter() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey)); } catch {}
    wantsMusic = saved?.play !== false;
    audio.volume = Number.isFinite(saved?.volume) ? Math.max(0, Math.min(1, saved.volume)) : 0.5;
    volume.value = audio.volume;
    if (Number.isFinite(saved?.time)) audio.currentTime = Math.max(0, saved.time);
    if (wantsMusic) start();
    else audio.pause();
    face();
    progress();
  }
  toggle.onclick = () => {
    if (audio.paused) {
      if (audio.ended || (Number.isFinite(audio.duration) && audio.currentTime >= audio.duration - .05)) audio.currentTime = 0;
      start();
    } else {
      wantsMusic = false;
      waitingForGesture = false;
      audio.pause();
    }
    remember();
  };
  function unlock(event) {
    if (!waitingForGesture || !event.isTrusted || dock.contains(event.target)) return;
    if (event.type === "keydown" && (event.repeat || event.ctrlKey || event.metaKey || event.altKey || ["Tab","Escape","Shift","Control","Alt","Meta"].includes(event.key))) return;
    start();
  }
  document.addEventListener("click", unlock, true);
  document.addEventListener("keydown", unlock, true);
  seek.oninput = () => { audio.currentTime = Number(seek.value); progress(); };
  volume.oninput = () => { audio.volume = Number(volume.value); remember(); };
  for (const event of ["play","pause"]) audio.addEventListener(event, face);
  for (const event of ["loadedmetadata","timeupdate","seeked"]) audio.addEventListener(event, progress);
  audio.addEventListener("ended", () => { wantsMusic = false; remember(); face(); });
  window.addEventListener("pagehide", () => { remember(); audio.pause(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) remember(); });
  window.addEventListener("pageshow", event => { if (event.persisted) enter(); });
  document.addEventListener("click", event => { if (!volumePanel.contains(event.target)) volumePanel.open = false; });
  volumePanel.addEventListener("keydown", event => {
    if (event.key === "Escape") { volumePanel.open = false; volumePanel.querySelector("summary").focus(); }
  });
  audio.controls = false;
  for (const control of [toggle, timeline, volumePanel]) control.hidden = false;
  dock.classList.add("ready");
  enter();
})();
