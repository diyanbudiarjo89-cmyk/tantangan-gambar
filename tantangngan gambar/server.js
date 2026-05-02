const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let players = [];
let currentDrawer = null;
let currentWord = "";
let gameStarted = false;
let roundTimer = null;

function getRandomPlayer() {
  return players[Math.floor(Math.random() * players.length)];
}

function startRound() {
  if (players.length < 2) return;

  currentDrawer = getRandomPlayer();
  currentWord = "";

  io.emit("clearCanvas");

  io.emit("newRound", {
    drawer: currentDrawer.id
  });

  io.to(currentDrawer.id).emit("chooseWord");

  setTimeout(() => {
    if (!currentWord) endRound();
  }, 10000);
}

function beginDrawing() {
  io.emit("roundStarted", {
    wordLength: currentWord.length,
    drawer: currentDrawer.id
  });

  roundTimer = setTimeout(endRound, 30000);
}

function endRound() {
  clearTimeout(roundTimer);

  io.emit("roundEnd", currentWord);

  let winner = players.find(p => p.score >= 10);

  if (winner) {
    io.emit("gameOver", winner.name);
    gameStarted = false;
    players.forEach(p => p.score = 0);
    return;
  }

  setTimeout(startRound, 3000);
}

io.on("connection", (socket) => {

  socket.on("join", (name) => {
    players.push({ id: socket.id, name, score: 0 });
    io.emit("players", players);
  });

  socket.on("startGame", () => {
    if (!gameStarted) {
      gameStarted = true;
      startRound();
    }
  });

  socket.on("setWord", (word) => {
    if (socket.id === currentDrawer.id) {
      currentWord = word.toLowerCase();
      beginDrawing();
    }
  });

  socket.on("draw", (data) => {
    if (socket.id === currentDrawer.id) {
      socket.broadcast.emit("draw", data);
    }
  });

  socket.on("guess", (msg) => {
    let player = players.find(p => p.id === socket.id);
    if (!player || !currentWord) return;

    if (msg.toLowerCase().includes(currentWord)) {
      player.score += 1;
      io.emit("correctGuess", player.name);
      io.emit("players", players);
    }

    io.emit("chat", player.name + ": " + msg);
  });

  socket.on("disconnect", () => {
    players = players.filter(p => p.id !== socket.id);
    io.emit("players", players);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("Server jalan di port " + PORT);
});