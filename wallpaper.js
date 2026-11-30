// wallpaper.js — Interactive Night City Portrait Live Wallpaper
(function () {
  const IMAGE_PATH = "39296.jpg"; // Apni photo ka exact naam yahan rakhein

  // Canvas setup
  let canvas = document.getElementById("wallpaper-canvas");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "wallpaper-canvas";
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";
    document.body.style.backgroundColor = "#060911";
    document.body.appendChild(canvas);
  }
  const ctx = canvas.getContext("2d");

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  // Image load
  const img = new Image();
  img.src = IMAGE_PATH;
  let imgLoaded = false;
  img.onload = () => {
    imgLoaded = true;
  };

  // Subtle city bokeh / star particles
  const particles = Array.from({ length: 45 }, () => ({
    x: Math.random(),
    y: 0.45 + Math.random() * 0.55,
    r: 1 + Math.random() * 2.2,
    speed: 0.002 + Math.random() * 0.004,
    phase: Math.random() * Math.PI * 2,
    warm: Math.random() > 0.35
  }));

  // Interactive & smooth return states
  let isTouching = false;
  let targetZoom = 1.0;
  let currentZoom = 1.0;
  let targetOffsetX = 0;
  let targetOffsetY = 0;
  let currentOffsetX = 0;
  let currentOffsetY = 0;
  let startX = 0;
  let startY = 0;

  function updatePointerStart(x, y) {
    isTouching = true;
    targetZoom = 1.07; // Touch par halka zoom
    startX = x;
    startY = y;
  }

  function updatePointerMove(x, y) {
    if (!isTouching) return;
    const dx = (x - startX) / width;
    const dy = (y - startY) / height;
    targetOffsetX = Math.max(-35, Math.min(35, dx * 70));
    targetOffsetY = Math.max(-35, Math.min(35, dy * 70));
  }

  function resetPointer() {
    isTouching = false;
    targetZoom = 1.0; // Chhodne par original position aur zoom par wapas
    targetOffsetX = 0;
    targetOffsetY = 0;
  }

  // Touch events (Mobile & Tablet)
  window.addEventListener("touchstart", (e) => {
    if (e.touches.length > 0) {
      updatePointerStart(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("touchmove", (e) => {
    if (e.touches.length > 0) {
      updatePointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  window.addEventListener("touchend", resetPointer);
  window.addEventListener("touchcancel", resetPointer);

  // Mouse events (Laptop / Desktop)
  window.addEventListener("mousedown", (e) => updatePointerStart(e.clientX, e.clientY));
  window.addEventListener("mousemove", (e) => updatePointerMove(e.clientX, e.clientY));
  window.addEventListener("mouseup", resetPointer);
  window.addEventListener("mouseleave", resetPointer);

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  // Main Animation Loop
  let time = 0;
  function render() {
    time += 0.015;
    ctx.clearRect(0, 0, width, height);

    if (imgLoaded) {
      // Smooth interpolation (lerp)
      currentZoom += (targetZoom - currentZoom) * 0.08;
      currentOffsetX += (targetOffsetX - currentOffsetX) * 0.08;
      currentOffsetY += (targetOffsetY - currentOffsetY) * 0.08;

      // Halka natural breathing motion
      const autoDriftX = Math.sin(time * 0.6) * 6;
      const autoDriftY = Math.cos(time * 0.5) * 4;
      const autoBreath = 1.02 + Math.sin(time * 0.4) * 0.01;

      const totalScale = currentZoom * autoBreath;

      // Cover scaling (face center-aligned aur sharp rahega)
      const imgRatio = img.width / img.height;
      const screenRatio = width / height;
      let drawW, drawH;

      if (screenRatio > imgRatio) {
        drawW = width * totalScale;
        drawH = (width / imgRatio) * totalScale;
      } else {
        drawH = height * totalScale;
        drawW = height * imgRatio * totalScale;
      }

      // Face framing ko center-top se thoda balance rakhne ke liye
      const centerX = (width - drawW) / 2 + currentOffsetX + autoDriftX;
      const centerY = (height - drawH) * 0.35 + currentOffsetY + autoDriftY;

      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, centerX, centerY, drawW, drawH);
      ctx.restore();

      // City lights par halka natural glow twinkle
      particles.forEach((p) => {
        const alpha = 0.25 + 0.45 * Math.sin(time * 2 + p.phase);
        const px = p.x * width + (currentOffsetX + autoDriftX) * 1.3;
        const py = p.y * height + (currentOffsetY + autoDriftY) * 1.3;

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.warm
          ? `rgba(255, 220, 150, ${alpha})`
          : `rgba(170, 215, 255, ${alpha})`;
        ctx.fill();
      });
    }

    requestAnimationFrame(render);
  }

  render();
})();
