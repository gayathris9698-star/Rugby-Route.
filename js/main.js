const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

function init() {
  ctx.fillStyle = "#1e5631";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Rugby Route - Project Initialized", canvas.width / 2, canvas.height / 2);
}

window.addEventListener("DOMContentLoaded", init);
