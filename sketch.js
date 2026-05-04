let bgImg, carImg, obstacleImg, palmImg;

const W = 480;
const H = 540;
const horizonY = 195;
const vanishX = 240;
const roadHalfBottom = 180;

let state = "idle";
let score = 0;
let best = 0;
let frames = 0;
let speed = 2;

let targetX = W / 2;
let carOffset = 0;

let barriers = [];
let palms = [];
let lastSpawn = 0;

function preload() {
  bgImg = loadImage("background.png");
  carImg = loadImage("car.png");
  obstacleImg = loadImage("obstacle.png");
  palmImg = loadImage("palm both.png");
}

function setup() {
  createCanvas(W, H);
  pixelDensity(1);
  frameRate(30);
  noSmooth();

  // HUGE lag fix: resize image files once
  bgImg.resize(W, H);
  carImg.resize(160, 110);
  obstacleImg.resize(180, 95);
  palmImg.resize(85, 135);

  textFont("monospace");
  imageMode(CORNER);

  initGame();
}

function draw() {
  if (state === "playing") updateGame();

  image(bgImg, 0, 0);
  drawRoadDashes();
  drawPalms();
  drawBarriers();
  drawCar();
  drawHUD();

  if (state === "idle") {
    drawOverlay("FLASH", "Move mouse left and right\nClick to start");
  } else if (state === "dead") {
    drawOverlay("CRASHED!", "Score: " + score + "\nClick to retry");
  }
}

function initGame() {
  score = 0;
  frames = 0;
  speed = 2;
  carOffset = 0;
  targetX = width / 2;
  lastSpawn = 0;
  barriers = [];
  palms = [
    { side: -1, z: 0.35 },
    { side: 1, z: 0.65 }
  ];
}

function startGame() {
  state = "playing";
  initGame();
}

function endGame() {
  state = "dead";
  best = max(best, score);
}

function mouseMoved() {
  targetX = mouseX;
}

function touchMoved() {
  if (touches.length > 0) targetX = touches[0].x;
  return false;
}

function mousePressed() {
  if (state !== "playing") startGame();
}

function touchStarted() {
  if (state !== "playing") startGame();
  return false;
}

function updateGame() {
  frames++;

  score = floor(frames * speed / 50);
  speed = 2 + min(score / 120, 5);

  targetX = constrain(targetX, 0, width);

  let desired = ((targetX - width / 2) / (width / 2)) * 0.95;
  carOffset += (desired - carOffset) * 0.12;

  let spawnEvery = max(50, 90 - score / 8);

  if (frames - lastSpawn > spawnEvery) {
    barriers.push({
      lane: random() < 0.5 ? -0.38 : 0.38,
      z: 0.12,
      dz: 0.012
    });
    lastSpawn = frames;
  }

  for (let i = barriers.length - 1; i >= 0; i--) {
    barriers[i].z += barriers[i].dz * speed;

    if (barriers[i].z > 1.15) {
      barriers.splice(i, 1);
    }
  }

  for (let p of palms) {
    p.z += 0.008 * speed;

    if (p.z > 1.15) {
      p.z = random(0.05, 0.2);
      p.side = random() < 0.5 ? -1 : 1;
    }
  }

  checkCollision();
}

function roadX(normX, z) {
  return vanishX + normX * roadHalfBottom * z;
}

function roadY(z) {
  return horizonY + (height - horizonY) * z;
}

function getCarX() {
  return width / 2 + carOffset * roadHalfBottom * 0.85;
}

function drawRoadDashes() {
  stroke(255);
  noFill();

  let move = frames * speed * 0.004;

  for (let i = 0; i < 7; i++) {
    let z = (i * 0.2 + move) % 1;
    if (z < 0.08) continue;

    let y1 = roadY(z);
    let y2 = roadY(min(z + 0.08, 1));

    strokeWeight(map(z, 0, 1, 2, 12));
    line(vanishX, y1, vanishX, y2);
  }

  noStroke();
}

function drawPalms() {
  for (let p of palms) {
    let z = p.z;
    let s = 0.35 + z * 0.95;

    let y = roadY(z);
    let edgePadding = 50 + z * 35;

    let x;
    if (p.side < 0) {
      x = roadX(-1, z) - edgePadding;
    } else {
      x = roadX(1, z) + edgePadding;
    }

    let w = 85 * s;
    let h = 135 * s;

    image(palmImg, x - w / 2, y - h, w, h);
  }
}

function drawBarriers() {
  for (let b of barriers) {
    let z = b.z;
    let s = 0.45 + z * 0.95;

    let cx = roadX(b.lane, z);
    let cy = roadY(z);

    let w = 180 * s;
    let h = 95 * s;

    image(obstacleImg, cx - w / 2, cy - h / 2, w, h);
  }
}

function drawCar() {
  let cx = getCarX();
  image(carImg, cx - 80, height - 112);
}

function checkCollision() {
  let carX = getCarX();

  for (let b of barriers) {
    if (b.z > 0.72 && b.z < 1.05) {
      let bx = roadX(b.lane, b.z);
      let s = 0.45 + b.z * 0.95;

      let obstacleHalf = 180 * s * 0.28;
      let carHalf = 40;

      if (abs(bx - carX) < obstacleHalf + carHalf) {
        endGame();
      }
    }
  }
}

function drawHUD() {
  fill(170);
  noStroke();
  textSize(14);

  textAlign(LEFT, TOP);
  text("Score: " + score, 18, 14);

  textAlign(RIGHT, TOP);
  text("Best: " + best, width - 18, 14);
}

function drawOverlay(title, msg) {
  fill(0, 150);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);

  fill(255, 60, 60);
  textSize(30);
  text(title, width / 2, height / 2 - 46);

  fill(255);
  textSize(14);
  text(msg, width / 2, height / 2 + 2);

  fill(230);
  textSize(13);
  text("CLICK / TAP", width / 2, height / 2 + 58);
}