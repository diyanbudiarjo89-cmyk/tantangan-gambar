const socket = io();

let drawing = false;
let canDraw = false;
let myId = null;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

ctx.lineWidth = 3;
ctx.lineCap = "round";

let lastX = 0;
let lastY = 0;

socket.on("connect", () => {
  myId = socket.id;
});

function join() {
  const name = document.getElementById("name").value;
  socket.emit("join", name);
}

function start() {
  socket.emit("startGame");
}

function sendGuess() {
  const msg = document.getElementById("guess").value;
  socket.emit("guess", msg);
}

function sendWord() {
  const word = document.getElementById("wordBox").value;
  socket.emit("setWord", word);
  document.getElementById("wordInput").style.display = "none";
}

// DRAW
canvas.addEventListener("mousedown", (e) => {
  if (!canDraw) return;
  drawing = true;
  lastX = e.offsetX;
  lastY = e.offsetY;
});

canvas.addEventListener("mouseup", () => drawing = false);

canvas.addEventListener("mousemove", (e) => {
  if (!drawing || !canDraw) return;

  const x = e.offsetX;
  const y = e.offsetY;

  drawLine(lastX, lastY, x, y);

  socket.emit("draw", {
    x0: lastX,
    y0: lastY,
    x1: x,
    y1: y
  });

  lastX = x;
  lastY = y;
});

function drawLine(x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

socket.on("draw", (data) => {
  drawLine(data.x0, data.y0, data.x1, data.y1);
});

// GAME

socket.on("players", (data) => {
  document.getElementById("players").innerHTML =
    data.map(p => p.name + " (" + p.score + ")").join("<br>");
});

socket.on("chat", (msg) => {
  document.getElementById("chat").innerHTML += msg + "<br>";
});

socket.on("correctGuess", (name) => {
  alert(name + " benar!");
});

socket.on("newRound", () => {
  document.getElementById("status").innerText = "Menunggu kata...";
  canDraw = false;
});

socket.on("chooseWord", () => {
  document.getElementById("wordInput").style.display = "block";
});

socket.on("roundStarted", (data) => {
  const isDrawer = (myId === data.drawer);

  if (isDrawer) {
    document.getElementById("status").innerText = "Kamu menggambar!";
    canDraw = true;
  } else {
    document.getElementById("status").innerText =
      "Tebak kata (" + data.wordLength + " huruf)";
    canDraw = false;
  }

  let time = 30;
  const timerEl = document.getElementById("timer");

  const interval = setInterval(() => {
    time--;
    timerEl.innerText = time;
    if (time <= 0) clearInterval(interval);
  }, 1000);
});

socket.on("clearCanvas", () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
});

socket.on("roundEnd", (word) => {
  alert("Jawaban: " + word);
});

socket.on("gameOver", (winner) => {
  alert("Pemenang: " + winner);
});