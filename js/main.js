const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const timerEl = document.getElementById("timer");
const levelEl = document.getElementById("level");
const statusEl = document.getElementById("status");
const startBtn = document.getElementById("start-btn");
const pauseBtn = document.getElementById("pause-btn");
const resetBtn = document.getElementById("reset-btn");
const exitBtn = document.getElementById("exit-btn");
const routeBtns = document.querySelectorAll(".route-btn");

const ROUTES = {
  top: { label: "Top Wing", targetY: 110, color: "#38bdf8" },
  center: { label: "Center", targetY: canvas.height / 2, color: "#34d399" },
  bottom: { label: "Bottom Wing", targetY: canvas.height - 110, color: "#fbbf24" },
};

const BEST_SCORE_KEY = "rugbyRouteBestScore";
const LEVEL_TIME_SECONDS = 30;

function readBestScore() {
  try {
    return Number(localStorage.getItem(BEST_SCORE_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Ignore storage errors (e.g., restricted file:// contexts)
  }
}

const gameState = {
  isRunning: false,
  isPaused: false,
  isGameOver: false,
  isWon: false,
  isTimeUp: false,
  score: 0,
  bestScore: readBestScore(),
  timeLeft: LEVEL_TIME_SECONDS,
  level: 1,
  selectedRoute: "center",
  autoRun: false,
  step1Cleared: false,
  lastTime: 0,
  animationId: null,
};

function updateControlButtons() {
  if (gameState.isRunning && !gameState.isPaused) {
    startBtn.textContent = "Playing...";
    startBtn.disabled = true;
    pauseBtn.textContent = "Pause";
    pauseBtn.disabled = false;
  } else if (gameState.isRunning && gameState.isPaused) {
    startBtn.textContent = "Resume";
    startBtn.disabled = false;
    pauseBtn.textContent = "Resume";
    pauseBtn.disabled = false;
  } else if (gameState.isWon && gameState.level < 5) {
    startBtn.textContent = `Next Level (${gameState.level + 1})`;
    startBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    pauseBtn.disabled = true;
  } else if (gameState.isGameOver || gameState.isWon || gameState.isTimeUp) {
    startBtn.textContent = "Play Again";
    startBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    pauseBtn.disabled = true;
  } else {
    startBtn.textContent = "Start Game";
    startBtn.disabled = false;
    pauseBtn.textContent = "Pause";
    pauseBtn.disabled = true;
  }
}

function setStatus(text, variant = "ready") {
  statusEl.textContent = text;
  statusEl.className = `hud-value status-${variant}`;
}

function addScore(points) {
  gameState.score += points;
  scoreEl.textContent = gameState.score;
  if (gameState.score > gameState.bestScore) {
    gameState.bestScore = gameState.score;
    saveBestScore(gameState.bestScore);
  }
}

const player = {
  x: 130,
  y: canvas.height / 2,
  radius: 16,
  speed: 240,
  color: "#2563eb",
};

function resetPlayer() {
  player.x = 130;
  player.y = canvas.height / 2;
}

let defenders = [];

function createDefenders(level = 1) {
  if (level === 5) {
    defenders = [
      // Wave 1: fast vertical gatekeepers
      { x: 230, y: 130, radius: 16, color: "#dc2626", vx: 0, vy: 160 },
      { x: 230, y: 410, radius: 16, color: "#dc2626", vx: 0, vy: -160 },
      // Wave 2: diagonal sweepers + center anchor
      { x: 355, y: 180, radius: 16, color: "#dc2626", vx: 80, vy: 145 },
      { x: 355, y: 270, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 355, y: 360, radius: 16, color: "#dc2626", vx: -80, vy: -145 },
      // Wave 3: tight corridor blockers
      { x: 490, y: 95, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 490, y: 215, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 490, y: 325, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 490, y: 445, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      // Wave 4: high-speed midfield interceptors
      { x: 635, y: 150, radius: 16, color: "#dc2626", vx: -95, vy: 175 },
      { x: 635, y: 390, radius: 16, color: "#dc2626", vx: 95, vy: -175 },
      // Wave 5: try-line defense
      { x: 760, y: 130, radius: 16, color: "#dc2626", vx: 0, vy: 130 },
      { x: 760, y: 270, radius: 16, color: "#dc2626", vx: 0, vy: -185 },
      { x: 760, y: 410, radius: 16, color: "#dc2626", vx: 0, vy: 130 },
    ];
    return;
  }

  if (level === 4) {
    defenders = [
      // Narrow entry gate
      { x: 240, y: 150, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 240, y: 390, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 240, y: 270, radius: 16, color: "#dc2626", vx: 0, vy: 155 },
      // Midfield narrow corridor blockers
      { x: 410, y: 95, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 410, y: 215, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 410, y: 325, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 410, y: 445, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      // Timing-based sweeping gatekeepers
      { x: 560, y: 160, radius: 16, color: "#dc2626", vx: 70, vy: 165 },
      { x: 560, y: 380, radius: 16, color: "#dc2626", vx: -70, vy: -165 },
      // Final try-line wall with narrow gaps
      { x: 730, y: 120, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 730, y: 270, radius: 16, color: "#dc2626", vx: 0, vy: 175 },
      { x: 730, y: 420, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
    ];
    return;
  }

  if (level === 3) {
    defenders = [
      { x: 250, y: 120, radius: 16, color: "#dc2626", vx: 0, vy: 120 },
      { x: 250, y: 270, radius: 16, color: "#dc2626", vx: 65, vy: 0 },
      { x: 250, y: 420, radius: 16, color: "#dc2626", vx: 0, vy: -120 },
      { x: 380, y: 185, radius: 16, color: "#dc2626", vx: -75, vy: -135 },
      { x: 380, y: 355, radius: 16, color: "#dc2626", vx: 75, vy: 135 },
      { x: 510, y: 110, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 510, y: 270, radius: 16, color: "#dc2626", vx: 0, vy: 150 },
      { x: 510, y: 430, radius: 16, color: "#dc2626", vx: 0, vy: 0 },
      { x: 640, y: 190, radius: 16, color: "#dc2626", vx: -85, vy: 140 },
      { x: 640, y: 350, radius: 16, color: "#dc2626", vx: 85, vy: -140 },
      { x: 760, y: 150, radius: 16, color: "#dc2626", vx: 0, vy: 90 },
      { x: 760, y: 390, radius: 16, color: "#dc2626", vx: 0, vy: -90 },
    ];
    return;
  }

  if (level === 2) {
    defenders = [
      { x: 280, y: 140, radius: 16, color: "#dc2626", vy: 95 },
      { x: 280, y: 270, radius: 16, color: "#dc2626", vy: 0 },
      { x: 280, y: 400, radius: 16, color: "#dc2626", vy: -95 },
      { x: 450, y: 195, radius: 16, color: "#dc2626", vy: 115 },
      { x: 450, y: 345, radius: 16, color: "#dc2626", vy: -115 },
      { x: 610, y: 110, radius: 16, color: "#dc2626", vy: 0 },
      { x: 610, y: 270, radius: 16, color: "#dc2626", vy: 130 },
      { x: 610, y: 430, radius: 16, color: "#dc2626", vy: 0 },
      { x: 750, y: 270, radius: 16, color: "#dc2626", vy: -140 },
    ];
    return;
  }

  defenders = [
    { x: 310, y: 185, radius: 16, color: "#dc2626", vy: 0 },
    { x: 310, y: 355, radius: 16, color: "#dc2626", vy: 0 },
    { x: 520, y: 120, radius: 16, color: "#dc2626", vy: 80 },
    { x: 520, y: 270, radius: 16, color: "#dc2626", vy: 0 },
    { x: 690, y: 210, radius: 16, color: "#dc2626", vy: -80 },
    { x: 690, y: 390, radius: 16, color: "#dc2626", vy: 0 },
  ];
}

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
}

const fieldCache = document.createElement("canvas");
fieldCache.width = canvas.width;
fieldCache.height = canvas.height;
let isFieldCached = false;

function drawField() {
  if (!isFieldCached) {
    const fctx = fieldCache.getContext("2d");
    const padX = 24;
    const padY = 20;
    const fieldW = canvas.width - padX * 2;
    const fieldH = canvas.height - padY * 2;
    const left = padX;
    const right = padX + fieldW;
    const top = padY;
    const bottom = padY + fieldH;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const inGoalW = fieldW * 0.08;
    const leftTryX = left + inGoalW;
    const rightTryX = right - inGoalW;
    const playW = rightTryX - leftTryX;

    fctx.save();
    fctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    fctx.fillRect(left, top, inGoalW, fieldH);
    fctx.fillRect(rightTryX, top, inGoalW, fieldH);

    fctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
    fctx.lineWidth = 3;
    fctx.strokeRect(left, top, fieldW, fieldH);

    fctx.beginPath();
    fctx.moveTo(leftTryX, top);
    fctx.lineTo(leftTryX, bottom);
    fctx.moveTo(rightTryX, top);
    fctx.lineTo(rightTryX, bottom);
    fctx.stroke();

    fctx.lineWidth = 2.5;
    fctx.beginPath();
    fctx.moveTo(centerX, top);
    fctx.lineTo(centerX, bottom);
    fctx.stroke();

    fctx.fillStyle = "#ffffff";
    fctx.beginPath();
    fctx.arc(centerX, centerY, 5, 0, Math.PI * 2);
    fctx.fill();

    const line22Offset = playW * 0.22;
    fctx.lineWidth = 2;
    fctx.beginPath();
    fctx.moveTo(leftTryX + line22Offset, top);
    fctx.lineTo(leftTryX + line22Offset, bottom);
    fctx.moveTo(rightTryX - line22Offset, top);
    fctx.lineTo(rightTryX - line22Offset, bottom);
    fctx.stroke();

    const line10Offset = playW * 0.1;
    fctx.save();
    fctx.setLineDash([8, 8]);
    fctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    fctx.beginPath();
    fctx.moveTo(centerX - line10Offset, top);
    fctx.lineTo(centerX - line10Offset, bottom);
    fctx.moveTo(centerX + line10Offset, top);
    fctx.lineTo(centerX + line10Offset, bottom);
    fctx.stroke();
    fctx.restore();

    const mark5YTop = top + fieldH * 0.08;
    const mark5YBot = bottom - fieldH * 0.08;
    const mark15YTop = top + fieldH * 0.22;
    const mark15YBot = bottom - fieldH * 0.22;

    fctx.save();
    fctx.setLineDash([6, 10]);
    fctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    fctx.lineWidth = 1.5;
    fctx.beginPath();
    fctx.moveTo(leftTryX, mark5YTop);
    fctx.lineTo(rightTryX, mark5YTop);
    fctx.moveTo(leftTryX, mark5YBot);
    fctx.lineTo(rightTryX, mark5YBot);
    fctx.moveTo(leftTryX, mark15YTop);
    fctx.lineTo(rightTryX, mark15YTop);
    fctx.moveTo(leftTryX, mark15YBot);
    fctx.lineTo(rightTryX, mark15YBot);
    fctx.stroke();
    fctx.restore();

    const postHalfSpan = 26;
    fctx.strokeStyle = "#facc15";
    fctx.lineWidth = 3;
    fctx.beginPath();
    fctx.moveTo(leftTryX, centerY - postHalfSpan);
    fctx.lineTo(leftTryX - 6, centerY - postHalfSpan);
    fctx.moveTo(leftTryX, centerY + postHalfSpan);
    fctx.lineTo(leftTryX - 6, centerY + postHalfSpan);
    fctx.moveTo(leftTryX - 3, centerY - postHalfSpan);
    fctx.lineTo(leftTryX - 3, centerY + postHalfSpan);
    fctx.moveTo(rightTryX, centerY - postHalfSpan);
    fctx.lineTo(rightTryX + 6, centerY - postHalfSpan);
    fctx.moveTo(rightTryX, centerY + postHalfSpan);
    fctx.lineTo(rightTryX + 6, centerY + postHalfSpan);
    fctx.moveTo(rightTryX + 3, centerY - postHalfSpan);
    fctx.lineTo(rightTryX + 3, centerY + postHalfSpan);
    fctx.stroke();

    fctx.restore();
    isFieldCached = true;
  }

  ctx.drawImage(fieldCache, 0, 0);
}

function drawOverlayText(title, subtitle) {
  ctx.save();
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 18);

  if (subtitle) {
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillStyle = "#e5e7eb";
    ctx.fillText(subtitle, canvas.width / 2, canvas.height / 2 + 22);
  }
  ctx.restore();
}

const keys = {};

window.addEventListener("keydown", (e) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Tab"].includes(e.key)) {
    e.preventDefault();
  }
  const lowerKey = e.key.toLowerCase();

  if (!e.repeat) {
    if ((e.key === " " || e.key === "Enter") && (!gameState.isRunning || gameState.isPaused)) {
      startGame();
      return;
    }
    if ((lowerKey === "p" || e.key === "Escape") && gameState.isRunning) {
      togglePause();
      return;
    }
    if ((e.key === "Enter" || e.key === "Tab") && gameState.isRunning && !gameState.isPaused) {
      gameState.autoRun = true;
    }
    if (e.key === "1") selectRoute("top");
    if (e.key === "2") selectRoute("center");
    if (e.key === "3") selectRoute("bottom");
    if (lowerKey === "r") {
      resetGame();
      return;
    }
  }

  if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(lowerKey)) {
    gameState.autoRun = false;
  }
  keys[lowerKey] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
  for (const key in keys) {
    keys[key] = false;
  }
});

function getGoalAreas() {
  const padX = 24;
  const padY = 20;
  const fieldW = canvas.width - padX * 2;
  const fieldH = canvas.height - padY * 2;
  const inGoalW = fieldW * 0.08;
  const goalX = canvas.width - padX - inGoalW;

  if (gameState.level === 4 || gameState.level === 5) {
    const zoneH = 135;
    return [
      { x: goalX, y: padY, width: inGoalW, height: zoneH, label: "TARGET A", requiredRoute: "top" },
      { x: goalX, y: padY + (fieldH - zoneH) / 2, width: inGoalW, height: zoneH, label: "TARGET B", requiredRoute: "center" },
      { x: goalX, y: padY + fieldH - zoneH, width: inGoalW, height: zoneH, label: "TARGET C", requiredRoute: "bottom" },
    ];
  }

  if (gameState.level === 2) {
    const zoneH = 165;
    return [
      { x: goalX, y: padY, width: inGoalW, height: zoneH, label: "TARGET A", requiredRoute: "top" },
      { x: goalX, y: padY + fieldH - zoneH, width: inGoalW, height: zoneH, label: "TARGET B", requiredRoute: "bottom" },
    ];
  }

  return [{ x: goalX, y: padY, width: inGoalW, height: fieldH, label: "TRY ZONE", requiredRoute: null }];
}

function checkGoalReached() {
  const goals = getGoalAreas();
  for (const goal of goals) {
    const inGoal =
      player.x + player.radius >= goal.x &&
      player.y >= goal.y &&
      player.y <= goal.y + goal.height;
    if (!inGoal) continue;
    if (goal.requiredRoute && goal.requiredRoute !== gameState.selectedRoute) {
      setStatus("Wrong Target! Match Route", "danger");
      return false;
    }
    return true;
  }
  return false;
}

function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);

  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

function validateSelectedRoute() {
  const route = ROUTES[gameState.selectedRoute];
  if (!route) {
    return { isValid: false, isSafe: false, isAccurate: false, blockedBy: 0, reason: "Invalid Route" };
  }

  // Accuracy check: in Level 2, route must match one of the dual targets
  const goals = getGoalAreas();
  const isAccurate = goals.some(
    (g) => !g.requiredRoute || g.requiredRoute === gameState.selectedRoute
  );

  const tryLineX = canvas.width - 24 - (canvas.width - 48) * 0.08;
  const bendX = Math.min(player.x + 120, tryLineX - 40);

  let blockedBy = 0;
  for (const defender of defenders) {
    // Extra safety margin for moving defenders
    const safetyMargin = defender.vy ? 10 : 2;
    const clearance = player.radius + defender.radius + safetyMargin;
    const d1 = pointToSegmentDistance(defender.x, defender.y, player.x, player.y, bendX, route.targetY);
    const d2 = pointToSegmentDistance(defender.x, defender.y, bendX, route.targetY, tryLineX, route.targetY);
    if (d1 < clearance || d2 < clearance) {
      blockedBy += 1;
    }
  }

  const isSafe = blockedBy === 0;
  const isValid = isSafe && isAccurate;
  let reason = "Route: Safe & Accurate";
  if (!isAccurate) {
    reason = "Route: Pick Top or Bottom";
  } else if (!isSafe) {
    reason = `Route: Blocked (${blockedBy})`;
  }

  return { isValid, isSafe, isAccurate, blockedBy, reason };
}

function checkDefenderCollisions() {
  for (const defender of defenders) {
    const dist = Math.hypot(player.x - defender.x, player.y - defender.y);
    if (dist < player.radius + defender.radius) {
      return true;
    }
  }
  return false;
}

function updateDefenders(deltaTime) {
  const minX = 200;
  const maxX = canvas.width - 120;

  for (const defender of defenders) {
    if (defender.vx) {
      defender.x += defender.vx * deltaTime;
      if (defender.x <= minX) {
        defender.x = minX;
        defender.vx = Math.abs(defender.vx);
      } else if (defender.x >= maxX) {
        defender.x = maxX;
        defender.vx = -Math.abs(defender.vx);
      }
    }

    if (defender.vy) {
      defender.y += defender.vy * deltaTime;
      const minY = 20 + defender.radius;
      const maxY = canvas.height - 20 - defender.radius;
      if (defender.y <= minY) {
        defender.y = minY;
        defender.vy = Math.abs(defender.vy);
      } else if (defender.y >= maxY) {
        defender.y = maxY;
        defender.vy = -Math.abs(defender.vy);
      }
    }
  }
}

function update(deltaTime) {
  gameState.timeLeft = Math.max(0, gameState.timeLeft - deltaTime);
  timerEl.textContent = Math.ceil(gameState.timeLeft);

  if (gameState.timeLeft <= 0) {
    gameState.isRunning = false;
    gameState.isTimeUp = true;
    setStatus("Time's Up", "danger");
    updateControlButtons();
    return;
  }

  let dx = 0;
  let dy = 0;

  if (keys["arrowup"] || keys["w"]) dy -= 1;
  if (keys["arrowdown"] || keys["s"]) dy += 1;
  if (keys["arrowleft"] || keys["a"]) dx -= 1;
  if (keys["arrowright"] || keys["d"]) dx += 1;

  if (dx !== 0 || dy !== 0) {
    gameState.autoRun = false;
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }
  } else if (gameState.autoRun || keys["enter"] || keys["tab"]) {
    const route = ROUTES[gameState.selectedRoute];
    if (route) {
      const tryLineX = canvas.width - 24 - (canvas.width - 48) * 0.08;
      const targetX = tryLineX + player.radius;
      const step1X = 430;
      const waypointX = player.x < step1X ? step1X : targetX;
      const waypointY = route.targetY;
      const toX = waypointX - player.x;
      const toY = waypointY - player.y;
      const dist = Math.hypot(toX, toY);

      if (dist > 2) {
        dx = toX / dist;
        dy = toY / dist;
      } else {
        player.x = waypointX;
        player.y = waypointY;
      }
    }
  }

  player.x += dx * player.speed * deltaTime;
  player.y += dy * player.speed * deltaTime;

  const minX = 24 + player.radius;
  const maxX = canvas.width - 24 - player.radius;
  const minY = 20 + player.radius;
  const maxY = canvas.height - 20 - player.radius;

  player.x = Math.max(minX, Math.min(maxX, player.x));
  player.y = Math.max(minY, Math.min(maxY, player.y));

  updateDefenders(deltaTime);

  if (checkDefenderCollisions()) {
    gameState.isRunning = false;
    gameState.isGameOver = true;
    setStatus("Tackled", "danger");
    updateControlButtons();
    return;
  }

  // Two-step route progression
  const route = ROUTES[gameState.selectedRoute];
  const step1X = 430;
  const step1Y = route ? route.targetY : canvas.height / 2;
  const tryLineX = canvas.width - 24 - (canvas.width - 48) * 0.08;

  if (!gameState.step1Cleared) {
    const distToStep1 = Math.hypot(player.x - step1X, player.y - step1Y);
    if (distToStep1 < player.radius + 20) {
      gameState.step1Cleared = true;
      addScore(50);
      setStatus("Step 1 Cleared", "playing");
    }
  } else if (checkGoalReached()) {
    const routeBonus = validateSelectedRoute().isValid ? 50 : 0;
    addScore(100 * gameState.level + routeBonus);
    gameState.isRunning = false;
    gameState.isWon = true;
    setStatus("Try Scored!", "win");
    updateControlButtons();
  }
}

function selectRoute(routeKey) {
  if (!ROUTES[routeKey]) return;
  gameState.selectedRoute = routeKey;
  routeBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.route === routeKey);
  });
  if (!gameState.isRunning) {
    render();
  }
}

function drawRoutePreview() {
  const route = ROUTES[gameState.selectedRoute];
  if (!route) return;

  const tryLineX = canvas.width - 24 - (canvas.width - 48) * 0.08;
  const bendX = Math.min(player.x + 120, tryLineX - 40);
  const validation = validateSelectedRoute();
  const previewColor = validation.isValid ? route.color : "#f87171";

  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = previewColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.x, player.y);
  ctx.lineTo(bendX, route.targetY);
  ctx.lineTo(tryLineX, route.targetY);
  ctx.stroke();

  // Arrowhead at try line
  ctx.setLineDash([]);
  ctx.fillStyle = previewColor;
  ctx.beginPath();
  ctx.moveTo(tryLineX + 6, route.targetY);
  ctx.lineTo(tryLineX - 8, route.targetY - 7);
  ctx.lineTo(tryLineX - 8, route.targetY + 7);
  ctx.closePath();
  ctx.fill();

  // Route validation status badge
  ctx.fillStyle = "rgba(17, 24, 39, 0.85)";
  ctx.fillRect(32, 28, 210, 28);
  ctx.fillStyle = validation.isValid ? "#34d399" : "#f87171";
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(validation.reason, 42, 42);

  // Step 1 checkpoint marker
  const step1X = 430;
  const step1Y = route.targetY;
  ctx.strokeStyle = gameState.step1Cleared ? "#34d399" : "#facc15";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(step1X, step1Y, 20, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = gameState.step1Cleared ? "#34d399" : "#facc15";
  ctx.font = "bold 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(gameState.step1Cleared ? "STEP 1 OK" : "STEP 1", step1X, step1Y - 26);

  ctx.restore();
}

function drawPlayer() {
  ctx.save();

  // Drop shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + player.radius * 0.75, player.radius * 0.9, player.radius * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Player jersey body
  ctx.fillStyle = player.color;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rugby ball tucked on the right side
  ctx.fillStyle = "#92400e";
  ctx.strokeStyle = "#fef3c7";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(player.x + player.radius * 0.65, player.y + 2, 7, 4.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawDefenders() {
  ctx.save();
  for (const defender of defenders) {
    // Drop shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(
      defender.x,
      defender.y + defender.radius * 0.75,
      defender.radius * 0.9,
      defender.radius * 0.45,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Defender jersey body
    ctx.fillStyle = defender.color;
    ctx.strokeStyle = defender.vx || defender.vy ? "#facc15" : "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(defender.x, defender.y, defender.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoalArea() {
  const goals = getGoalAreas();
  for (const goal of goals) {
    const isRouteMatch = !goal.requiredRoute || goal.requiredRoute === gameState.selectedRoute;
    ctx.save();
    ctx.fillStyle = !isRouteMatch
      ? "rgba(107, 114, 128, 0.18)"
      : gameState.step1Cleared
        ? "rgba(52, 211, 153, 0.25)"
        : "rgba(250, 204, 21, 0.18)";
    ctx.fillRect(goal.x, goal.y, goal.width, goal.height);

    ctx.strokeStyle = !isRouteMatch
      ? "#6b7280"
      : gameState.step1Cleared
        ? "#34d399"
        : "#facc15";
    ctx.lineWidth = isRouteMatch ? 2.5 : 1.5;
    ctx.strokeRect(goal.x, goal.y, goal.width, goal.height);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(goal.x + goal.width / 2, goal.y + goal.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(goal.label, 0, 0);
    ctx.restore();
  }
}

function drawVictoryScreen() {
  ctx.save();
  ctx.fillStyle = "rgba(6, 40, 30, 0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 260, cy - 95, 520, 190);

  ctx.fillStyle = "#facc15";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const headline =
    gameState.level === 5
      ? "CHAMPIONSHIP WON! ALL 5 LEVELS COMPLETE"
      : `TRY SCORED! LEVEL ${gameState.level} COMPLETE`;
  ctx.fillText(headline, cx, cy - 42);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText(
    `Score: ${gameState.score}   |   Best: ${gameState.bestScore}   |   Time Left: ${Math.ceil(gameState.timeLeft)}s`,
    cx,
    cy + 6
  );

  ctx.fillStyle = "#a7f3d0";
  ctx.font = "16px system-ui, sans-serif";
  const actionHint =
    gameState.level < 5
      ? `Press Start Game to advance to Level ${gameState.level + 1}`
      : "Grand Champion! Press Reset to play again";
  ctx.fillText(actionHint, cx, cy + 52);

  ctx.restore();
}

function drawGameOverScreen(reasonTitle) {
  ctx.save();
  ctx.fillStyle = "rgba(40, 10, 10, 0.8)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.strokeStyle = "#f87171";
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 260, cy - 95, 520, 190);

  ctx.fillStyle = "#f87171";
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(reasonTitle, cx, cy - 42);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText(
    `Level: ${gameState.level}   |   Score: ${gameState.score}   |   Best: ${gameState.bestScore}`,
    cx,
    cy + 6
  );

  ctx.fillStyle = "#fecaca";
  ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Press Reset or Start Game to try again", cx, cy + 52);

  ctx.restore();
}

function render() {
  clearCanvas();
  drawField();
  drawGoalArea();
  drawRoutePreview();
  drawDefenders();
  drawPlayer();

  if (gameState.isWon) {
    drawVictoryScreen();
  } else if (gameState.isTimeUp) {
    drawGameOverScreen("TIME'S UP! GAME OVER");
  } else if (gameState.isGameOver) {
    drawGameOverScreen("TACKLED! GAME OVER");
  } else if (gameState.isPaused) {
    drawOverlayText("Paused", "Press P / Esc or Resume to continue");
  } else if (!gameState.isRunning) {
    drawOverlayText(
      "Rugby Route",
      "Start: Enter/Space • Move: Arrows/WASD • Auto-Run: Enter • Route: 1/2/3"
    );
  }
}

function gameLoop(timestamp) {
  if (!gameState.isRunning || gameState.isPaused) {
    gameState.animationId = null;
    return;
  }

  const rawDelta = (timestamp - gameState.lastTime) / 1000;
  const deltaTime = Math.min(Math.max(rawDelta, 0), 0.05);
  gameState.lastTime = timestamp;

  update(deltaTime);
  render();

  if (gameState.isRunning && !gameState.isPaused) {
    gameState.animationId = requestAnimationFrame(gameLoop);
  } else {
    gameState.animationId = null;
  }
}

function loadLevel(levelNum) {
  gameState.isRunning = false;
  gameState.isPaused = false;
  gameState.isGameOver = false;
  gameState.isWon = false;
  gameState.isTimeUp = false;
  gameState.autoRun = false;
  gameState.step1Cleared = false;
  gameState.level = levelNum;
  gameState.timeLeft = levelNum >= 4 ? 25 : LEVEL_TIME_SECONDS;
  timerEl.textContent = gameState.timeLeft;
  levelEl.textContent = gameState.level;
  setStatus("Ready", "ready");
  resetPlayer();
  createDefenders(levelNum);
  updateControlButtons();
}

function startGame() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  if (gameState.isRunning && gameState.isPaused) {
    togglePause();
    return;
  }
  if (gameState.isRunning) return;

  if (gameState.isWon && gameState.level < 5) {
    loadLevel(gameState.level + 1);
  } else if (gameState.isGameOver || gameState.isWon || gameState.isTimeUp) {
    resetGame();
  }
  if (gameState.animationId !== null) {
    cancelAnimationFrame(gameState.animationId);
    gameState.animationId = null;
  }
  gameState.isRunning = true;
  gameState.isPaused = false;
  gameState.isGameOver = false;
  gameState.isWon = false;
  gameState.isTimeUp = false;
  setStatus("Playing", "playing");
  updateControlButtons();
  gameState.lastTime = performance.now();
  render();
  gameState.animationId = requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (!gameState.isRunning) return;
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  gameState.isPaused = !gameState.isPaused;
  if (gameState.isPaused) {
    if (gameState.animationId !== null) {
      cancelAnimationFrame(gameState.animationId);
      gameState.animationId = null;
    }
    setStatus("Paused", "ready");
    updateControlButtons();
    render();
  } else {
    setStatus("Playing", "playing");
    updateControlButtons();
    gameState.lastTime = performance.now();
    render();
    gameState.animationId = requestAnimationFrame(gameLoop);
  }
}

function exitToMenu() {
  resetGame();
}

function resetGame() {
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  if (gameState.animationId !== null) {
    cancelAnimationFrame(gameState.animationId);
    gameState.animationId = null;
  }
  for (const key in keys) {
    keys[key] = false;
  }
  gameState.score = 0;
  scoreEl.textContent = gameState.score;
  loadLevel(1);
  selectRoute("center");
  render();
}

function init() {
  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", togglePause);
  resetBtn.addEventListener("click", resetGame);
  exitBtn.addEventListener("click", exitToMenu);
  routeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectRoute(btn.dataset.route);
      btn.blur();
    });
  });
  loadLevel(1);
  selectRoute("center");
  render();
}

if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
