const photoCanvas = document.getElementById("photoCanvas");
const overlayCanvas = document.getElementById("overlayCanvas");
const photoCtx = photoCanvas.getContext("2d");
const overlayCtx = overlayCanvas.getContext("2d");

const fileInput = document.getElementById("fileInput");
const loadSampleBtn = document.getElementById("loadSampleBtn");
const samplePreview = document.getElementById("samplePreview");
const removeBgInput = document.getElementById("removeBg");
const zoomInput = document.getElementById("zoom");
const dpiInput = document.getElementById("dpi");
const bgInput = document.getElementById("bg");
const swatchButtons = document.querySelectorAll(".swatches button");
const centerBtn = document.getElementById("centerBtn");
const resetBtn = document.getElementById("resetBtn");
const removeImageBtn = document.getElementById("removeImageBtn");
const downloadJpegBtn = document.getElementById("downloadJpegBtn");
const meta = document.getElementById("meta");
const canvasStack = document.querySelector(".canvas-stack");

const DEFAULTS = {
  widthMm: 35,
  heightMm: 50,
  topMm: 10,
  headMm: 29,
};

const state = {
  img: null,
  scale: 1,
  x: 0,
  y: 0,
  dragging: false,
  lastX: 0,
  lastY: 0,
  dpi: Number(dpiInput.value),
  bg: bgInput.value,
  removeBg: false,
  cutout: null,
};

const SAMPLE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
  <defs>
    <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="#1c1c1c"/>
      <stop offset="100%" stop-color="#0f0f0f"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1200" fill="url(#bg)"/>
  <circle cx="450" cy="330" r="170" fill="#d8b28f"/>
  <rect x="280" y="470" width="340" height="280" rx="120" fill="#d8b28f"/>
  <path d="M180 1180 C260 860 640 860 720 1180 Z" fill="#b7c1c7"/>
  <path d="M240 1180 C300 920 600 920 660 1180 Z" fill="#8d9aa1"/>
  <path d="M320 300 C350 240 550 240 580 300 C560 260 340 260 320 300 Z" fill="#2b2b2b"/>
  <circle cx="390" cy="340" r="20" fill="#3a2b23"/>
  <circle cx="510" cy="340" r="20" fill="#3a2b23"/>
  <rect x="420" y="390" width="60" height="20" rx="10" fill="#b58463"/>
  <rect x="380" y="440" width="140" height="24" rx="12" fill="#8d5b45"/>
</svg>
`;
const SAMPLE_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(SAMPLE_SVG)}`;

function mmToPx(mm, dpi) {
  return Math.round((mm * dpi) / 25.4);
}

function updateCanvasSize() {
  const widthPx = mmToPx(DEFAULTS.widthMm, state.dpi);
  const heightPx = mmToPx(DEFAULTS.heightMm, state.dpi);
  photoCanvas.width = widthPx;
  photoCanvas.height = heightPx;
  overlayCanvas.width = widthPx;
  overlayCanvas.height = heightPx;
  updateMeta();
}

function updateMeta() {
  const widthPx = photoCanvas.width;
  const heightPx = photoCanvas.height;
  const topPx = mmToPx(DEFAULTS.topMm, state.dpi);
  const headPx = mmToPx(DEFAULTS.headMm, state.dpi);
  meta.textContent = `Output: ${widthPx}px x ${heightPx}px at ${state.dpi} DPI. Top margin: ${topPx}px. Head height: ${headPx}px.`;
}

function setInitialPlacement() {
  if (!state.img) return;
  const fitScale = photoCanvas.width / state.img.width;
  state.scale = fitScale;
  zoomInput.value = Math.round(state.scale * 100);
  state.x = (photoCanvas.width - state.img.width * state.scale) / 2;
  state.y = (photoCanvas.height - state.img.height * state.scale) / 2;
}

function estimateBackgroundColor(data, width, height) {
  const border = Math.max(2, Math.floor(Math.min(width, height) * 0.05));
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (x < border || x >= width - border || y < border || y >= height - border) {
        const idx = (y * width + x) * 4;
        r += data[idx];
        g += data[idx + 1];
        b += data[idx + 2];
        count += 1;
      }
    }
  }
  if (count === 0) return { r: 0, g: 0, b: 0 };
  return { r: r / count, g: g / count, b: b / count };
}

function buildCutout(img) {
  const offscreen = document.createElement("canvas");
  offscreen.width = img.width;
  offscreen.height = img.height;
  const offCtx = offscreen.getContext("2d");
  offCtx.drawImage(img, 0, 0);
  const imgData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
  const { data } = imgData;
  const bg = estimateBackgroundColor(data, offscreen.width, offscreen.height);
  const threshold = 32;
  const softness = 24;

  for (let i = 0; i < data.length; i += 4) {
    const dr = data[i] - bg.r;
    const dg = data[i + 1] - bg.g;
    const db = data[i + 2] - bg.b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    if (dist <= threshold) {
      data[i + 3] = 0;
    } else if (dist < threshold + softness) {
      const alpha = Math.round(((dist - threshold) / softness) * 255);
      data[i + 3] = Math.min(255, Math.max(0, alpha));
    }
  }

  offCtx.putImageData(imgData, 0, 0);
  return offscreen;
}

function updateCutout() {
  if (!state.img) {
    state.cutout = null;
    return;
  }
  if (state.removeBg) {
    state.cutout = buildCutout(state.img);
  } else {
    state.cutout = null;
  }
}

function drawArrowhead(ctx, x, y, angle, size) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(angle - Math.PI / 6), y - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x - size * Math.cos(angle + Math.PI / 6), y - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function drawArrowLine(ctx, x0, y0, x1, y1, size) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  const angle = Math.atan2(y1 - y0, x1 - x0);
  drawArrowhead(ctx, x0, y0, angle, size);
  drawArrowhead(ctx, x1, y1, angle + Math.PI, size);
}

function drawLabel(ctx, text, x, y, fontSize) {
  ctx.font = `600 ${fontSize}px \"Arial\", sans-serif`;
  const padding = Math.max(4, Math.round(fontSize * 0.4));
  const metrics = ctx.measureText(text);
  const width = metrics.width + padding * 2;
  const height = fontSize + padding * 1.6;
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(x - width / 2, y - height / 2, width, height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
}

function drawOverlay() {
  const w = overlayCanvas.width;
  const h = overlayCanvas.height;
  overlayCtx.clearRect(0, 0, w, h);

  const topPx = mmToPx(DEFAULTS.topMm, state.dpi);
  const headPx = mmToPx(DEFAULTS.headMm, state.dpi);
  const headBottom = topPx + headPx;

  const stroke = Math.max(2, Math.round(Math.min(w, h) * 0.004));
  const arrowSize = Math.max(6, Math.round(Math.min(w, h) * 0.02));
  const pad = Math.max(10, Math.round(Math.min(w, h) * 0.05));
  const edge = Math.max(6, stroke * 2);
  const labelSize = Math.max(12, Math.round(Math.min(w, h) * 0.045));

  overlayCtx.save();
  overlayCtx.strokeStyle = "rgba(20, 20, 20, 0.8)";
  overlayCtx.lineWidth = stroke;
  overlayCtx.setLineDash([10, 8]);
  overlayCtx.shadowColor = "rgba(0, 0, 0, 0.25)";
  overlayCtx.shadowBlur = 4;

  overlayCtx.beginPath();
  overlayCtx.moveTo(0, topPx);
  overlayCtx.lineTo(w, topPx);
  overlayCtx.stroke();

  overlayCtx.beginPath();
  overlayCtx.moveTo(0, headBottom);
  overlayCtx.lineTo(w, headBottom);
  overlayCtx.stroke();

  overlayCtx.setLineDash([]);
  overlayCtx.strokeStyle = "rgba(20, 20, 20, 0.35)";
  overlayCtx.beginPath();
  overlayCtx.moveTo(w / 2, 0);
  overlayCtx.lineTo(w / 2, h);
  overlayCtx.stroke();

  overlayCtx.fillStyle = "rgba(0, 0, 0, 0.08)";
  overlayCtx.fillRect(0, topPx, w, headPx);

  overlayCtx.strokeStyle = "rgba(20, 20, 20, 0.9)";
  overlayCtx.fillStyle = "rgba(20, 20, 20, 0.9)";

  const leftX = pad;
  const rightX = w - pad;
  const topEdge = edge;
  const bottomEdge = h - edge;

  drawArrowLine(overlayCtx, leftX, topEdge, leftX, bottomEdge, arrowSize);
  drawLabel(overlayCtx, "50mm", leftX + pad * 0.8, h / 2, labelSize);

  drawArrowLine(overlayCtx, pad, bottomEdge, w - pad, bottomEdge, arrowSize);
  drawLabel(overlayCtx, "35mm", w / 2, bottomEdge - pad * 0.6, labelSize);

  const topDimX = rightX - pad * 0.3;
  const topDimStart = topEdge;
  const topDimEnd = Math.max(topPx, topDimStart + arrowSize * 1.2);
  drawArrowLine(overlayCtx, topDimX, topDimStart, topDimX, topDimEnd, arrowSize);
  drawLabel(overlayCtx, "10mm", topDimX - pad * 0.8, (topDimStart + topDimEnd) / 2, labelSize);

  const headDimX = rightX - pad * 2.0;
  const headDimStart = Math.max(topPx, topEdge);
  const headDimEnd = Math.min(headBottom, bottomEdge);
  drawArrowLine(overlayCtx, headDimX, headDimStart, headDimX, headDimEnd, arrowSize);
  drawLabel(overlayCtx, "29mm", headDimX - pad * 0.8, headDimStart + (headDimEnd - headDimStart) / 2, labelSize);

  overlayCtx.restore();
}

function draw() {
  photoCtx.clearRect(0, 0, photoCanvas.width, photoCanvas.height);
  photoCtx.fillStyle = state.bg;
  photoCtx.fillRect(0, 0, photoCanvas.width, photoCanvas.height);

  if (state.img) {
    const drawW = state.img.width * state.scale;
    const drawH = state.img.height * state.scale;
    const source = state.removeBg && state.cutout ? state.cutout : state.img;
    photoCtx.drawImage(source, state.x, state.y, drawW, drawH);
  }

  drawOverlay();
}

function loadImageFromUrl(url) {
  const img = new Image();
  img.onload = () => {
    state.img = img;
    updateCanvasSize();
    setInitialPlacement();
    updateCutout();
    draw();
  };
  img.src = url;
}

function loadImage(file) {
  const reader = new FileReader();
  reader.onload = () => {
    loadImageFromUrl(reader.result);
  };
  reader.readAsDataURL(file);
}

function clearImage() {
  state.img = null;
  state.cutout = null;
  state.scale = 1;
  state.x = 0;
  state.y = 0;
  fileInput.value = "";
  draw();
}

fileInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (file) {
    loadImage(file);
  }
});

loadSampleBtn.addEventListener("click", () => {
  loadImageFromUrl(SAMPLE_DATA_URL);
});

removeBgInput.addEventListener("change", () => {
  state.removeBg = removeBgInput.checked;
  updateCutout();
  draw();
});

zoomInput.addEventListener("input", (event) => {
  const newScale = Number(event.target.value) / 100;
  if (!state.img) return;
  const prevScale = state.scale;
  const centerX = photoCanvas.width / 2;
  const centerY = photoCanvas.height / 2;
  state.scale = newScale;
  state.x = centerX + (state.x - centerX) * (state.scale / prevScale);
  state.y = centerY + (state.y - centerY) * (state.scale / prevScale);
  draw();
});

dpiInput.addEventListener("change", () => {
  state.dpi = Number(dpiInput.value) || 300;
  updateCanvasSize();
  if (state.img) {
    setInitialPlacement();
  }
  draw();
});

bgInput.addEventListener("input", () => {
  state.bg = bgInput.value;
  if (canvasStack) {
    canvasStack.style.background = state.bg;
  }
  draw();
});

swatchButtons.forEach((button) => {
  const color = button.dataset.color;
  if (color) {
    button.style.backgroundColor = color;
  }
  button.addEventListener("click", () => {
    if (!color) return;
    bgInput.value = color;
    state.bg = color;
    if (canvasStack) {
      canvasStack.style.background = state.bg;
    }
    draw();
  });
});

centerBtn.addEventListener("click", () => {
  if (!state.img) return;
  state.x = (photoCanvas.width - state.img.width * state.scale) / 2;
  draw();
});

resetBtn.addEventListener("click", () => {
  if (!state.img) return;
  setInitialPlacement();
  draw();
});

removeImageBtn.addEventListener("click", () => {
  clearImage();
});

downloadJpegBtn.addEventListener("click", () => {
  if (!state.img) return;
  const link = document.createElement("a");
  link.download = "passport-photo.jpg";
  link.href = photoCanvas.toDataURL("image/jpeg", 0.95);
  link.click();
});

photoCanvas.addEventListener("mousedown", (event) => {
  if (!state.img) return;
  state.dragging = true;
  const rect = photoCanvas.getBoundingClientRect();
  state.lastX = event.clientX - rect.left;
  state.lastY = event.clientY - rect.top;
});

photoCanvas.addEventListener("mousemove", (event) => {
  if (!state.dragging) return;
  const rect = photoCanvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const dx = x - state.lastX;
  const dy = y - state.lastY;
  state.x += dx;
  state.y += dy;
  state.lastX = x;
  state.lastY = y;
  draw();
});

photoCanvas.addEventListener("mouseup", () => {
  state.dragging = false;
});

photoCanvas.addEventListener("mouseleave", () => {
  state.dragging = false;
});

updateCanvasSize();
updateMeta();
samplePreview.src = SAMPLE_DATA_URL;
if (canvasStack) {
  canvasStack.style.background = state.bg;
}
draw();
