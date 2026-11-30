// wallpaper.js — Living ASCII Portrait Renderer
(function () {
  const data = window.PORTRAIT_DATA;
  if (!data || !data.cells) {
    console.error("PORTRAIT_DATA nahi mila. Check karein ki index.html me portrait-data.js pehle load ho raha hai.");
    return;
  }

  let canvas = document.getElementById("wallpaper-canvas") || document.querySelector("canvas");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "wallpaper-canvas";
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";
    document.body.style.backgroundColor = "#04070d";
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext("2d");

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  const COLS = data.cols || 220;
  const ROWS = data.rows || 92;
  const RAMP = data.ramp || " .,:;-~=+*!?#%@08&$";
  const faceXNorm = data.faceCenter ? data.faceCenter[0] : 0.5;

  // Touch / Mouse interactive state
  let isTouching = false;
  let targetZoom = 1.0;
  let currentZoom = 1.0;
  let targetX = 0, targetY = 0;
  let currentX = 0, currentY = 0;
  let startX = 0, startY = 0;

  function onStart(x, y) {
    isTouching = true;
    targetZoom = 1.08;
    startX = x;
    startY = y;
  }

  function onMove(x, y) {
    if (!isTouching) return;
    targetX = Math.max(-45, Math.min(45, (x - startX) * 0.25));
    targetY = Math.max(-45, Math.min(45, (y - startY) * 0.25));
  }

  function onEnd() {
    isTouching = false;
    targetZoom = 1.0;
    targetX = 0;
    targetY = 0;
  }

  window.addEventListener("touchstart", (e) => {
    if (e.touches[0]) onStart(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener("touchmove", (e) => {
    if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });
  window.addEventListener("touchend", onEnd);
  window.addEventListener("touchcancel", onEnd);

  window.addEventListener("mousedown", (e) => onStart(e.clientX, e.clientY));
  window.addEventListener("mousemove", (e) => onMove(e.clientX, e.clientY));
  window.addEventListener("mouseup", onEnd);
  window.addEventListener("mouseleave", onEnd);

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Pre-build cell objects with random twinkle phase
  const cells = data.cells.map((cell) => ({
    c: cell[0],
    r: cell[1],
    ch: RAMP[cell[2]] || ".",
    lum: cell[3],
    zone: cell[4],
    phase: (cell[0] * 0.37 + cell[1] * 0.73) % (Math.PI * 2)
  }));

  let time = 0;
  function render() {
    time += 0.025;

    // Deep night background
    ctx.fillStyle = "#04070d";
    ctx.fillRect(0, 0, width, height);

    // Smooth return interpolation
    currentZoom += (targetZoom - currentZoom) * 0.09;
    currentX += (targetX - currentX) * 0.09;
    currentY += (targetY - currentY) * 0.09;

    const autoBreath = 1.0 + Math.sin(time * 0.5) * 0.012;
    const autoDriftX = Math.sin(time * 0.6) * 4;
    const autoDriftY = Math.cos(time * 0.45) * 3;
    const scale = currentZoom * autoBreath;

    // Mobile portrait & desktop dono par face clear aur centered rakhne ke liye scaling
    const gridAspect = (COLS * 0.55) / ROWS;
    const screenAspect = width / height;
    let totalW, totalH;

    if (screenAspect < 1) {
      // Vertical phone screen: height fit karke faceCenter par focus karein
      totalH = height * 0.96 * scale;
      totalW = totalH * gridAspect;
    } else {
      // Wide screen
      totalW = width * 0.96 * scale;
      totalH = totalW / gridAspect;
    }

    const cellW = totalW / COLS;
    const cellH = totalH / ROWS;

    // Face ko screen ke horizontal center me align karein
    const offsetX = width * 0.5 - faceXNorm * totalW + currentX + autoDriftX;
    const offsetY = (height - totalH) * 0.5 + currentY + autoDriftY;

    const fontSize = Math.max(7, Math.ceil(cellH * 1.18));
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.textBaseline = "top";

    for (let i = 0; i < cells.length; i++) {
      const item = cells[i];
      const px = offsetX + item.c * cellW;
      const py = offsetY + item.r * cellH;

      // Screen se bahar ke characters skip karein (fast performance ke liye)
      if (px < -20 || px > width + 20 || py < -20 || py > height + 20) continue;

      const normLum = item.lum / 255;
      const shimmer = 0.88 + 0.12 * Math.sin(time * 2.2 + item.phase);

      if (item.zone === 2) {
        // Face: sharp warm bright glow taaki chehra bilkul saaf dikhe
        const alpha = Math.min(1, (0.45 + normLum * 0.65) * shimmer);
        ctx.fillStyle = `rgba(255, 242, 228, ${alpha.toFixed(2)})`;
      } else if (item.zone === 6) {
        // Shirt / Body
        const alpha = Math.min(0.95, (0.3 + normLum * 0.55) * shimmer);
        ctx.fillStyle = `rgba(190, 205, 195, ${alpha.toFixed(2)})`;
      } else if (item.zone === 7) {
        // City lights: golden & cyan twinkle
        const twinkle = 0.5 + 0.5 * Math.sin(time * 3 + item.phase);
        const alpha = Math.min(1, (0.35 + normLum * 0.65) * twinkle);
        ctx.fillStyle = item.c % 3 === 0
          ? `rgba(255, 210, 120, ${alpha.toFixed(2)})`
          : `rgba(125, 210, 255, ${alpha.toFixed(2)})`;
      } else {
        // Night sky & distant lights
        const alpha = Math.min(0.85, (0.25 + normLum * 0.55) * shimmer);
        ctx.fillStyle = `rgba(110, 175, 235, ${alpha.toFixed(2)})`;
      }

      ctx.fillText(item.ch, px, py);
    }

    requestAnimationFrame(render);
  }

  render();
})();
