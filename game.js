const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const livesElement = document.getElementById("lives");
const statusElement = document.getElementById("status");
const restartButton = document.getElementById("restartButton");

const paddle = {
  width: 120,
  height: 14,
  speed: 8,
  x: (canvas.width - 120) / 2,
  y: canvas.height - 34,
};

const ball = {
  radius: 9,
  speed: 4.2,
  x: canvas.width / 2,
  y: canvas.height - 54,
  dx: 4.2,
  dy: -4.2,
};

const brickConfig = {
  rows: 6,
  columns: 9,
  width: 74,
  height: 24,
  gap: 10,
  topOffset: 68,
  leftOffset: 32,
};

let bricks = [];
let rightPressed = false;
let leftPressed = false;
let score = 0;
let lives = 3;
let running = false;
let gameFinished = false;

function setStatus(message) {
  statusElement.textContent = message;
}

function createBricks() {
  bricks = Array.from({ length: brickConfig.rows }, (_, row) =>
    Array.from({ length: brickConfig.columns }, (_, column) => ({
      x:
        brickConfig.leftOffset +
        column * (brickConfig.width + brickConfig.gap),
      y:
        brickConfig.topOffset +
        row * (brickConfig.height + brickConfig.gap),
      visible: true,
      hue: 200 + row * 18,
    })),
  );
}

function resetBall() {
  ball.x = canvas.width / 2;
  ball.y = canvas.height - 54;
  ball.dx = ball.speed * (Math.random() > 0.5 ? 1 : -1);
  ball.dy = -ball.speed;
}

function resetPaddle() {
  paddle.x = (canvas.width - paddle.width) / 2;
}

function resetGame() {
  score = 0;
  lives = 3;
  running = false;
  gameFinished = false;
  scoreElement.textContent = String(score);
  livesElement.textContent = String(lives);
  setStatus("スペースキーで開始");
  resetPaddle();
  resetBall();
  createBricks();
}

function drawRoundedRect(x, y, width, height, radius, fillStyle) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
  context.fillStyle = fillStyle;
  context.fill();
}

function drawBackground() {
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#0f172a");
  gradient.addColorStop(1, "#020617");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

function drawPaddle() {
  drawRoundedRect(paddle.x, paddle.y, paddle.width, paddle.height, 7, "#f8fafc");
}

function drawBall() {
  context.beginPath();
  context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  context.fillStyle = "#38bdf8";
  context.shadowColor = "#38bdf8";
  context.shadowBlur = 18;
  context.fill();
  context.closePath();
  context.shadowBlur = 0;
}

function drawBricks() {
  bricks.forEach((row) => {
    row.forEach((brick) => {
      if (!brick.visible) {
        return;
      }

      drawRoundedRect(
        brick.x,
        brick.y,
        brickConfig.width,
        brickConfig.height,
        6,
        `hsl(${brick.hue} 80% 58%)`,
      );
    });
  });
}

function drawOverlay() {
  if (running) {
    return;
  }

  context.fillStyle = "rgba(2, 6, 23, 0.55)";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#e2e8f0";
  context.textAlign = "center";
  context.font = "700 32px Segoe UI";
  context.fillText(gameFinished ? "ゲーム終了" : "ブロック崩し", canvas.width / 2, 220);
  context.font = "500 20px Segoe UI";
  context.fillText(
    gameFinished ? "Rキーかボタンで再挑戦" : "スペースキーでスタート",
    canvas.width / 2,
    260,
  );
}

function drawFrame() {
  drawBackground();
  drawBricks();
  drawPaddle();
  drawBall();
  drawOverlay();
}

function updatePaddle() {
  if (rightPressed) {
    paddle.x = Math.min(canvas.width - paddle.width, paddle.x + paddle.speed);
  }

  if (leftPressed) {
    paddle.x = Math.max(0, paddle.x - paddle.speed);
  }
}

function handleWallCollisions() {
  if (ball.x + ball.dx > canvas.width - ball.radius || ball.x + ball.dx < ball.radius) {
    ball.dx *= -1;
  }

  if (ball.y + ball.dy < ball.radius) {
    ball.dy *= -1;
  }
}

function handlePaddleCollision() {
  const withinPaddleX = ball.x > paddle.x && ball.x < paddle.x + paddle.width;
  const hitsPaddle = ball.y + ball.radius >= paddle.y && ball.y + ball.radius <= paddle.y + paddle.height;

  if (!withinPaddleX || !hitsPaddle || ball.dy <= 0) {
    return;
  }

  const hitPoint = ball.x - (paddle.x + paddle.width / 2);
  const normalized = hitPoint / (paddle.width / 2);
  ball.dx = normalized * 5.5;
  ball.dy = -Math.max(3.5, Math.abs(ball.dy));
}

function handleBrickCollision() {
  for (const row of bricks) {
    for (const brick of row) {
      if (!brick.visible) {
        continue;
      }

      const withinX = ball.x > brick.x && ball.x < brick.x + brickConfig.width;
      const withinY = ball.y > brick.y && ball.y < brick.y + brickConfig.height;

      if (!withinX || !withinY) {
        continue;
      }

      brick.visible = false;
      ball.dy *= -1;
      score += 10;
      scoreElement.textContent = String(score);

      const allCleared = bricks.every((brickRow) => brickRow.every((item) => !item.visible));
      if (allCleared) {
        running = false;
        gameFinished = true;
        setStatus("クリア！ Rキーで再スタート");
      }

      return;
    }
  }
}

function handleBottomCollision() {
  if (ball.y + ball.radius + ball.dy <= canvas.height) {
    return;
  }

  lives -= 1;
  livesElement.textContent = String(lives);

  if (lives === 0) {
    running = false;
    gameFinished = true;
    setStatus("ゲームオーバー… Rキーで再スタート");
    return;
  }

  running = false;
  setStatus("残機 -1。スペースキーで再開");
  resetPaddle();
  resetBall();
}

function updateBall() {
  handleWallCollisions();
  handlePaddleCollision();
  handleBrickCollision();
  handleBottomCollision();

  if (!running) {
    return;
  }

  ball.x += ball.dx;
  ball.y += ball.dy;
}

function animate() {
  drawFrame();

  if (running) {
    updatePaddle();
    updateBall();
  }

  requestAnimationFrame(animate);
}

function startGame() {
  if (gameFinished) {
    return;
  }

  running = true;
  setStatus("プレイ中");
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Right" || event.key === "ArrowRight") {
    rightPressed = true;
  }

  if (event.key === "Left" || event.key === "ArrowLeft") {
    leftPressed = true;
  }

  if (event.key === " " || event.code === "Space") {
    event.preventDefault();
    startGame();
  }

  if (event.key === "r" || event.key === "R") {
    resetGame();
  }
});

document.addEventListener("keyup", (event) => {
  if (event.key === "Right" || event.key === "ArrowRight") {
    rightPressed = false;
  }

  if (event.key === "Left" || event.key === "ArrowLeft") {
    leftPressed = false;
  }
});

restartButton.addEventListener("click", resetGame);

resetGame();
animate();
