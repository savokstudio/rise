const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let w = 0;
let h = 0;
let gateY = 0;

// ----------------------------
// RESIZE + GATE POSITION
// ----------------------------
function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;

  gateY = Math.floor(h * 0.28); // upper part of screen
}
resize();
window.addEventListener("resize", () => {
  resize();
  resetOrb();
});

// ----------------------------
// ORB (SINGLE BALL)
// ----------------------------
const ORB_RADIUS = 12;

let orb = {
  y: 0,
  x: 0,
  baseSpeed: 3,   // strong enough to feel evolution
  justScored: false
};

function assignOrbX() {
  orb.x = Math.floor(w / 2);
}
assignOrbX();

function resetOrb() {
  orb.y = h - 80;
  orb.justScored = false;
  slowTimer = 0;
}

// ----------------------------
// GAME STATE
// ----------------------------
let runScore = 0;
let bestScore = 0;

let slowTimer = 0;
const SLOW_DURATION = 14;
const SLOW_FACTOR = 0.4;

const BAND_HEIGHT = 80;
const PERFECT_RANGE = 10;
const GREAT_RANGE = 25;
const OK_RANGE = 45;

let flashTimer = 0;
let flashColor = null;

let gatePulse = 0;
let gatePulseActive = false;

let bgColor = "#05060a";
let orbColor = "#B7E3C0";

const bestDisplay = document.getElementById("bestDisplay");
const lastDisplay = document.getElementById("lastDisplay");

// ----------------------------
// SPEED EVOLUTION (VISIBLE)
// ----------------------------
let SPEED_MULTIPLIER = 1;

function updateSpeedMultiplier() {
  if (runScore >= 20000) SPEED_MULTIPLIER = 2.0;
  else if (runScore >= 10000) SPEED_MULTIPLIER = 1.8;
  else if (runScore >= 5000) SPEED_MULTIPLIER = 1.6;
  else if (runScore >= 3000) SPEED_MULTIPLIER = 1.45;
  else if (runScore >= 1500) SPEED_MULTIPLIER = 1.32;
  else if (runScore >= 1000) SPEED_MULTIPLIER = 1.22;
  else if (runScore >= 500) SPEED_MULTIPLIER = 1.12;
  else SPEED_MULTIPLIER = 1;
}

// ----------------------------
// ORB COLOR EVOLUTION (VISIBLE)
// ----------------------------
function updateOrbColor() {
  if (runScore >= 20000) orbColor = "#3F7F63";
  else if (runScore >= 10000) orbColor = "#4F8F6C";
  else if (runScore >= 5000) orbColor = "#5FA17F";
  else if (runScore >= 3000) orbColor = "#6EB08D";
  else if (runScore >= 1500) orbColor = "#7FBE9A";
  else if (runScore >= 1000) orbColor = "#8FCCA7";
  else if (runScore >= 500) orbColor = "#A0D9B8";
  else orbColor = "#B7E3C0";
}

// ----------------------------
// TAP HANDLER
// ----------------------------
function scoreOrb() {
  if (orb.justScored) return 0;

  const diff = orb.y - gateY;
  const absDiff = diff < 0 ? -diff : diff;

  if (absDiff <= PERFECT_RANGE) {
    orb.justScored = true;
    return 100;
  }
  if (absDiff <= GREAT_RANGE) {
    orb.justScored = true;
    return 60;
  }
  if (absDiff <= OK_RANGE) {
    orb.justScored = true;
    return 30;
  }

  return 0;
}

function handleTap() {
  slowTimer = SLOW_DURATION;

  let gained = scoreOrb();
  let perfectHit = gained === 100;

  if (gained > 0) {
    runScore += gained;
    if (runScore > bestScore) bestScore = runScore;

    lastDisplay.style.transform =
      gained >= 60
        ? "translateX(-50%) scale(1.14)"
        : "translateX(-50%) scale(1.08)";

    flashColor = perfectHit ? "white" : "#B7E3C0";
    flashTimer = 10;

    gatePulseActive = true;
    gatePulse = 0;

    updateUI();
  } else {
    // MISCLICK → reset run
    runScore = 0;
    updateUI();

    flashColor = "#333";
    flashTimer = 6;
    lastDisplay.style.transform = "translateX(-50%) scale(1)";
  }
}

window.addEventListener("mousedown", handleTap);
window.addEventListener(
  "touchstart",
  (e) => {
    e.preventDefault();
    handleTap();
  },
  { passive: false }
);

// ----------------------------
// UI + BACKGROUND
// ----------------------------
function updateUI() {
  bestDisplay.textContent = "Best: " + bestScore;
  lastDisplay.textContent = runScore;
}

function updateBackground() {
  if (runScore >= 50000) bgColor = "#0b0d11";
  else if (runScore >= 20000) bgColor = "#0a1110";
  else if (runScore >= 10000) bgColor = "#07090d";
  else bgColor = "#05060a";
}

// ----------------------------
// UPDATE LOOP
// ----------------------------
function moveOrb() {
  let speed = orb.baseSpeed * SPEED_MULTIPLIER;
  if (slowTimer > 0) speed = speed * SLOW_FACTOR;

  orb.y = orb.y - speed;

  if (orb.y < -40) {
    orb.y = h + 40;
    orb.justScored = false;
  }

  const diff = orb.y - gateY;
  const absDiff = diff < 0 ? -diff : diff;

  if (absDiff > OK_RANGE + 50) {
    orb.justScored = false;
  }
}

function update() {
  // UPDATE SPEED + COLOR BEFORE MOVEMENT
  updateSpeedMultiplier();
  updateOrbColor();
  updateBackground();

  if (slowTimer > 0) slowTimer--;

  moveOrb();

  if (flashTimer > 0) {
    flashTimer--;
    if (flashTimer === 0) {
      flashColor = null;
      lastDisplay.style.transform = "translateX(-50%) scale(1)";
    }
  }

  if (gatePulseActive) {
    gatePulse++;
    if (gatePulse > 8) gatePulseActive = false;
  }

  draw();
  requestAnimationFrame(update);
}

// ----------------------------
// DRAW
// ----------------------------
function draw() {
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  // soft bloom fade
  let bandAlpha = 0.12;
  if (gatePulseActive) {
    const bloom = 0.12 - gatePulse * 0.015;
    if (bloom > 0) bandAlpha = 0.12 + bloom;
  }

  ctx.beginPath();
  ctx.rect(0, gateY - BAND_HEIGHT / 2, w, BAND_HEIGHT);
  ctx.fillStyle = "rgba(255,255,255," + bandAlpha + ")";
  ctx.fill();

  ctx.beginPath();
  ctx.rect(0, gateY - 2, w, 4);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  ctx.fill();

  drawOrb();
}

function drawOrb() {
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, ORB_RADIUS, 0, Math.PI * 2);

  if (flashColor && flashTimer > 0) {
    ctx.fillStyle = flashColor;
  } else {
    ctx.fillStyle = orbColor;
  }

  ctx.fill();
}

update();