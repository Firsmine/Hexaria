function show(id) {
  const screen = document.getElementById(id);
  screen.style.display = "flex";
}
function close(id) {
  const screen = document.getElementById(id);
  screen.style.display = "none";
}

const COLS = 10;
const ROWS = 8;
let gameState = "WELCOME"; // welcome, playing, gameover
let gameConfig = {
  p1Name: "",
  p2Name: "",
  mode: "pvp", //pvp, bot
  level: "easy", //easy, medium, hard
};
let board = [];
let turn = "red"; //red, blue
let currentValue = 11;
let scores = { red: 0, blue: 0 };
let leaderboardData = JSON.parse(localStorage.getItem("hexaria_leaderboard"));

const welcomeScreen = document.getElementById("welcomeScreen");
const p1NameInput = document.getElementById("p1Name");
const p2NameInput = document.getElementById("p2Name");
const p2Container = document.getElementById("p2Container");
const gameModeSelect = document.getElementById("gameMode");
const difficultySelect = document.getElementById("difficulty");
const btnStart = document.getElementById("btnPlay");

const gameScreen = document.getElementById("gameScreen");
const hexBoardEL = document.getElementById("hexBoard");
const p1ScoreEL = document.getElementById("p1Score");
const p2ScoreEL = document.getElementById("p2Score");
const p1LabelEL = document.getElementById("p1Label");
const p2LabelEL = document.getElementById("p2Label");
const currentHexPreviewEL = document.getElementById("currentHexPreview");
const leaderboardListEL = document.getElementById("leaderboardList");
const sortSelect = document.getElementById("sortSelect");

const gameOverModal = document.getElementById("gameOverModal");
const winnerTextEL = document.getElementById("winnerText");
const winnerStatsEL = document.getElementById("winnerStats");
const btnRestart = document.getElementById("btnRestart");

document.addEventListener("DOMContentLoaded", () => {
  setupEventListener();
  validateForm();
  renderLeaderBoard();
});
function setupEventListener() {
  p1NameInput.addEventListener("input", validateForm);
  p2NameInput.addEventListener("input", validateForm);
  gameModeSelect.addEventListener("change", (e) => {
    if (e.target.value === "pvp") {
      p2Container.style.display = "flex";
      p2NameInput.value = "";
    } else {
      p2Container.style.display = "none";
      p2NameInput.value = "Bot AI";
    }
    validateForm();
  });
  btnStart.addEventListener("click", startGame);
  btnRestart.addEventListener("click", renderToWelcome);
  sortSelect.addEventListener("change", renderLeaderBoard);
}
function validateForm() {
  const p1Valid = p1NameInput.value.trim() !== "";
  const p2Valid =
    gameModeSelect.value === "bot" || p2NameInput.value.trim() !== "";
  btnStart.disabled = !(p1Valid && p2Valid);
}

function startGame(e) {
  e.preventDefault();
  show("gameScreen");
  close("welcomeScreen");
  gameConfig.p1Name = p1NameInput.value.trim();
  gameConfig.p2Name =
    gameModeSelect.value === "bot" ? "Bot AI" : p2NameInput.value.trim();
  gameConfig.level = difficultySelect.value;
  gameConfig.mode = gameModeSelect.value;

  p1LabelEL.textContent = gameConfig.p1Name;
  p2LabelEL.textContent = gameConfig.p2Name;

  initBoardData();
  generateRandomCurrentValue();
  renderBoard();
  updateHUD();
}
function renderToWelcome() {
  show("welcomeScreen");
  close("gameOverModal");
  close("gameScreen");
  p1NameInput.value = "";
  p2NameInput.value = "";
  validateForm();
}

function renderLeaderBoard() {
  leaderboardListEL.innerHTML = "";
  let sortBy = sortSelect.value;
  let sortedData = [...leaderboardData];
  if (sortBy === "score") {
    sortedData.sort(
      (a, b) =>
        Math.max(b.scoreRed, b.scoreBlue) - Math.max(a.scoreRed, a.scoreBlue),
    );
  } else {
    sortedData.sort((a, b) => new Date(b.date) - new Date(a.date)); // Descending Date
  }
  sortedData.forEach((match, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
            <div>
                <strong>${match.p1} vs ${match.p2}</strong><br>
                <small>${match.scoreRed} - ${match.scoreBlue}</small>
            </div>
            <button onclick="showMatchDetail(${index})">Detail</button>
        `;
    leaderboardListEL.appendChild(li);
  });
}

function initBoardData() {
  board = [];
  for (let r = 0; r < ROWS; r++) {
    board[r] = [];
    for (let c = 0; c < COLS; c++) {
      board[r][c] = { owner: null, value: 0, disabled: false };
    }
  }
  applyDisabledHexagons();
}
function applyDisabledHexagons() {
  let count =
    gameConfig.level === "easy" ? 4 : gameConfig.level === "medium" ? 6 : 8;
  while (count > 0) {
    let r = Math.floor(Math.random() * ROWS);
    let c = Math.floor(Math.random() * COLS);
    if (!board[r][c].disabled) {
      board[r][c].disabled = true;
      count--;
    }
  }
}
function generateRandomCurrentValue() {
  currentValue = Math.floor(Math.random() * 20) + 1;
}

function renderBoard() {
  hexBoardEL.innerHTML = "";
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cellData = board[r][c];
      const hexEl = document.createElement("div");
      hexEl.className = "hex";

      if (cellData.disabled) {
        hexEl.classList.add("disabled");
      } else {
        if (cellData.owner === "red") hexEl.classList.add("red");
        else if (cellData.owner === "blue") hexEl.classList.add("blue");
        if (cellData.value > 0) {
          hexEl.textContent = cellData.value;
        }
        hexEl.addEventListener("click", () => handleCellClick(r, c));
      }
      hexBoardEL.appendChild(hexEl);
    }
  }
}
function updateHUD() {
  p1ScoreEL.textContent = scores.red;
  p2ScoreEL.textContent = scores.blue;
  currentHexPreviewEL.textContent = currentValue;
  currentHexPreviewEL.className = `hex-preview ${turn}`;
}

function handleCellClick(r, c) {
  if (board[r][c].disabled || board[r][c].owner !== null) return;
  executeMove(r, c);
  if (gameConfig.mode === "bot" && turn === "blue" && !isGameOver()) {
    setTimeout(executeBotMove, 800);
  }
}
function executeMove(r, c) {
  let cell = board[r][c];
  cell.owner = turn;
  cell.value = currentValue;
  resolveInteraction(r, c);
  calculateScores();
  if (isGameOver()) {
    endGame();
    return;
  }
  turn = turn === "red" ? "blue" : "red";
  generateRandomCurrentValue();
  renderBoard();
  updateHUD();
}
function getNeighbors(r, c) {
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [-1, 1],
  ];
  let neighbors = [];
  for (let [dr, dc] of directions) {
    let nr = r + dr;
    let nc = c + dc;
    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
      neighbors.push({ r: nr, c: nc });
    }
  }
  return neighbors;
}
function resolveInteraction(r, c) {
  let placedCell = board[r][c];
  let neighbors = getNeighbors(r, c);
  neighbors.forEach((n) => {
    let nCell = board[n.r][n.c];
    if (nCell.disabled || nCell.owner === null) return;
    if (nCell.owner !== placedCell.owner) {
      if (placedCell.value > nCell.value) {
        nCell.owner = placedCell.owner;
      }
    } else {
      nCell.value = Math.min(20, nCell.value + 1);
    }
  });
}
function calculateScores() {
  scores.red = 0;
  scores.blue = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let cell = board[r][c];
      if (cell.owner === "red") scores.red += cell.value;
      if (cell.owner === "blue") scores.blue += cell.value;
    }
  }
}
function isGameOver() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!board[r][c].disabled && board[r][c].owner === null) return false;
    }
  }
  return true;
}

function executeBotMove() {
  let emptyCells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!board[r][c].disabled && board[r][c].owner === null) {
        emptyCells.push({ r, c });
      }
    }
  }
  if (emptyCells.length === 0) return;
  let randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
  executeMove(randomCell.r, randomCell.c);
}

function endGame() {
  gameState = "GAMEOVER";
  let winnerName = "Draw";
  if (scores.red > scores.blue) winnerName = gameConfig.p1Name;
  else if (scores.blue > scores.red) winnerName = gameConfig.p2Name;

  winnerTextEL.textContent =
    winnerName === "Draw" ? "It's a Draw!" : `Winner: ${winnerName}!`;
  winnerStatsEL.textContent = `${gameConfig.p1Name} (${scores.red}) vs ${gameConfig.p2Name} (${scores.blue}) `;
  show("gameOverModal");

  leaderboardData.push({
    p1: gameConfig.p1Name,
    p2: gameConfig.p2Name,
    winner: winnerName,
    scoreRed: scores.red,
    scoreBlue: scores.blue,
    date: new Date().toISOString(),
  });
  localStorage.setItem("hexaria_leaderboard", JSON.stringify(leaderboardData));

  renderLeaderBoard();
}
function loadLeaderboard() {
  const saved = localStorage.getItem("hexaria_leaderboard");
  if (saved) {
    leaderboardData = JSON.parse(saved);
  }
  renderLeaderBoard();
}
function renderLeaderBoard() {
  leaderboardListEL.innerHTML = "";
  let sortBy = sortSelect.value;

  let sortedData = [...leaderboardData];
  if (sortBy === "score") {
    sortedData.sort(
      (a, b) =>
        Math.max(b.scoreRed, b.scoreBlue) - Math.max(a.scoreRed, a.scoreBlue),
    );
  } else {
    sortedData.sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  sortedData.forEach((match, index) => {
    const li = document.createElement("li");
    li.innerHTML = `
            <div>
                <strong>${match.p1} vs ${match.p2}</strong><br>
                <small>${match.scoreRed} - ${match.scoreBlue}</small>
            </div>
            <button onclick="showMatchDetail(${index})">Detail</button>
        `;
    leaderboardListEL.appendChild(li);
  });
}
function showMatchDetail(index) {
  const match = displayLeaderBoard[index];
  if (!match) return;
  alert(
    `Detail Match:
    ${match.p1} (${match.scoreRed}) vs ${match.p2} (${match.scoreBlue})
    Winner: ${match.winner}
    Date: ${new Date(match.date).toLocaleString()}`,
  );
}
