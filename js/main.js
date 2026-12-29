const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const startBtn = document.getElementById("start-btn");
const resetBtn = document.getElementById("reset-btn");

const gameState = {
  isRunning: false,
  score: 0,
  level: 1,
  lastTime: 0,
  animationId: null,
};

function clearCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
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

function update(deltaTime) {
  // Game logic updates will go here in upcoming phases
  void deltaTime;
}

function render() {
  clearCanvas();

  if (!gameState.isRunning) {
    drawOverlayText("Rugby Route", "Press Start Game to kick off");
  }
}

function gameLoop(timestamp) {
  const deltaTime = (timestamp - gameState.lastTime) / 1000;
  gameState.lastTime = timestamp;

  if (gameState.isRunning) {
    update(deltaTime);
  }

  render();

  if (gameState.isRunning) {
    gameState.animationId = requestAnimationFrame(gameLoop);
  }
}

function startGame() {
  if (gameState.isRunning) return;
  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  gameState.animationId = requestAnimationFrame(gameLoop);
}

function resetGame() {
  gameState.isRunning = false;
  if (gameState.animationId !== null) {
    cancelAnimationFrame(gameState.animationId);
    gameState.animationId = null;
  }
  gameState.score = 0;
  gameState.level = 1;
  scoreEl.textContent = gameState.score;
  levelEl.textContent = gameState.level;
  render();
}

function init() {
  startBtn.addEventListener("click", startGame);
  resetBtn.addEventListener("click", resetGame);
  render();
}

window.addEventListener("DOMContentLoaded", init);
