const canvas = document.querySelector("#aquarium");
const ctx = canvas.getContext("2d");
const video = document.querySelector("#webcam");
const skeletonCanvas = document.querySelector("#skeletonCanvas");
const skeletonCtx = skeletonCanvas.getContext("2d");
const motionCanvas = document.querySelector("#motionCanvas");
const motionCtx = motionCanvas.getContext("2d", { willReadFrequently: true });
const cameraButton = document.querySelector("#cameraButton");
const trackingStatus = document.querySelector("#trackingStatus");
const gestureFeed = document.querySelector("#gestureFeed");
const waterMeter = document.querySelector("#waterMeter");
const bondMeter = document.querySelector("#bondMeter");
const stressMeter = document.querySelector("#stressMeter");
const actionFlash = document.querySelector("#actionFlash");
const handCursor = document.querySelector("#handCursor");

const fishSpecies = [
  {
    name: "金橙短尾鱼",
    body: "#f2a236",
    belly: "#ffd26f",
    mark: "#b66637",
    tail: "fan",
    shape: "oval",
    speed: 1.0,
  },
  {
    name: "蓝影长尾鱼",
    body: "#245f87",
    belly: "#63b8c5",
    mark: "#17384f",
    tail: "ribbon",
    shape: "slender",
    speed: 1.25,
  },
  {
    name: "白光小斑鱼",
    body: "#f2e9bb",
    belly: "#d6f4d8",
    mark: "#d86f4a",
    tail: "split",
    shape: "round",
    speed: 0.86,
  },
  {
    name: "赤尾热带鱼",
    body: "#e46c43",
    belly: "#ffd05e",
    mark: "#7a2b27",
    tail: "triangle",
    shape: "diamond",
    speed: 1.12,
  },
];

const handConnections = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

const mouthLandmarks = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const leftEyeLandmarks = [33, 160, 158, 133, 153, 144];
const rightEyeLandmarks = [362, 385, 387, 263, 373, 380];
const CREATURE_SPEED = 0.68;

const creatureTypes = [
  { type: "fish", label: "小鱼", limit: 18 },
  { type: "jellyfish", label: "水母", limit: 5 },
  { type: "shark", label: "小鲨鱼", limit: 3 },
  { type: "seahorse", label: "海马", limit: 4 },
  { type: "crab", label: "螃蟹", limit: 4 },
  { type: "clownfish", label: "小丑鱼", limit: 6 },
  { type: "batfish", label: "蝙蝠鱼", limit: 4 },
  { type: "starfish", label: "海星", limit: 5 },
];

const state = {
  waterQuality: 72,
  bond: 42,
  stress: 18,
  waterWave: 0,
  food: [],
  fish: [],
  tears: [],
  bubbles: [],
  ripples: [],
  particles: [],
  lastMotion: null,
  motionEnergy: 0,
  motionX: 0.5,
  motionY: 0.5,
  lastMotionX: 0.5,
  fistHold: 0,
  handLastOpen: true,
  handCooldown: 0,
  feedCooldown: 0,
  faceCooldown: 0,
  blinkCooldown: 0,
  blinkLastClosed: false,
  creatureIndex: 0,
  calmTimer: 0,
  message: "把手放到镜头前，慢慢靠近鱼缸",
  messageTimer: 0,
  flashTimer: 0,
  cursorVisible: 0,
  skeletonTimer: 0,
};

const backgroundStrokes = Array.from({ length: 12 }, (_, i) => ({
  x: 0.04 + ((i * 0.173) % 0.95),
  y: 0.02 + ((i * 0.271) % 0.88),
  w: 0.035 + ((i * 0.019) % 0.055),
  h: 0.18 + ((i * 0.047) % 0.28),
  color: i % 2 ? "#0b3540" : "#6b8a84",
}));

const substratePoints = Array.from({ length: 17 }, (_, i) => ({
  x: 0.06 + i * 0.055,
  offset: Math.sin(i * 1.73) * 5,
}));

const plantClusters = [
    [0.19, 0.8, 0.24, "#7ecb6d"],
    [0.29, 0.83, 0.36, "#1fb7a6"],
    [0.52, 0.82, 0.26, "#c9b84c"],
    [0.66, 0.84, 0.34, "#22a7bd"],
    [0.81, 0.82, 0.22, "#3e74c8"],
    [0.38, 0.84, 0.2, "#9bc85a"],
    [0.45, 0.83, 0.3, "#36bea5"],
    [0.73, 0.84, 0.29, "#b6c653"],
    [0.1, 0.85, 0.31, "#d66a86"],
    [0.58, 0.86, 0.18, "#e0bf4d"],
    [0.91, 0.84, 0.34, "#35bfb0"],
    [0.33, 0.86, 0.2, "#6f75d8"],
    [0.24, 0.86, 0.18, "#e27aa5"],
    [0.62, 0.85, 0.24, "#78cc62"],
].map(([cx, baseY, size, color], clusterIndex) => ({
  cx,
  baseY,
  size,
  color,
  clusterIndex,
  blades: Array.from({ length: 10 }, (_, i) => ({
    dx: Math.sin((clusterIndex + 1) * 9.3 + i * 2.1) * 0.025,
    lenScale: 0.7 + ((clusterIndex * 13 + i * 7) % 35) / 100,
    width: 4 + ((clusterIndex * 5 + i * 3) % 5),
    alpha: 0.5 + ((clusterIndex * 11 + i * 7) % 28) / 100,
    phase: clusterIndex * 0.9 + i * 0.7,
  })),
}));

const palette = {
  dark: "#07161b",
  wall: "#1f6670",
  wallDeep: "#12333b",
  light: "#efe0ae",
  glass: "#72e0e2",
  water: "#43c7d1",
  waterDeep: "#126477",
  leaf: "#8ea85b",
  leafDark: "#2f655f",
  gold: "#f5a337",
  orange: "#ef7144",
  sand: "#d9c887",
};

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function randomCreatureStyle(base = fishSpecies[0]) {
  const bodies = ["#f4a742", "#ef6d4f", "#2d9fc1", "#68b86b", "#e7c95a", "#c76ba4", "#5f88d6", "#f0e6a5"];
  const bellies = ["#ffe083", "#9edce7", "#d3e887", "#f5b19f", "#9ce3c6", "#ead78f", "#ead8f3", "#fff5d1"];
  const marks = ["#9a5629", "#1d5b72", "#5c742d", "#87405f", "#4d4d9f", "#266e65", "#8a6b1d"];
  return {
    ...base,
    body: bodies[Math.floor(rand(0, bodies.length))],
    belly: bellies[Math.floor(rand(0, bellies.length))],
    mark: marks[Math.floor(rand(0, marks.length))],
  };
}

function stableJitter(index, amount) {
  return Math.sin(index * 12.9898) * amount;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function creatureBounds(kind) {
  if (kind === "starfish") return { minX: 0.34, maxX: 0.69, minY: 0.3, maxY: 0.6 };
  if (kind === "crab") return { minX: 0.31, maxX: 0.72, minY: 0.6, maxY: 0.66 };
  if (kind === "shark") return { minX: 0.32, maxX: 0.7, minY: 0.38, maxY: 0.64 };
  if (kind === "batfish") return { minX: 0.32, maxX: 0.7, minY: 0.34, maxY: 0.64 };
  if (kind === "jellyfish") return { minX: 0.31, maxX: 0.72, minY: 0.34, maxY: 0.64 };
  return { minX: 0.31, maxX: 0.72, minY: 0.34, maxY: 0.66 };
}

function tankPoint(box, x, y) {
  return {
    x: box.x + box.width * (x - 0.25) / 0.52,
    y: box.y + box.height * (y - 0.16) / 0.64,
  };
}

function safeSpawnPoint(x, y, kind = "fish") {
  const bounds = creatureBounds(kind);
  return {
    x: clamp(x, bounds.minX + 0.015, bounds.maxX - 0.015),
    y: clamp(y, bounds.minY + 0.015, bounds.maxY - 0.015),
  };
}

function handToTankPoint(handX, handY, kind = "fish") {
  const bounds = creatureBounds(kind);
  return {
    x: bounds.minX + handX * (bounds.maxX - bounds.minX),
    y: bounds.minY + handY * (bounds.maxY - bounds.minY),
  };
}

function setMessage(text) {
  state.message = text;
  state.messageTimer = 180;
  gestureFeed.textContent = text;
  actionFlash.textContent = text.split("：")[0];
  actionFlash.classList.add("is-on");
  state.flashTimer = 42;
}

function addFish(x = rand(0.36, 0.72), y = rand(0.38, 0.72), baby = false) {
  if (state.fish.length >= 22) {
    state.stress = clamp(state.stress + 10, 0, 100);
    state.waterQuality = clamp(state.waterQuality - 6, 0, 100);
    setMessage("鱼太多了，水域开始拥挤");
    return;
  }

  const species = randomCreatureStyle(fishSpecies[Math.floor(rand(0, fishSpecies.length))]);
  const spawn = safeSpawnPoint(x, y, "fish");
  state.fish.push({
    kind: "fish",
    x: spawn.x,
    y: spawn.y,
    vx: rand(-0.0012, 0.0012) * species.speed * CREATURE_SPEED,
    vy: rand(-0.00045, 0.00045) * CREATURE_SPEED,
    size: baby ? rand(0.018, 0.028) : rand(0.028, 0.048),
    hue: rand(0, 1),
    phase: rand(0, Math.PI * 2),
    curious: rand(0.3, 0.9),
    glow: 1,
    bubbleTimer: rand(80, 220),
    species,
  });
  state.bond = clamp(state.bond + 4, 0, 100);
  addRipple(spawn.x, spawn.y, 1.8);
  setMessage("捏拳：一条小鱼进入鱼缸");
}

function addCreature(x = rand(0.36, 0.72), y = rand(0.34, 0.68)) {
  const ordered = [...creatureTypes.slice(state.creatureIndex), ...creatureTypes.slice(0, state.creatureIndex)];
  const available = ordered.filter((item) => state.fish.filter((creature) => creature.kind === item.type).length < item.limit);
  if (!available.length) {
    setMessage("水域已满：新的生物需要更多空间");
    return;
  }
  const picked = available[0];
  state.creatureIndex = (creatureTypes.findIndex((item) => item.type === picked.type) + 1) % creatureTypes.length;
  const spawn = safeSpawnPoint(x, y, picked.type);
  if (picked.type === "fish") {
    addFish(spawn.x, spawn.y, true);
    return;
  }
  const species = randomCreatureStyle(fishSpecies[Math.floor(rand(0, fishSpecies.length))]);
  state.fish.push({
    kind: picked.type,
    x: spawn.x,
    y: spawn.y,
    vx: rand(-0.00075, 0.00075) * CREATURE_SPEED,
    vy: rand(-0.00036, 0.00036) * CREATURE_SPEED,
    size:
      picked.type === "shark"
        ? rand(0.045, 0.062)
        : picked.type === "crab" || picked.type === "starfish"
          ? rand(0.032, 0.045)
          : picked.type === "batfish"
            ? rand(0.04, 0.056)
            : rand(0.03, 0.046),
    hue: rand(0, 1),
    phase: rand(0, Math.PI * 2),
    curious: picked.type === "shark" || picked.type === "starfish" ? 0.18 : 0.5,
    glow: 1,
    bubbleTimer: rand(100, 260),
    species,
  });
  addRipple(spawn.x, spawn.y, 2);
  state.bond = clamp(state.bond + 5, 0, 100);
  setMessage(`捏拳：一只${picked.label}进入鱼缸`);
}

function addFood(x = rand(0.42, 0.68)) {
  for (let i = 0; i < 36; i += 1) {
    state.food.push({
      x: x + rand(-0.035, 0.035),
      y: 0.24 + rand(-0.02, 0.02),
      vy: rand(0.00065, 0.0016),
      life: rand(420, 760),
    });
  }
  state.waterQuality = clamp(state.waterQuality - 3, 0, 100);
  state.bond = clamp(state.bond + 2, 0, 100);
  setMessage("张嘴：鱼群会靠近食物");
}

function foodCenter() {
  if (!state.food.length) return null;
  const totals = state.food.reduce(
    (sum, dot) => {
      sum.x += dot.x;
      sum.y += dot.y;
      return sum;
    },
    { x: 0, y: 0 },
  );
  return {
    x: totals.x / state.food.length,
    y: totals.y / state.food.length,
  };
}

function addRipple(x, y, force = 1) {
  state.ripples.push({ x, y, r: 0.01, alpha: 0.6, force });
}

function addTearWater(x = state.motionX) {
  for (let i = 0; i < 18; i += 1) {
    state.tears.push({
      x: x + rand(-0.018, 0.018),
      y: 0.19 + rand(-0.02, 0.02),
      vy: rand(0.004, 0.008),
      life: rand(90, 150),
      r: rand(2, 5),
    });
  }
  state.waterQuality = clamp(state.waterQuality + 6, 0, 100);
  addRipple(x, 0.26, 2.4);
  setMessage("眨眼：眼泪变成清水注入鱼缸");
}

function seedScene() {
  for (let i = 0; i < 7; i += 1) {
    state.fish.push({
      kind: i === 1 ? "jellyfish" : i === 3 ? "shark" : "fish",
      x: rand(0.35, 0.68),
      y: rand(0.34, 0.72),
      vx: rand(-0.0012, 0.0012) * CREATURE_SPEED,
      vy: rand(-0.00045, 0.00045) * CREATURE_SPEED,
      size: i > 4 ? rand(0.018, 0.028) : rand(0.028, 0.048),
      hue: rand(0, 1),
      phase: rand(0, Math.PI * 2),
      curious: rand(0.3, 0.9),
      glow: 0,
      bubbleTimer: rand(80, 220),
      species: fishSpecies[i % fishSpecies.length],
    });
  }
  for (let i = 0; i < 28; i += 1) {
    state.bubbles.push({
      x: rand(0.34, 0.75),
      y: rand(0.28, 0.8),
      r: rand(1.5, 4.5),
      speed: rand(0.00035, 0.0012),
      phase: rand(0, Math.PI * 2),
    });
  }
  state.message = "把手放到镜头前，慢慢靠近鱼缸";
}

function drawBrushRect(x, y, w, h, color, alpha = 1, rough = 12) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - rough * 0.4, y + rough * 0.2);
  ctx.lineTo(x + w + rough * 0.25, y - rough * 0.16);
  ctx.lineTo(x + w - rough * 0.15, y + h + rough * 0.22);
  ctx.lineTo(x + rough * 0.18, y + h - rough * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBackground(w, h, t) {
  if (video.readyState >= 2) {
    ctx.save();
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    const videoRatio = video.videoWidth / video.videoHeight || 16 / 9;
    const canvasRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = video.videoWidth;
    let sh = video.videoHeight;
    if (videoRatio > canvasRatio) {
      sw = sh * canvasRatio;
      sx = (video.videoWidth - sw) / 2;
    } else {
      sh = sw / canvasRatio;
      sy = (video.videoHeight - sh) / 2;
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
    ctx.restore();
    ctx.fillStyle = "rgba(13, 65, 72, 0.54)";
    ctx.fillRect(0, 0, w, h);
  } else {
  const gradient = ctx.createLinearGradient(0, 0, w, h);
  gradient.addColorStop(0, "#b2c9ad");
  gradient.addColorStop(0.38, "#226a72");
  gradient.addColorStop(1, "#07171e");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  }

  ctx.globalAlpha = 0.55;
  backgroundStrokes.forEach((stroke) => {
    drawBrushRect(stroke.x * w, stroke.y * h, stroke.w * w, stroke.h * h, stroke.color, 0.12, 18);
  });
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "rgba(238, 226, 173, 0.42)";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, 0);
  ctx.lineTo(w * 0.15, h * 0.63);
  ctx.moveTo(w * 0.27, 0);
  ctx.lineTo(w * 0.25, h * 0.55);
  ctx.moveTo(w * 0.43, 0);
  ctx.lineTo(w * 0.42, h * 0.51);
  ctx.moveTo(w * 0.1, h * 0.16);
  ctx.lineTo(w * 0.52, h * 0.22);
  ctx.stroke();

  const light = ctx.createRadialGradient(w * 0.34, h * 0.1, 20, w * 0.34, h * 0.1, w * 0.62);
  light.addColorStop(0, "rgba(255, 239, 174, 0.42)");
  light.addColorStop(1, "rgba(255, 239, 174, 0)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);

  drawBrushRect(w * 0.08, h * 0.72, w * 0.8, h * 0.08, "#d8d09b", 0.28, 9);
  drawBrushRect(0, h * 0.81, w, h * 0.16, "#08242d", 0.82, 8);
  ctx.strokeStyle = "rgba(238, 226, 173, 0.18)";
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += w * 0.08) {
    ctx.beginPath();
    ctx.moveTo(x + stableJitter(Math.round(x), 6), h * 0.79);
    ctx.lineTo(x - w * 0.05, h);
    ctx.stroke();
  }
}

function tankBox(w, h) {
  return {
    x: w * 0.045,
    y: h * 0.055,
    width: w * 0.91,
    height: h * 0.89,
  };
}

function drawTank(box, t) {
  const { x, y, width, height } = box;
  const waterTop = y + height * 0.13;
  const waterGrad = ctx.createLinearGradient(x, y, x + width, y + height);
  waterGrad.addColorStop(0, "rgba(93, 232, 220, 0.66)");
  waterGrad.addColorStop(0.58, "rgba(42, 177, 197, 0.58)");
  waterGrad.addColorStop(1, "rgba(13, 68, 91, 0.72)");

  ctx.fillStyle = waterGrad;
  ctx.fillRect(x + width * 0.03, waterTop, width * 0.94, height * 0.82);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x + width * 0.03, waterTop, width * 0.94, height * 0.82);
  ctx.clip();

  ctx.strokeStyle = "rgba(255, 239, 168, 0.28)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    const yy = waterTop + 18 + i * 11 + Math.sin(t * 2 + i) * state.waterWave * 1.7;
    ctx.moveTo(x + width * 0.06, yy);
    ctx.bezierCurveTo(
      x + width * 0.25,
      yy + 5 + state.waterWave,
      x + width * 0.52,
      yy - 6 - state.waterWave,
      x + width * 0.92,
      yy + 3,
    );
    ctx.stroke();
  }

  ctx.globalAlpha = clamp((100 - state.waterQuality) / 120, 0, 0.42);
  ctx.fillStyle = "#445d45";
  ctx.fillRect(x, waterTop, width, height);
  ctx.globalAlpha = 1;

  drawSubstrate(box, t);
  drawDecor(box, t);
  drawPlants(box, t);
  drawFood(box);
  drawTears(box);
  drawBubbles(box, t);
  drawPlankton(box, t);
  drawRipples(box);
  drawFish(box, t);
  ctx.restore();

  const left = Math.round(x + width * 0.03);
  const right = Math.round(x + width * 0.97);
  const top = Math.round(y + height * 0.05);
  const bottom = Math.round(y + height * 0.96);
  ctx.strokeStyle = "rgba(186, 248, 238, 0.72)";
  ctx.lineWidth = 4;
  ctx.strokeRect(left, top, right - left, bottom - top);
  ctx.strokeStyle = "rgba(7, 20, 24, 0.82)";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.moveTo(left, top);
  ctx.lineTo(right, top + Math.round(height * 0.04));
  ctx.stroke();
}

function drawSubstrate(box, t) {
  const { x, y, width, height } = box;
  const floorY = y + height * 0.84;
  ctx.fillStyle = "rgba(223, 203, 132, 0.7)";
  ctx.beginPath();
  ctx.moveTo(x + width * 0.06, floorY);
  for (let i = 0; i <= 16; i += 1) {
    const point = substratePoints[i];
    const px = x + width * point.x;
    const py = floorY + point.offset;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(x + width * 0.94, y + height * 0.94);
  ctx.lineTo(x + width * 0.06, y + height * 0.94);
  ctx.closePath();
  ctx.fill();
}

function drawDecor(box, t) {
  const floorY = box.y + box.height * 0.84;
  const rocks = [
    [0.16, 0.88, 0.055, "#506a61"],
    [0.2, 0.87, 0.038, "#7f7c63"],
    [0.78, 0.88, 0.064, "#4e6f74"],
    [0.84, 0.875, 0.04, "#7b6c68"],
    [0.5, 0.89, 0.05, "#6e7760"],
  ];
  rocks.forEach(([rx, ry, r, color], index) => {
    const x = box.x + box.width * rx;
    const y = box.y + box.height * ry;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(x, y, box.width * r, box.height * r * 0.48, Math.sin(index) * 0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const corals = [
    [0.12, "#ff5d6c", 0.13],
    [0.57, "#f472d0", 0.1],
    [0.86, "#ffd34c", 0.12],
    [0.7, "#37e6c0", 0.085],
    [0.42, "#7b6dff", 0.09],
    [0.22, "#ff8a3d", 0.075],
  ];
  corals.forEach(([cx, color, height], coralIndex) => {
    const rootX = box.x + box.width * cx;
    const rootY = floorY + box.height * 0.03;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(3, box.width * 0.006);
    ctx.globalAlpha = 0.82;
    for (let i = 0; i < 6; i += 1) {
      const sway = Math.sin(t * 0.45 + i + coralIndex) * 1.2;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      ctx.bezierCurveTo(
        rootX + (i - 2.5) * box.width * 0.008,
        rootY - box.height * height * 0.35,
        rootX + (i - 2.5) * box.width * 0.018 + sway,
        rootY - box.height * height * 0.7,
        rootX + (i - 2.5) * box.width * 0.026 + sway,
        rootY - box.height * height,
      );
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rootX + (i - 2.5) * box.width * 0.026 + sway, rootY - box.height * height, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
}

function drawPlants(box, t) {
  plantClusters.forEach(({ cx, baseY, size, color, clusterIndex, blades }) => {
    blades.forEach((blade, i) => {
      const rootX = box.x + box.width * (cx + blade.dx);
      const rootY = box.y + box.height * baseY;
      const len = box.height * size * blade.lenScale;
      const sway = Math.sin(t * 0.9 + blade.phase) * 8;
      ctx.strokeStyle = color;
      ctx.lineWidth = blade.width;
      ctx.globalAlpha = blade.alpha;
      ctx.beginPath();
      ctx.moveTo(rootX, rootY);
      if (clusterIndex % 4 === 2) {
        ctx.lineTo(rootX + sway * 0.2, rootY - len * 0.35);
        ctx.lineTo(rootX + sway * 0.55, rootY - len);
      } else {
        ctx.bezierCurveTo(rootX + sway * 0.2, rootY - len * 0.32, rootX + sway, rootY - len * 0.66, rootX + sway * 0.45, rootY - len);
      }
      ctx.stroke();
      if (clusterIndex % 3 === 1) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(rootX + sway * 0.48, rootY - len * 0.62, 4, 11, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  });
  ctx.globalAlpha = 1;
}

function drawFish(box, t) {
  const focusX = state.motionX;
  const focusY = state.motionY;
  const feedingSpot = foodCenter();
  state.fish.forEach((fish) => {
    const towardFood = feedingSpot;
    let targetX = focusX;
    let targetY = focusY;
    if (towardFood) {
      targetX = towardFood.x;
      targetY = clamp(towardFood.y + 0.06, 0.36, 0.58);
    }
    const foodPull = towardFood ? 1 : 0;
    const calmPull = clamp((state.bond - state.stress) / 120, -0.35, 0.55) * fish.curious;
    const eater = fish.kind !== "crab" && fish.kind !== "jellyfish" && fish.kind !== "starfish";
    const pull = foodPull && eater ? 5.2 : calmPull;
    fish.vx += (targetX - fish.x) * 0.00012 * pull * CREATURE_SPEED;
    fish.vy += (targetY - fish.y) * 0.000075 * pull * CREATURE_SPEED;
    fish.vx += Math.sin(t + fish.phase) * 0.00008 * CREATURE_SPEED;
    fish.vy += Math.cos(t * 0.8 + fish.phase) * 0.00004 * CREATURE_SPEED;
    if (fish.kind === "starfish") {
      fish.vx += Math.sin(t * 0.18 + fish.phase) * 0.000006;
      fish.vy += Math.cos(t * 0.15 + fish.phase) * 0.000004;
    }
    fish.vx *= 0.976;
    fish.vy *= 0.982;
    fish.x += fish.vx;
    fish.y += fish.vy;

    const bounds = creatureBounds(fish.kind);
    if (fish.x < bounds.minX || fish.x > bounds.maxX) fish.vx *= -1;
    if (fish.kind === "crab") {
      fish.y += (0.64 - fish.y) * 0.035;
    }
    if (fish.kind === "starfish") {
      fish.vx *= 0.72;
      fish.vy *= 0.72;
    }
    if (fish.y < bounds.minY || fish.y > bounds.maxY) fish.vy *= -1;
    fish.x = clamp(fish.x, bounds.minX, bounds.maxX);
    fish.y = clamp(fish.y, bounds.minY, bounds.maxY);
    if (towardFood && eater) {
      const eatDistance = Math.hypot(fish.x - towardFood.x, fish.y - targetY);
      if (eatDistance < 0.055) {
        fish.glow = Math.max(fish.glow, 0.45);
        for (let i = state.food.length - 1; i >= 0; i -= 1) {
          const dot = state.food[i];
          if (Math.hypot(dot.x - fish.x, dot.y - fish.y) < 0.08 && Math.random() < 0.26) {
            state.food.splice(i, 1);
          }
        }
      }
    }

    const point = tankPoint(box, fish.x, fish.y);
    const px = point.x;
    const py = point.y;
    const dir = fish.vx >= 0 ? 1 : -1;
    const size = box.width * fish.size;
    const species = fish.species ?? fishSpecies[0];
    fish.glow = Math.max(0, fish.glow - 0.02);
    fish.bubbleTimer -= 1;
    if ((fish.kind === "fish" || fish.kind === "clownfish") && fish.bubbleTimer <= 0) {
      state.bubbles.push({
        x: fish.x + (fish.vx >= 0 ? 0.015 : -0.015),
        y: fish.y - 0.015,
        r: rand(1.3, 3.4),
        speed: rand(0.00045, 0.001),
        phase: rand(0, Math.PI * 2),
        life: rand(180, 320),
      });
      fish.bubbleTimer = rand(100, 240);
    }

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(dir, 1);
    if (fish.glow > 0) {
      ctx.shadowColor = "rgba(255, 216, 101, 0.82)";
      ctx.shadowBlur = 28 * fish.glow;
    }
    ctx.globalAlpha = 1;
    if (fish.kind === "jellyfish") {
      drawJellyfish(size, species, t + fish.phase);
    } else if (fish.kind === "shark") {
      drawShark(size, t + fish.phase, species);
    } else if (fish.kind === "seahorse") {
      drawSeahorse(size, t + fish.phase, species);
    } else if (fish.kind === "crab") {
      drawCrab(size, t + fish.phase, species);
    } else if (fish.kind === "clownfish") {
      drawClownfish(size, t + fish.phase);
    } else if (fish.kind === "batfish") {
      drawBatfish(size, t + fish.phase, species);
    } else if (fish.kind === "starfish") {
      drawStarfish(size, t + fish.phase, species);
    } else {
      drawSpeciesFish(size, species, t + fish.phase);
    }
    ctx.restore();
  });
}

function drawJellyfish(size, species, t) {
  const pulse = 1 + Math.sin(t * 3) * 0.08;
  ctx.fillStyle = "rgba(206, 236, 234, 0.72)";
  ctx.beginPath();
  ctx.ellipse(0, -size * 0.08, size * 0.95 * pulse, size * 0.62, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(size * 0.82, size * 0.16);
  ctx.quadraticCurveTo(0, size * 0.44, -size * 0.82, size * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = species.belly;
  ctx.lineWidth = Math.max(1, size * 0.08);
  for (let i = -3; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * size * 0.22, size * 0.16);
    ctx.bezierCurveTo(
      i * size * 0.18 + Math.sin(t * 2 + i) * size * 0.22,
      size * 0.82,
      i * size * 0.12 + Math.cos(t * 2 + i) * size * 0.28,
      size * 1.15,
      i * size * 0.06,
      size * 1.55,
    );
    ctx.stroke();
  }
}

function drawShark(size, t, species = fishSpecies[0]) {
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 1.95, size * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(size * 0.24, size * 0.18, size * 1.05, size * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.mark;
  ctx.beginPath();
  ctx.moveTo(-size * 0.2, -size * 0.42);
  ctx.lineTo(size * 0.22, -size * 1.15);
  ctx.lineTo(size * 0.5, -size * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-size * 1.75, 0);
  ctx.lineTo(-size * 2.55, -size * 0.68 + Math.sin(t * 4) * size * 0.12);
  ctx.lineTo(-size * 2.18, 0);
  ctx.lineTo(-size * 2.55, size * 0.68 + Math.sin(t * 4) * size * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#10191b";
  ctx.beginPath();
  ctx.arc(size * 1.24, -size * 0.12, Math.max(1.6, size * 0.08), 0, Math.PI * 2);
  ctx.fill();
}

function drawSeahorse(size, t, species = fishSpecies[0]) {
  ctx.fillStyle = species.body;
  ctx.strokeStyle = species.mark;
  ctx.lineWidth = Math.max(1.2, size * 0.08);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.56, size * 1.15, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(size * 0.34, -size * 1.0, size * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(size * 0.64, -size * 1.0);
  ctx.lineTo(size * 1.34, -size * 0.88);
  ctx.lineTo(size * 0.64, -size * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = species.mark;
  ctx.beginPath();
  ctx.moveTo(-size * 0.28, size * 0.94);
  ctx.bezierCurveTo(-size * 0.78, size * 1.4, size * 0.6, size * 1.55, size * 0.05, size * 0.98);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 224, 124, 0.7)";
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.45, -size * 0.48 + i * size * 0.27);
    ctx.lineTo(size * 0.35, -size * 0.38 + i * size * 0.22);
    ctx.stroke();
  }
  ctx.fillStyle = "#162024";
  ctx.beginPath();
  ctx.arc(size * 0.48, -size * 1.1, Math.max(1.4, size * 0.07), 0, Math.PI * 2);
  ctx.fill();
}

function drawCrab(size, t, species = fishSpecies[0]) {
  ctx.fillStyle = species.body;
  ctx.strokeStyle = species.mark;
  ctx.lineWidth = Math.max(1.2, size * 0.08);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 1.05, size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(side * size * 0.55, -size * 0.2 + i * size * 0.22);
      ctx.lineTo(side * size * (1.1 + i * 0.12), -size * 0.38 + i * size * 0.28 + Math.sin(t * 4 + i) * size * 0.08);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(side * size * 0.86, -size * 0.3);
    ctx.lineTo(side * size * 1.55, -size * 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side * size * 1.76, -size * 0.9, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#1b2020";
  ctx.beginPath();
  ctx.arc(-size * 0.28, -size * 0.36, Math.max(1.4, size * 0.07), 0, Math.PI * 2);
  ctx.arc(size * 0.28, -size * 0.36, Math.max(1.4, size * 0.07), 0, Math.PI * 2);
  ctx.fill();
}

function drawClownfish(size, t) {
  ctx.fillStyle = "#f47b2a";
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 1.35, size * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff4cf";
  [-0.45, 0.2, 0.72].forEach((stripe) => {
    ctx.beginPath();
    ctx.ellipse(size * stripe, 0, size * 0.16, size * 0.6, 0.05, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = "#25201c";
  ctx.lineWidth = Math.max(1.2, size * 0.07);
  [-0.45, 0.2, 0.72].forEach((stripe) => {
    ctx.beginPath();
    ctx.ellipse(size * stripe, 0, size * 0.18, size * 0.62, 0.05, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.fillStyle = "#f2c45f";
  ctx.beginPath();
  ctx.moveTo(-size * 1.15, 0);
  ctx.lineTo(-size * 1.9, -size * 0.58 + Math.sin(t * 4) * size * 0.08);
  ctx.lineTo(-size * 1.76, 0);
  ctx.lineTo(-size * 1.9, size * 0.58 + Math.sin(t * 4) * size * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#151515";
  ctx.beginPath();
  ctx.arc(size * 0.82, -size * 0.12, Math.max(1.5, size * 0.08), 0, Math.PI * 2);
  ctx.fill();
}

function drawBatfish(size, t, species = fishSpecies[0]) {
  ctx.fillStyle = species.body;
  ctx.beginPath();
  ctx.moveTo(size * 1.15, 0);
  ctx.quadraticCurveTo(size * 0.25, -size * 1.25, -size * 1.05, -size * 0.35);
  ctx.quadraticCurveTo(-size * 0.35, 0, -size * 1.05, size * 0.35);
  ctx.quadraticCurveTo(size * 0.25, size * 1.25, size * 1.15, 0);
  ctx.fill();
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  ctx.ellipse(size * 0.18, 0, size * 0.55, size * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = species.mark;
  ctx.lineWidth = Math.max(1.2, size * 0.08);
  ctx.beginPath();
  ctx.moveTo(-size * 0.22, -size * 0.82);
  ctx.lineTo(size * 0.26, size * 0.78);
  ctx.stroke();
  ctx.fillStyle = "#14191b";
  ctx.beginPath();
  ctx.arc(size * 0.72, -size * 0.13, Math.max(1.5, size * 0.08), 0, Math.PI * 2);
  ctx.fill();
}

function drawStarfish(size, t, species = fishSpecies[0]) {
  ctx.save();
  ctx.rotate(Math.sin(t * 0.22) * 0.06);
  ctx.globalAlpha = 0.96;
  ctx.fillStyle = species.body;
  ctx.strokeStyle = species.mark;
  ctx.lineWidth = Math.max(1, size * 0.06);
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? size * 1.15 : size * 0.48;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = species.belly;
  for (let i = 0; i < 5; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * size * 0.42, Math.sin(angle) * size * 0.42, size * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSpeciesFish(size, species, t) {
  drawFishTail(size, species, t);
  ctx.fillStyle = species.body;
  ctx.beginPath();
  if (species.shape === "slender") {
    ctx.ellipse(0, 0, size * 1.55, size * 0.45, 0, 0, Math.PI * 2);
  } else if (species.shape === "round") {
    ctx.ellipse(0, 0, size * 1.02, size * 0.72, 0, 0, Math.PI * 2);
  } else if (species.shape === "diamond") {
    ctx.moveTo(size * 1.35, 0);
    ctx.lineTo(0, -size * 0.72);
    ctx.lineTo(-size * 1.2, 0);
    ctx.lineTo(0, size * 0.72);
    ctx.closePath();
  } else {
    ctx.ellipse(0, 0, size * 1.25, size * 0.58, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.fillStyle = species.belly;
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(size * 0.24, size * 0.15, size * 0.62, size * 0.24, -0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = species.mark;
  ctx.lineWidth = Math.max(1.1, size * 0.08);
  ctx.beginPath();
  if (species.name === "白光小斑鱼") {
    for (let i = 0; i < 3; i += 1) {
      ctx.moveTo(-size * (0.42 - i * 0.34), -size * 0.2);
      ctx.arc(-size * (0.42 - i * 0.34), -size * 0.02, size * 0.1, 0, Math.PI * 2);
    }
  } else {
    ctx.moveTo(-size * 0.25, -size * 0.42);
    ctx.lineTo(size * 0.1, size * 0.45);
    ctx.moveTo(size * 0.26, -size * 0.36);
    ctx.lineTo(size * 0.5, size * 0.28);
  }
  ctx.stroke();

  ctx.fillStyle = "#172225";
  ctx.beginPath();
  ctx.arc(size * 0.76, -size * 0.13, Math.max(1.6, size * 0.1), 0, Math.PI * 2);
  ctx.fill();

  if (species.tail === "ribbon") {
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = Math.max(1.4, size * 0.12);
    ctx.beginPath();
    ctx.moveTo(-size * 1.2, -size * 0.15);
    ctx.bezierCurveTo(-size * 2.2, -size * 0.8, -size * 2.5, size * 0.35, -size * 1.55, Math.sin(t * 4) * size * 0.35);
    ctx.moveTo(-size * 1.2, size * 0.15);
    ctx.bezierCurveTo(-size * 2.0, size * 0.8, -size * 2.5, -size * 0.2, -size * 1.55, Math.cos(t * 4) * size * 0.32);
    ctx.stroke();
  }
}

function drawFishTail(size, species, t) {
  const tailSwing = Math.sin(t * 5) * size * 0.15;
  ctx.fillStyle = species.belly;
  ctx.beginPath();
  if (species.tail === "split") {
    ctx.moveTo(-size * 1.0, 0);
    ctx.lineTo(-size * 1.95, -size * 0.72 + tailSwing);
    ctx.lineTo(-size * 1.62, -size * 0.08);
    ctx.lineTo(-size * 1.95, size * 0.72 + tailSwing);
    ctx.closePath();
  } else if (species.tail === "triangle") {
    ctx.moveTo(-size * 1.05, 0);
    ctx.lineTo(-size * 1.95, -size * 0.58 + tailSwing);
    ctx.lineTo(-size * 1.84, size * 0.58 + tailSwing);
    ctx.closePath();
  } else if (species.tail === "fan") {
    ctx.moveTo(-size * 1.15, 0);
    ctx.lineTo(-size * 2.0, -size * 0.62 + tailSwing);
    ctx.lineTo(-size * 1.78, 0);
    ctx.lineTo(-size * 2.0, size * 0.62 + tailSwing);
    ctx.closePath();
  }
  ctx.fill();
}

function drawFood(box) {
  state.food = state.food.filter((dot) => dot.life > 0 && dot.y < 0.82);
  state.food.forEach((dot) => {
    dot.y += dot.vy;
    dot.life -= 1;
    const px = box.x + box.width * (dot.x - 0.25) / 0.52;
    const py = box.y + box.height * (dot.y - 0.16) / 0.64;
    ctx.fillStyle = "rgba(244, 180, 76, 0.92)";
    ctx.beginPath();
    ctx.arc(px, py, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawTears(box) {
  state.tears = state.tears.filter((tear) => tear.life > 0 && tear.y < 0.86);
  state.tears.forEach((tear) => {
    tear.y += tear.vy;
    tear.life -= 1;
    const px = box.x + box.width * (tear.x - 0.25) / 0.52;
    const py = box.y + box.height * (tear.y - 0.16) / 0.64;
    const grad = ctx.createRadialGradient(px - tear.r * 0.4, py - tear.r * 0.5, 1, px, py, tear.r * 2.2);
    grad.addColorStop(0, "rgba(239, 255, 246, 0.95)");
    grad.addColorStop(1, "rgba(82, 218, 226, 0.18)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(px, py, tear.r * 0.62, tear.r * 1.28, 0.05, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBubbles(box, t) {
  state.bubbles = state.bubbles.filter((bubble) => bubble.life == null || bubble.life > 0);
  state.bubbles.forEach((bubble) => {
    bubble.y -= bubble.speed * (1 + (100 - state.stress) / 140);
    bubble.x += Math.sin(t * 1.5 + bubble.phase) * 0.00025;
    if (bubble.life != null) bubble.life -= 1;
    if (bubble.y < 0.24) {
      bubble.y = rand(0.73, 0.82);
      bubble.x = rand(0.34, 0.75);
    }
    const px = box.x + box.width * (bubble.x - 0.25) / 0.52;
    const py = box.y + box.height * (bubble.y - 0.16) / 0.64;
    ctx.strokeStyle = "rgba(217, 255, 236, 0.42)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px, py, bubble.r, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function drawPlankton(box, t) {
  const colors = ["rgba(255, 211, 76, 0.55)", "rgba(55, 230, 192, 0.45)", "rgba(244, 114, 208, 0.42)", "rgba(142, 231, 255, 0.45)"];
  ctx.save();
  for (let i = 0; i < 34; i += 1) {
    const x = box.x + box.width * (0.08 + ((i * 0.173 + Math.sin(t * 0.08 + i) * 0.01) % 0.84));
    const y = box.y + box.height * (0.22 + ((i * 0.097 + Math.cos(t * 0.06 + i) * 0.008) % 0.52));
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRipples(box) {
  state.ripples = state.ripples.filter((ripple) => ripple.alpha > 0.02);
  state.ripples.forEach((ripple) => {
    ripple.r += 0.006 * ripple.force;
    ripple.alpha *= 0.965;
    const px = box.x + box.width * (ripple.x - 0.25) / 0.52;
    const py = box.y + box.height * (ripple.y - 0.16) / 0.64;
    ctx.strokeStyle = `rgba(247, 239, 179, ${ripple.alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(px, py, box.width * ripple.r, box.height * ripple.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function updateMeters() {
  state.waterQuality = clamp(state.waterQuality + 0.006 - state.food.length * 0.0007, 0, 100);
  state.stress = clamp(state.stress - 0.018, 0, 100);
  state.bond = clamp(state.bond - 0.003, 0, 100);
  state.waterWave *= 0.94;
  waterMeter.value = state.waterQuality;
  bondMeter.value = state.bond;
  stressMeter.value = state.stress;
  if (state.messageTimer > 0) state.messageTimer -= 1;
  if (state.flashTimer > 0) {
    state.flashTimer -= 1;
  } else {
    actionFlash.classList.remove("is-on");
  }
  state.cursorVisible = Math.max(0, state.cursorVisible - 1);
  handCursor.classList.toggle("is-on", state.cursorVisible > 0);
  handCursor.style.left = `${25 + ((state.motionX - 0.25) / 0.52) * 52}%`;
  handCursor.style.top = `${16 + ((state.motionY - 0.16) / 0.64) * 64}%`;
  if (state.skeletonTimer > 0) {
    state.skeletonTimer -= 1;
  } else {
    clearSkeleton();
  }
}

function draw() {
  const w = canvas.width;
  const h = canvas.height;
  const t = performance.now() / 1000;
  drawBackground(w, h, t);
  drawTank(tankBox(w, h), t);
  updateMeters();
  requestAnimationFrame(draw);
}

async function startCamera() {
  cameraButton.disabled = true;
  cameraButton.textContent = "正在请求摄像头";
  trackingStatus.textContent = "请求摄像头";
  setMessage("正在请求摄像头权限，请在浏览器弹窗中点允许");
  try {
    if (!window.isSecureContext) {
      throw new Error("当前页面不是安全上下文，请使用 http://127.0.0.1:8787/ 打开");
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("这个浏览器不支持摄像头接口，请换 Chrome 或 Safari");
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
    } catch (firstError) {
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }

    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error("摄像头已授权，但视频没有开始播放")), 5000);
      video.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        resolve();
      };
    });
    await video.play();
    trackingStatus.textContent = "摄像头已开启";
    cameraButton.textContent = "摄像头运行中";
    setMessage(`摄像头已开启：${video.videoWidth}x${video.videoHeight}`);
    startMotionTracking();
    loadVisionTracking();
  } catch (error) {
    const reason = getCameraErrorMessage(error);
    trackingStatus.textContent = "摄像头未开启";
    cameraButton.textContent = "重试摄像头";
    cameraButton.disabled = false;
    setMessage(reason);
  }
}

function getCameraErrorMessage(error) {
  const name = error?.name ?? "";
  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "摄像头被浏览器拒绝：请在地址栏摄像头图标里改为允许";
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "没有找到摄像头设备：请检查系统摄像头是否可用";
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return "摄像头被其他软件占用：请关闭会议软件后重试";
  }
  if (name === "OverconstrainedError" || name === "ConstraintNotSatisfiedError") {
    return "摄像头参数不兼容：已尝试普通模式，请再点一次重试";
  }
  if (name === "SecurityError") {
    return "浏览器安全设置阻止摄像头：请用 Chrome/Safari 打开 127.0.0.1 地址";
  }
  return error?.message || "摄像头没有启动，请检查浏览器权限后重试";
}

function startMotionTracking() {
  const scan = () => {
    if (video.readyState >= 2) {
      motionCtx.save();
      motionCtx.scale(-1, 1);
      motionCtx.drawImage(video, -motionCanvas.width, 0, motionCanvas.width, motionCanvas.height);
      motionCtx.restore();
      const frame = motionCtx.getImageData(0, 0, motionCanvas.width, motionCanvas.height);
      const data = frame.data;
      let diff = 0;
      let mx = 0;
      let my = 0;
      let weight = 0;
      if (state.lastMotion) {
        for (let y = 0; y < motionCanvas.height; y += 4) {
          for (let x = 0; x < motionCanvas.width; x += 4) {
            const i = (y * motionCanvas.width + x) * 4;
            const d =
              Math.abs(data[i] - state.lastMotion[i]) +
              Math.abs(data[i + 1] - state.lastMotion[i + 1]) +
              Math.abs(data[i + 2] - state.lastMotion[i + 2]);
            if (d > 34) {
              diff += d;
              mx += x * d;
              my += y * d;
              weight += d;
            }
          }
        }
        state.motionEnergy = diff / 76000;
        if (weight > 0) {
          state.lastMotionX = state.motionX;
          state.motionX = clamp(0.25 + (mx / weight) * 0.52 / motionCanvas.width, 0.28, 0.76);
          state.motionY = clamp(0.18 + (my / weight) * 0.62 / motionCanvas.height, 0.22, 0.82);
          state.cursorVisible = 18;
        }
        if (state.motionEnergy > 0.42) {
          if (state.messageTimer <= 0) {
            gestureFeed.textContent = `检测到手部动作：捏拳可以加入生物 (${state.motionEnergy.toFixed(1)})`;
          }
        }
      }
      state.lastMotion = new Uint8ClampedArray(data);
    }
    state.handCooldown -= 1;
    state.feedCooldown -= 1;
    requestAnimationFrame(scan);
  };
  scan();
}

function clearSkeleton() {
  skeletonCtx.clearRect(0, 0, skeletonCanvas.width, skeletonCanvas.height);
}

function drawLandmarkPoint(point, color = "rgba(255, 237, 150, 0.38)", radius = 1.4) {
  const x = (1 - point.x) * skeletonCanvas.width;
  const y = point.y * skeletonCanvas.height;
  skeletonCtx.fillStyle = color;
  skeletonCtx.beginPath();
  skeletonCtx.arc(x, y, radius, 0, Math.PI * 2);
  skeletonCtx.fill();
}

function drawLandmarkLine(a, b, color = "rgba(111, 239, 226, 0.84)", width = 2) {
  skeletonCtx.strokeStyle = color;
  skeletonCtx.lineWidth = width;
  skeletonCtx.beginPath();
  skeletonCtx.moveTo((1 - a.x) * skeletonCanvas.width, a.y * skeletonCanvas.height);
  skeletonCtx.lineTo((1 - b.x) * skeletonCanvas.width, b.y * skeletonCanvas.height);
  skeletonCtx.stroke();
}

function drawHandSkeleton(hand, open) {
  clearSkeleton();
  state.skeletonTimer = 10;
  skeletonCtx.save();
  skeletonCtx.lineCap = "round";
  skeletonCtx.lineJoin = "round";
  handConnections.forEach(([a, b]) => drawLandmarkLine(hand[a], hand[b], open ? "rgba(111, 239, 226, 0.28)" : "rgba(255, 194, 91, 0.36)", 1.4));
  hand.forEach((point, index) => {
    const isTip = [4, 8, 12, 16, 20].includes(index);
    drawLandmarkPoint(point, isTip ? "rgba(255, 236, 148, 0.42)" : "rgba(190, 255, 241, 0.32)", isTip ? 1.6 : 1.1);
  });
  skeletonCtx.restore();
}

function drawMouthSkeleton(landmarks, mouthOpen) {
  clearSkeleton();
  state.skeletonTimer = 8;
  skeletonCtx.save();
  skeletonCtx.lineCap = "round";
  skeletonCtx.lineJoin = "round";
  skeletonCtx.strokeStyle = mouthOpen > 0.42 ? "rgba(255, 188, 92, 0.42)" : "rgba(245, 232, 176, 0.24)";
  skeletonCtx.lineWidth = mouthOpen > 0.42 ? 1.8 : 1.2;
  skeletonCtx.beginPath();
  mouthLandmarks.forEach((index, order) => {
    const point = landmarks[index];
    const x = (1 - point.x) * skeletonCanvas.width;
    const y = point.y * skeletonCanvas.height;
    if (order === 0) skeletonCtx.moveTo(x, y);
    else skeletonCtx.lineTo(x, y);
  });
  skeletonCtx.closePath();
  skeletonCtx.stroke();
  [13, 14, 78, 308].forEach((index) => drawLandmarkPoint(landmarks[index], "rgba(255, 236, 148, 0.32)", 1.2));
  skeletonCtx.restore();
}

function drawEyeSkeleton(landmarks, eyesClosed) {
  clearSkeleton();
  state.skeletonTimer = 8;
  skeletonCtx.save();
  skeletonCtx.lineCap = "round";
  skeletonCtx.lineJoin = "round";
  skeletonCtx.strokeStyle = eyesClosed ? "rgba(120, 232, 255, 0.46)" : "rgba(190, 255, 241, 0.24)";
  skeletonCtx.lineWidth = eyesClosed ? 1.8 : 1.1;
  [leftEyeLandmarks, rightEyeLandmarks].forEach((eye) => {
    skeletonCtx.beginPath();
    eye.forEach((index, order) => {
      const point = landmarks[index];
      const x = (1 - point.x) * skeletonCanvas.width;
      const y = point.y * skeletonCanvas.height;
      if (order === 0) skeletonCtx.moveTo(x, y);
      else skeletonCtx.lineTo(x, y);
    });
    skeletonCtx.closePath();
    skeletonCtx.stroke();
    eye.forEach((index) => drawLandmarkPoint(landmarks[index], eyesClosed ? "rgba(255, 246, 168, 0.38)" : "rgba(190, 255, 241, 0.22)", 1.1));
  });
  skeletonCtx.restore();
}

function landmarkDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function eyeAspectRatio(landmarks, points) {
  const [outer, topA, topB, inner, bottomA, bottomB] = points.map((index) => landmarks[index]);
  const vertical = landmarkDistance(topA, bottomA) + landmarkDistance(topB, bottomB);
  const horizontal = landmarkDistance(outer, inner);
  return horizontal > 0 ? vertical / (2 * horizontal) : 1;
}

async function loadVisionTracking() {
  try {
    const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18");
    const resolver = await vision.FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm",
    );
    const landmarker = await vision.HandLandmarker.createFromOptions(resolver, {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numHands: 1,
    });
    trackingStatus.textContent = "手势识别中";
    detectHands(landmarker);

    try {
      const faceLandmarker = await vision.FaceLandmarker.createFromOptions(resolver, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
      });
      trackingStatus.textContent = "手势与表情识别中";
      detectFace(faceLandmarker);
    } catch (error) {
      trackingStatus.textContent = "手势识别中";
    }
  } catch (error) {
    trackingStatus.textContent = "动作识别模式";
    setMessage("手势模型未加载，已切换为摄像头动作识别和演示按钮");
  }
}

function detectHands(landmarker) {
  const tick = () => {
    if (video.readyState >= 2) {
      const result = landmarker.detectForVideo(video, performance.now());
      const hand = result.landmarks?.[0];
      if (hand) {
        const tips = [8, 12, 16, 20].map((index) => hand[index]);
        const bases = [5, 9, 13, 17].map((index) => hand[index]);
        const palm = hand[9];
        const wrist = hand[0];
        const distances = tips.map((tip) => Math.hypot(tip.x - wrist.x, tip.y - wrist.y));
        const baseDistances = bases.map((base) => Math.hypot(base.x - wrist.x, base.y - wrist.y));
        const palmDistances = tips.map((tip) => Math.hypot(tip.x - palm.x, tip.y - palm.y));
        const curled = distances.filter((distance, index) => distance < baseDistances[index] * 1.62).length;
        const compact = palmDistances.filter((distance) => distance < 0.18).length;
        const fist = curled >= 3 || compact >= 3;
        const open = !fist;
        const palmX = 1 - hand[9].x;
        const palmY = hand[9].y;
        state.lastMotionX = state.motionX;
        const handPoint = handToTankPoint(palmX, palmY);
        state.motionX = handPoint.x;
        state.motionY = handPoint.y;
        const sweep = clamp((state.motionX - state.lastMotionX) * 42, -4.5, 4.5);
        state.cursorVisible = 24;
        if (state.messageTimer <= 0) {
          gestureFeed.textContent = fist ? "识别到捏拳：正在加入新生物" : "识别到手掌：捏拳可以加入生物";
        }

        state.fistHold = fist ? state.fistHold + 1 : 0;
        if (fist && (state.handLastOpen || state.fistHold > 18) && state.handCooldown <= 0) {
          drawHandSkeleton(hand, open);
          addCreature(state.motionX, state.motionY);
          state.handCooldown = 58;
          state.fistHold = 0;
        }
        if (open && !state.handLastOpen && state.handCooldown <= 0) {
          addRipple(state.motionX, state.motionY, 1.2);
          state.handCooldown = 34;
        }
        state.handLastOpen = open;
      } else if (state.faceCooldown <= 0) {
        clearSkeleton();
      }
    }
    requestAnimationFrame(tick);
  };
  tick();
}

function detectFace(faceLandmarker) {
  const tick = () => {
    if (video.readyState >= 2) {
      const result = faceLandmarker.detectForVideo(video, performance.now());
      const categories = result.faceBlendshapes?.[0]?.categories ?? [];
      const jawOpen = categories.find((item) => item.categoryName === "jawOpen")?.score ?? 0;
      const mouthFunnel = categories.find((item) => item.categoryName === "mouthFunnel")?.score ?? 0;
      const eyeBlinkLeft = categories.find((item) => item.categoryName === "eyeBlinkLeft")?.score ?? 0;
      const eyeBlinkRight = categories.find((item) => item.categoryName === "eyeBlinkRight")?.score ?? 0;
      const mouthOpen = jawOpen + mouthFunnel * 0.45;
      const face = result.faceLandmarks?.[0];
      let eyesClosed = eyeBlinkLeft > 0.42 || eyeBlinkRight > 0.42;
      if (face) {
        const leftEar = eyeAspectRatio(face, [33, 160, 158, 133, 153, 144]);
        const rightEar = eyeAspectRatio(face, [362, 385, 387, 263, 373, 380]);
        eyesClosed = eyesClosed || (leftEar + rightEar) / 2 < 0.2 || leftEar < 0.17 || rightEar < 0.17;
        if (mouthOpen > 0.42) drawMouthSkeleton(face, mouthOpen);
        if (eyesClosed) drawEyeSkeleton(face, eyesClosed);
        state.faceCooldown = 8;
        if (state.messageTimer <= 0) {
          gestureFeed.textContent = eyesClosed ? "识别到眨眼：准备注入清水" : "识别到脸部：张嘴投喂，眨眼注水";
        }
      }
      if (eyesClosed && !state.blinkLastClosed && state.blinkCooldown <= 0) {
        addTearWater(state.motionX || rand(0.43, 0.62));
        state.blinkCooldown = 90;
      }
      state.blinkLastClosed = eyesClosed;
      if (mouthOpen > 0.42 && state.feedCooldown <= 0) {
        addFood(state.motionX || rand(0.44, 0.66));
        state.feedCooldown = 120;
      }
    }
    state.faceCooldown -= 1;
    state.feedCooldown -= 1;
    state.blinkCooldown -= 1;
    requestAnimationFrame(tick);
  };
  tick();
}

document.querySelectorAll(".demo-panel button").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "fist") addCreature(rand(0.39, 0.66), rand(0.35, 0.68));
    if (action === "feed") addFood(rand(0.44, 0.66));
    if (action === "blink") addTearWater(rand(0.44, 0.62));
  });
});

window.addEventListener("keydown", (event) => {
  if (event.key === "1") addCreature(rand(0.39, 0.66), rand(0.35, 0.68));
  if (event.key === "2") addFood(rand(0.44, 0.66));
  if (event.key === "3") addTearWater(rand(0.44, 0.62));
});

cameraButton.addEventListener("click", startCamera);

seedScene();
draw();
