"use strict";

const find = (selector, root = document) => root.querySelector(selector);
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const dialog = find("#search-dialog");
const search = find("#search-field");
const hero = find(".hero");
document.body.classList.add("enhanced");

const searchIndexes = new WeakMap();
function matchResults(list, text) {
  let db = searchIndexes.get(list);
  if (!db) {
    const items = all(".result", list).map(link => ({link, title:link.querySelector("strong").textContent, text:link.dataset.search}));
    const index = window.Fuse && new Fuse(items, {keys:[{name:"title",weight:3},"text"],ignoreLocation:true,threshold:.27});
    db = {items,index}; searchIndexes.set(list,db);
  }
  const query = text.trim().toLocaleLowerCase();
  const matches = query ? new Set(db.items.filter(item=>item.text.includes(query))) : new Set(db.items);
  if (query && db.index) for (const hit of db.index.search(query)) matches.add(hit.item);
  for (const item of db.items) item.link.hidden = !matches.has(item);
  return matches.size;
}
function filterSearch() {
  const query = search.value.trim();
  const count = matchResults(find("#search-results"),query);
  find("#search-status").textContent = !query ? "全部作品与手记" : count ? "找到 " + count + " 篇" : "没有找到。换个词试试？";
}
function openSearch() {
  search.value = "";
  filterSearch();
  dialog.showModal();
  search.focus();
  hero?.dispatchEvent(new Event("scenechange"));
}
find("#open-search").addEventListener("click", openSearch);
find("#close-search").addEventListener("click", () => dialog.close());
search.addEventListener("input", filterSearch);
find("#search-results").addEventListener("click", (event) => {
  if (event.target.closest("a")) dialog.close();
});
dialog.addEventListener("close", () => hero?.dispatchEvent(new Event("scenechange")));
dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !dialog.open && !document.body.classList.contains("scenery-only") &&
      !event.metaKey && !event.altKey && !event.ctrlKey && !event.target.closest("input,textarea,[contenteditable=true]")) {
    event.preventDefault();
    openSearch();
  }
});

const filters = find("#filters");
function setupHome() {
  const field = find("#painted-scene");
  const figure = find(".figure-layer", field);
  const scene = typeof createPaintedScene === "function" ? createPaintedScene(field) : null;
  const motionButton = find("#motion-toggle");
  const sceneryButton = find("#scenery-toggle");
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const effects = new Set();
  let paused = false;
  try { paused = localStorage.getItem("leiden-motion-paused") === "true"; } catch { /* File browsing may restrict storage. */ }
  let inView = false;
  let running = false;
  let scenery = false;
  let lastScroll = 0;
  const motionAllowed = () => !paused && !reduceMotion.matches;

  function syncScene() {
    const play = inView && motionAllowed() && !document.hidden && !dialog.open;
    if (play !== running) {
      if (play) figure.style.removeProperty("transform");
      else figure.style.transform = getComputedStyle(figure).transform;
    }
    running = play;
    document.body.classList.toggle("scene-idle", !play);
    scene?.setRunning(play);
  }
  function syncMotion() {
    const label = reduceMotion.matches ? "静态画面" : paused ? "开启动效" : "暂停动效";
    find("#replay-scene").disabled = !motionAllowed();
    motionButton.disabled = reduceMotion.matches;
    motionButton.setAttribute("aria-label", label);
    motionButton.title = label;
    find("span", motionButton).textContent = label;
    find("use", motionButton).setAttribute("href", motionAllowed() ? "#i-pause" : "#i-play");
    document.body.classList.toggle("motion-off", !motionAllowed());
    if (!motionAllowed()) {
      for (const animation of effects) animation.revert();
      effects.clear();
    }
    syncScene();
  }
  function appear(nodes, distance = 12) {
    if (!window.anime || !motionAllowed() || !nodes.length) return;
    const animation = window.anime.animate(nodes, {
      opacity: [.55, 1], y: [distance, 0], duration: 620, ease: "outCubic",
      delay: window.anime.stagger(55),
      onComplete: (done) => { effects.delete(done); done.revert(); }
    });
    effects.add(animation);
  }
  const fades = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) if (entry.isIntersecting) {
      appear(all(".work-copy, .work-plate, .letter-card", entry.target), 15);
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  for (const item of all(".work-entry,.recent-grid")) fades.observe(item);
  const replay = find("#replay-scene");
  replay.onclick = () => {
    if (!motionAllowed()) return;
    for (const effect of effects) effect.revert();
    effects.clear(); appear(all(".hero-hand,h1 > span,.intro,.read-latest",hero),28);
    const clouds=find(".scene-clouds",field);
    for(const motion of clouds.getAnimations()) motion.currentTime=0;
  };
  const petals = find(".petals", hero);
  for (const [i, [left, top, size, period, delay]] of [
    [90,27,8,12,-4],[70,56,5,17,-10],[98,39,12,10,-8],[61,37,5,16,-5],
    [86,70,9,13,-2],[49,65,6,15,-12],[95,18,6,16,-8],[69,82,11,11,-4]
  ].entries()) {
    const petal = document.createElement("i");
    petal.className = "petal";
    for (const [key,value] of Object.entries({left:left+"%",top:top+"%",size:size+"px",period:period+"s",delay:delay+"s",tint:["#dabddd","#d7c7da","#b593bd","#f2dfca"][i%4]})) {
      petal.style.setProperty("--"+key, value);
    }
    petals.append(petal);
  }
  motionButton.addEventListener("click", () => {
    paused = !paused;
    try { localStorage.setItem("leiden-motion-paused", String(paused)); } catch { /* Applies for this page. */ }
    syncMotion();
  });
  hero.addEventListener("scenechange", syncScene);
  document.addEventListener("visibilitychange", syncScene);
  reduceMotion.addEventListener("change", syncMotion);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && entry.intersectionRatio >= .12;
    syncScene();
  }, { threshold: .12 }).observe(hero);
  hero.addEventListener("pointermove", (event) => {
    if (!running || !pointer.matches || event.pointerType === "touch") return;
    const box = hero.getBoundingClientRect();
    figure.style.setProperty("--pan-x", (((event.clientX-box.left)/box.width-.5)*6).toFixed(2)+"px");
    figure.style.setProperty("--pan-y", (((event.clientY-box.top)/box.height-.5)*4).toFixed(2)+"px");
  }, { passive: true });
  hero.addEventListener("pointerleave", () => {
    if (!running) return;
    figure.style.removeProperty("--pan-x");
    figure.style.removeProperty("--pan-y");
  });
  function setScenery(value) {
    scenery = value;
    if (value) lastScroll = scrollY;
    document.body.classList.toggle("scenery-only", value);
    sceneryButton.setAttribute("aria-pressed", String(value));
    find("span", sceneryButton).textContent = value ? "返回博客" : "只看风景";
    find("use", sceneryButton).setAttribute("href", value ? "#i-close" : "#i-eye");
    for (const part of all(".site-header,.skip-link,.hero-copy,.scroll-cue,.author-strip,.music-dock,#projects,#recent,.site-footer")) part.inert = value;
    window.scrollTo({ top: value ? 0 : lastScroll, behavior: "instant" });
  }
  sceneryButton.addEventListener("click", () => setScenery(!scenery));
  document.addEventListener("keydown", (event) => {
    if (!scenery) return;
    if (event.key === "Escape") { setScenery(false); sceneryButton.focus(); }
    if (event.key === "Tab") {
      const controls = all(".scene-tools button:not(:disabled)");
      const step = event.shiftKey ? -1 : 1;
      event.preventDefault();
      controls[(controls.indexOf(document.activeElement)+step+controls.length)%controls.length].focus();
    }
  });
  const masthead = find(".masthead");
  const recent = find("#recent");
  const projectSection = find("#projects");
  const navLinks = all("[data-nav]");
  let scrollFrame = 0;
  function showPosition() {
    scrollFrame = 0;
    const top = masthead.offsetHeight + 3;
    const onPaper = hero.getBoundingClientRect().bottom <= top;
    document.body.classList.toggle("paper-header", onPaper);
    let section = "home";
    if (onPaper) {
      section = projectSection.getBoundingClientRect().bottom > top ? "projects" : "";
      if (recent.getBoundingClientRect().top <= top) section = "recent";
    }
    for (const link of navLinks) {
      if (link.dataset.nav === section) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  function track() { if (!scrollFrame) scrollFrame = requestAnimationFrame(showPosition); }
  window.addEventListener("scroll", track, { passive: true });
  window.addEventListener("resize", track);
  window.addEventListener("pageshow", track);
  syncMotion();
  showPosition();
  if (!location.hash) appear(all(".hero-hand,h1 > span,.intro,.read-latest", hero));
}
if (hero) {
  setupHome();
  function oldAddress() {
    const id = location.hash.slice(1);
    const entry = all("[data-legacy]").find((link) => link.dataset.legacy && link.dataset.legacy === id);
    const nav = { about: "about", archive: "archive", reader: "archive" }[id];
    const target = entry || (typeof nav === "string" && find('[data-nav="' + nav + '"]'));
    if (target) location.replace(target.href);
  }
  oldAddress();
  window.addEventListener("hashchange", oldAddress);
}
