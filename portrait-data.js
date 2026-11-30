<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Portrait Data Generator</title>
  <style>
    body { font-family: sans-serif; background: #0b0f19; color: #fff; padding: 16px; text-align: center; }
    canvas { max-width: 100%; border: 2px solid #38bdf8; border-radius: 8px; margin-top: 12px; touch-action: none; }
    .box { background: #161e31; padding: 14px; border-radius: 10px; margin: 12px auto; max-width: 520px; }
    button, input { padding: 12px 16px; font-size: 15px; border-radius: 8px; border: none; margin: 6px; }
    button { background: #22c55e; color: #000; font-weight: bold; cursor: pointer; }
    button.sec { background: #38bdf8; }
    p { font-size: 14px; color: #cbd5e1; line-height: 1.5; }
  </style>
</head>
<body>
  <div class="box">
    <h3>Apni Photo se <code>portrait-data.js</code> Banayein</h3>
    <p>1. Apni photo chunein.<br>2. Photo par apne <b>chehre ke beech (nose)</b> par tap karein taaki face aur eyes sahi set ho jayein.<br>3. <b>Download portrait-data.js</b> dabayein.</p>
    <input type="file" id="upload" accept="image/*" />
    <br>
    <label>Brightness Boost: <input type="range" id="boost" min="1" max="2.5" step="0.1" value="1.4" /></label>
    <br>
    <button onclick="downloadJS()">Download portrait-data.js</button>
  </div>

  <canvas id="preview"></canvas>

  <script>
    const COLS = 220, ROWS = 92, SRC_W = 1024, SRC_H = 576;
    const RAMP = " .,:;-~=+*!?#%@08&$";
    const canvas = document.getElementById("preview");
    const ctx = canvas.getContext("2d");
    canvas.width = SRC_W;
    canvas.height = SRC_H;

    let loadedImg = null;
    let faceCenter = [0.50, 0.36]; // Default center

    document.getElementById("upload").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        loadedImg = img;
        drawPreview();
      };
      img.src = URL.createObjectURL(file);
    });

    document.getElementById("boost").addEventListener("input", drawPreview);

    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      faceCenter = [
        (e.clientX - rect.left) / rect.width,
        (e.clientY - rect.top) / rect.height
      ];
      drawPreview();
    });

    function drawPreview() {
      if (!loadedImg) return;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, SRC_W, SRC_H);

      // Cover crop to 1024x576
      const scale = Math.max(SRC_W / loadedImg.width, SRC_H / loadedImg.height);
      const w = loadedImg.width * scale;
      const h = loadedImg.height * scale;
      const x = (SRC_W - w) / 2;
      const y = (SRC_H - h) * 0.25; // Upper-center face framing
      ctx.drawImage(loadedImg, x, y, w, h);

      // Guide circle on face
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(faceCenter[0] * SRC_W, faceCenter[1] * SRC_H, 45, 0, Math.PI * 2);
      ctx.stroke();
    }

    function downloadJS() {
      if (!loadedImg) {
        alert("Pehle apni photo select karein!");
        return;
      }

      // Offscreen 220x92 grid
      const off = document.createElement("canvas");
      off.width = COLS;
      off.height = ROWS;
      const octx = off.getContext("2d");

      const scale = Math.max(COLS / loadedImg.width, ROWS / loadedImg.height);
      const w = loadedImg.width * scale;
      const h = loadedImg.height * scale;
      const x = (COLS - w) / 2;
      const y = (ROWS - h) * 0.25;
      octx.drawImage(loadedImg, x, y, w, h);

      const data = octx.getImageData(0, 0, COLS, ROWS).data;
      const boost = parseFloat(document.getElementById("boost").value);
      const [fx, fy] = faceCenter;

      const eyes = {
        left: { cx: +(fx - 0.045).toFixed(6), cy: +(fy - 0.025).toFixed(6), rx: 0.03, ry: 0.024 },
        right: { cx: +(fx + 0.045).toFixed(6), cy: +(fy - 0.025).toFixed(6), rx: 0.03, ry: 0.024 }
      };

      const cells = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const i = (r * COLS + c) * 4;
          const R = data[i], G = data[i + 1], B = data[i + 2];
          let lum = Math.min(255, Math.round((0.299 * R + 0.587 * G + 0.114 * B) * boost));
          if (lum < 58) continue; // Dark background skip (same as original file)

          const charIdx = Math.min(RAMP.length - 1, Math.floor((lum / 256) * RAMP.length));
          const nxNorm = c / COLS;
          const nyNorm = r / ROWS;

          const dx = (nxNorm - fx) / 0.12;
          const dy = (nyNorm - fy) / 0.22;
          const faceDist = dx * dx + dy * dy;

          let zone = 1, p5 = 80, p6 = 4, p7 = 1, nx = 0, ny = 0;

          if (faceDist < 1.0) {
            // Face region
            zone = 2;
            p5 = 0; p6 = 0; p7 = 0;
            nx = Math.round(dx * 85);
            ny = Math.round(dy * 85);
          } else if (nyNorm > fy + 0.18 && Math.abs(nxNorm - fx) < 0.22) {
            // Shirt / body region
            zone = 6;
            p5 = 0; p6 = 0; p7 = 0;
          } else if (nyNorm > 0.55) {
            // City lights / lower ground
            zone = 7;
            p5 = 0; p6 = 0; p7 = 0;
          } else {
            // Night sky & distant lights
            zone = 1;
            p5 = Math.min(100, Math.round(40 + nyNorm * 60));
            p6 = Math.round(nxNorm * 14);
            p7 = nyNorm > 0.45 ? 3 : 1;
          }

          cells.push([c, r, charIdx, lum, zone, p5, p6, p7, nx, ny]);
        }
      }

      const outputObj = {
        cols: COLS,
        rows: ROWS,
        srcW: SRC_W,
        srcH: SRC_H,
        ramp: RAMP,
        faceCenter: [+fx.toFixed(6), +fy.toFixed(6)],
        eyes: eyes,
        cells: cells
      };

      const jsContent = "// Auto-generated from user portrait (220x92 grid)\nwindow.PORTRAIT_DATA = " + JSON.stringify(outputObj) + ";\n";
      const blob = new Blob([jsContent], { type: "application/javascript" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "portrait-data.js";
      a.click();
    }
  </script>
</body>
</html>
