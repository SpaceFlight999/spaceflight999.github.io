"use strict";

// The sky and town stay registered to a 1536 × 1024 illustration. Only the
// transparent water and figure surfaces are painted by these two canvases.
function createPaintedScene(scene) {
  const lake = scene.querySelector(".lake-still");
  const figure = scene.querySelector(".figure-still");
  const lakeCanvas = scene.querySelector(".lake-motion");
  const figureCanvas = scene.querySelector(".figure-motion");
  const water = lakeCanvas.getContext("2d");
  const actor = figureCanvas.getContext("2d");
  // Disjoint rectangles in the 704 × 913 figure. The glove and case stay
  // outside the deformed fabric. Each sheet contains six columns of poses.
  const parts = [
    { file: "hair-wind", x: 84, y: 8, width: 552, height: 294 },
    { file: "coat-wind", x: 112, y: 302, width: 354, height: 184 },
    { file: "cuff-wind", x: 95, y: 486, width: 144, height: 238 },
    { file: "skirt-wind", x: 239, y: 486, width: 465, height: 427 }
  ];
  const frameCount = 48;
  const columns = 6;
  let active = false;
  let originalOnly = false;
  let started = false;
  let figureReady = false;
  let lakeReady = false;
  let frameRequest = 0;
  let lastPaint = null;
  let elapsed = 0;

  function useOriginal() {
    originalOnly = true;
    scene.classList.add("use-original");
    scene.classList.remove("playing");
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  }
  for (const still of scene.querySelectorAll("img")) {
    still.addEventListener("error", useOriginal, { once: true });
    if (still.complete && !still.naturalWidth) useOriginal();
  }

  function drawPose(part, frame) {
    const sx = (frame % columns) * part.width;
    const sy = Math.floor(frame / columns) * part.height;
    actor.drawImage(part.sheet, sx, sy, part.width, part.height, part.x, part.y, part.width, part.height);
  }

  function drawFigure() {
    const position = (elapsed % 5400) * frameCount / 5400;
    const current = Math.floor(position);
    const mix = position - current;
    for (const part of parts) {
      if (!part.sheet) continue;
      actor.clearRect(part.x, part.y, part.width, part.height);
      // Add the premultiplied samples on a cleared surface. This preserves
      // full cloth opacity and fine transparent edges between painted poses.
      actor.globalAlpha = 1 - mix;
      drawPose(part, current);
      if (mix > 0) {
        actor.globalCompositeOperation = "lighter";
        actor.globalAlpha = mix;
        drawPose(part, (current + 1) % frameCount);
        actor.globalCompositeOperation = "source-over";
      }
    }
    actor.globalAlpha = 1;
  }

  function drawLake() {
    const { width, height } = lakeCanvas;
    const t = elapsed / 1000;
    water.clearRect(0, 0, width, height);
    for (let y = 0; y < height; y += 3) {
      const depth = y / height;
      const band = Math.min(3, height - y);
      const dx = (.9 + 1.9 * depth) * Math.sin(y * .105 - t * 1.45) + .72 * Math.sin(y * .19 + t * .83);
      const dy = .82 * Math.sin(y * .12 + t * 1.06);
      const sy = Math.max(0, Math.min(height - band, y + dy));
      water.drawImage(lake, 0, sy, width, band, dx - 3.5, y, width + 7, band);
    }
  }

  function tick(now) {
    frameRequest = 0;
    if (!active || originalOnly) return;
    if (lastPaint === null || now - lastPaint >= 1000 / 30 - 1) {
      if (lastPaint !== null) elapsed += Math.min(now - lastPaint, 100);
      lastPaint = now;
      if (lakeReady) drawLake();
      if (figureReady) drawFigure();
    }
    frameRequest = requestAnimationFrame(tick);
  }

  function schedule() {
    if (!active || originalOnly) return;
    if (lakeReady && lakeCanvas.hidden) {
      drawLake();
      lakeCanvas.hidden = false;
      lake.hidden = true;
    }
    if (figureReady && figureCanvas.hidden) {
      drawFigure();
      figureCanvas.hidden = false;
      figure.hidden = true;
    }
    if (!frameRequest && (lakeReady || figureReady)) {
      frameRequest = requestAnimationFrame(tick);
    }
  }

  async function loadFigure() {
    await figure.decode();
    await Promise.all(parts.map(async (part) => {
      const sheet = new Image();
      sheet.src = "./assets/images/scene/" + part.file + ".webp";
      try {
        await sheet.decode();
        if (sheet.naturalWidth === part.width * columns && sheet.naturalHeight === part.height * (frameCount / columns)) {
          part.sheet = sheet;
        }
      } catch { /* Keep the still pixels for a missing sequence. */ }
    }));
    if (originalOnly || !parts.some((part) => part.sheet)) return;
    actor.imageSmoothingEnabled = false;
    actor.drawImage(figure, 0, 0);
    figureReady = true;
    schedule();
  }

  function setRunning(playing) {
    active = playing;
    scene.classList.toggle("playing", playing && !originalOnly);
    if (!playing) {
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      lastPaint = null;
      return;
    }
    if (originalOnly) return;
    if (!started) {
      started = true;
      if (water) lake.decode().then(() => {
        if (originalOnly) return;
        lakeReady = true;
        schedule();
      }).catch(useOriginal);
      if (actor) loadFigure().catch(useOriginal);
    }
    schedule();
  }
  return { setRunning };
}
