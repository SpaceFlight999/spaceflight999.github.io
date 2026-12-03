"use strict";

(() => {
  const allowed = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const ring = document.createElement("span");
  ring.className = "pointer-ring";
  ring.setAttribute("aria-hidden", "true");
  document.body.append(ring);
  let x = 0, y = 0, toX = 0, toY = 0, frame = 0, picture = null;
  function resetPicture() {
    if (!picture) return;
    picture.style.removeProperty("--lean-x");
    picture.style.removeProperty("--lean-y");
    picture = null;
  }
  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    ring.classList.remove("visible", "over-link");
    resetPicture();
  }
  function draw() {
    x += (toX - x) * .25;
    y += (toY - y) * .25;
    ring.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    frame = Math.abs(x - toX) + Math.abs(y - toY) > .4 ? requestAnimationFrame(draw) : 0;
  }
  document.addEventListener("pointermove", event => {
    if (!allowed.matches || event.pointerType !== "mouse" || document.body.matches(".motion-off,.scenery-only") ||
        event.target.closest("input,textarea,select,dialog,.pswp,.music-dock")) { hide(); return; }
    toX = event.clientX;
    toY = event.clientY;
    if (!ring.classList.contains("visible")) { x = toX; y = toY; }
    ring.classList.add("visible");
    ring.classList.toggle("over-link", Boolean(event.target.closest("a,button,summary")));
    const next = event.target.closest(".gallery-print,.letter-card,.about-print");
    if (next !== picture) { resetPicture(); picture = next; }
    if (picture) {
      const box = picture.getBoundingClientRect();
      picture.style.setProperty("--lean-x", ((.5 - (toY - box.top) / box.height) * 4).toFixed(2) + "deg");
      picture.style.setProperty("--lean-y", (((toX - box.left) / box.width - .5) * 5).toFixed(2) + "deg");
    }
    if (!frame) draw();
  }, {passive:true});
  document.documentElement.addEventListener("pointerleave", hide);
  document.addEventListener("pointercancel", hide);
  document.addEventListener("keydown", hide);
  window.addEventListener("blur", hide);
  window.addEventListener("pagehide", hide);
  allowed.addEventListener("change", hide);
})();
