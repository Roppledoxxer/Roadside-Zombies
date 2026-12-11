const canvas = document.getElementById("game");

const ctx = canvas.getContext("2d");

ctx.imageSmoothingEnabled = false;



const W = canvas.width;

const H = canvas.height;



const keys = {};

const mouse = { x: W / 2, y: H / 2, down: false };

let controlMode = "pc";



/* =========================

   MOBILE BROWSER GESTURE LOCK

   Blocks pinch zoom without swallowing normal one-finger button input.

========================= */

const preventBrowserGesture = event => event.preventDefault();



for (const gestureName of ["gesturestart", "gesturechange", "gestureend"]) {

  document.addEventListener(gestureName, preventBrowserGesture, { passive: false });

}



// Stop multi-finger pinch gestures. Single-finger taps and pointer controls

// continue to work normally. CSS also locks the page itself in place.

document.addEventListener("touchstart", event => {

  if (event.touches.length > 1) event.preventDefault();

}, { passive: false });



document.addEventListener("touchmove", event => {

  if (event.touches.length > 1) event.preventDefault();

}, { passive: false });



// Prevent double-click zoom on browsers that emit a dblclick event for touch.

document.addEventListener("dblclick", event => {

  if (event.target instanceof Element && event.target.closest("#gameWrap, button")) {

    event.preventDefault();

  }

}, { passive: false });



/* =========================

   BACKGROUND MUSIC

========================= */



const bgMusic = document.getElementById("bgMusic");



bgMusic.loop = true;

bgMusic.volume = 0.45;



/*

  Starts the music.

  Browsers allow this because this function is called

  from the player's Start/Restart button click.

*/

function startMusic() {

  bgMusic.currentTime = 0;



  bgMusic.play().catch(err => {

    console.log("Background music could not start:", err);

  });

}



function stopMusic() {

  bgMusic.pause();

  bgMusic.currentTime = 0;

}



/* =========================

   GAME CONSTANTS

========================= */



const START = {

  playerX: W / 2,

  playerY: H - 145

};



const hut = {

  x: 40,

  y: H - 185,

  w: 275,

  h: 130

};



const sellZone = {

  x: 62,

  y: H - 163,

  w: 100,

  h: 72

};



const shopZone = {

  x: 183,

  y: H - 163,

  w: 108,

  h: 72

};



const ROAD = {

  x: W / 2 - 165,

  w: 330

};



const MAX_WORLD_Y = 2400;

const MIN_WORLD_Y = 90;



const weapons = {

  pistol: {

    name: "Pistol",

    damage: 1,

    fireDelay: 320,

    pellets: 1,

    spread: 0.03,

    bulletSpeed: 900,

    cost: 0,

    color: "#e4d9ac",

    auto: false,

    range: 800

  },



  shotgun: {

    name: "Shotgun",

    damage: 1,

    fireDelay: 620,

    pellets: 7,

    spread: 0.42,

    bulletSpeed: 780,

    cost: 30,

    color: "#f7d47a",

    auto: false,

    range: 650

  },



  rifle: {

    name: "Rifle",

    damage: 2,

    fireDelay: 165,

    pellets: 1,

    spread: 0.035,

    bulletSpeed: 1050,

    cost: 50,

    color: "#c5d1dd",

    auto: false,

    range: 1050

  },



  minigun: {

    name: "Minigun",

    damage: 1,

    fireDelay: 75,

    pellets: 1,

    spread: 0.11,

    bulletSpeed: 950,

    cost: 150,

    color: "#f5a95f",

    auto: true,

    range: 900

  }

};



const MAX_SLOTS = 3;

const MAX_STACK = 10;



const lootTypes = [

  {

    type: "boot",

    icon: "👢",

    name: "BOOT",

    value: 1,

    weight: 55

  },



  {

    type: "flesh",

    icon: "🥩",

    name: "FLESH",

    value: 0,

    weight: 30

  },



  {

    type: "gold",

    icon: "🪙",

    name: "GOLD",

    value: 10,

    weight: 15

  }

];



let game = {

  running: false,

  dead: false,



  money: 0,



  health: 3,

  maxHealth: 3,



  selectedWeapon: "pistol",



  ownedWeapons: {

    pistol: true,

    shotgun: false,

    rifle: false,

    minigun: false

  },



  inventory: [],



  // Survival gear

  bearTraps: 0,

  traps: [],

  protectorRune: false,

  shieldHits: 0,

  shieldMaxHits: 10,



  player: {

    x: START.playerX,

    y: START.playerY,

    speed: 185,

    facing: 0,

    hurtTimer: 0

  },



  zombies: [],

  bullets: [],

  drops: [],

  particles: [],

  boss: null,

  bossProjectiles: [],

  screenShake: 0,



  spawnTimer: 0,

  spawnRate: 1.35,



  kills: 0,

  elapsed: 0,

  lastShot: 0,

  toastTimer: 0,



  bugCheckTimer: 0

};



/* =========================

   RESET / START GAME

========================= */




/* =========================================================
   ROAD 13 STORY CUTSCENE
   A short animated prologue that plays before the first run.
   ========================================================= */

const storyScreen = document.getElementById("storyScreen");
const storyCanvas = document.getElementById("storyCanvas");
const storyCtx = storyCanvas.getContext("2d");
const storyKicker = document.getElementById("storyKicker");
const storyTitle = document.getElementById("storyTitle");
const storyText = document.getElementById("storyText");
const storyChapterCount = document.getElementById("storyChapterCount");
const storyProgressFill = document.getElementById("storyProgressFill");
const continueStoryBtn = document.getElementById("continueStoryBtn");

const storyChapters = [
  {
    kicker: "ARCHIVE 01 / PROJECT REBIRTH",
    title: "THE CURE THAT CAME TOO LATE",
    text: "When a deadly illness spread across the world, Veyron Labs promised a cure. Its scientists began Project Rebirth: an experiment designed to repair dead tissue and restore lost life. The first results looked like a miracle.",
    duration: 8200
  },
  {
    kicker: "ARCHIVE 02 / CONTAINMENT LOST",
    title: "SOMETHING WOKE UP",
    text: "The first test subject opened its eyes, but it was no longer human. It attacked the laboratory. The containment system failed, the alarms began to flash, and the infection escaped into the streets. The final lab transmission was simple: CONTAINMENT LOST.",
    duration: 8200
  },
  {
    kicker: "ARCHIVE 03 / THE COLLAPSE",
    title: "THE WORLD WENT QUIET",
    text: "Hospitals went silent. Highways filled with abandoned cars. Quarantine zones fell one by one, and emergency broadcasts faded into static. Civilization did not disappear all at once. It fell city by city, until almost nobody was left to call for help.",
    duration: 8200
  },
  {
    kicker: "ARCHIVE 04 / HIGHWAY 13",
    title: "THE LAST PLACE TO HIDE",
    text: "You escaped with an evacuation convoy, but the road was overrun before it reached safety. Separated from the others, you found an abandoned roadside service hut on Highway 13. You cleared it out, locked the doors, and made it your base. Outside, the dead still wander.",
    duration: 8200
  },
  {
    kicker: "ARCHIVE 05 / THREAT LEVEL: UNKNOWN",
    title: "THE DECAYER IS STILL OUT THERE",
    text: "The first Rebirth subject survived. Survivors call it the Decayer, and the infected follow wherever it goes. The hut is your safe zone. The road is your source of supplies. Scavenge, sell what you find, upgrade your weapons, and survive for as long as you can.",
    duration: 9000
  }
];

let storyPlaying = false;
let storyIndex = 0;
let storyStartedAt = 0;
let storyFrameId = 0;

function setStoryChapter(index, now = performance.now()) {
  storyIndex = Math.max(0, Math.min(storyChapters.length - 1, index));
  storyStartedAt = now;
  const chapter = storyChapters[storyIndex];

  storyKicker.textContent = chapter.kicker;
  storyTitle.textContent = chapter.title;
  storyText.textContent = chapter.text;
  storyChapterCount.textContent = `${String(storyIndex + 1).padStart(2, "0")} / ${String(storyChapters.length).padStart(2, "0")}`;
  storyProgressFill.style.width = "0%";
  continueStoryBtn.textContent = storyIndex === storyChapters.length - 1
    ? "START SURVIVING →"
    : "CONTINUE →";
}

function startStoryCutscene() {
  if (game.running || storyPlaying) return;

  document.getElementById("startScreen").classList.add("hidden");
  storyScreen.classList.remove("hidden");
  storyPlaying = true;
  setStoryChapter(0);
  storyFrameId = requestAnimationFrame(storyLoop);
}

function finishStoryCutscene() {
  if (!storyPlaying) return;

  storyPlaying = false;
  cancelAnimationFrame(storyFrameId);
  storyScreen.classList.add("hidden");
  resetGame();
}

function advanceStoryChapter() {
  if (!storyPlaying) return;

  if (storyIndex >= storyChapters.length - 1) {
    finishStoryCutscene();
    return;
  }

  setStoryChapter(storyIndex + 1);
}

function storyLoop(now) {
  if (!storyPlaying) return;

  const chapter = storyChapters[storyIndex];
  let elapsed = now - storyStartedAt;

  if (elapsed >= chapter.duration) {
    if (storyIndex < storyChapters.length - 1) {
      setStoryChapter(storyIndex + 1, now);
      elapsed = 0;
    } else {
      finishStoryCutscene();
      return;
    }
  }

  storyProgressFill.style.width = `${Math.min(100, elapsed / chapter.duration * 100)}%`;
  drawStoryScene(storyIndex, now, elapsed);
  storyFrameId = requestAnimationFrame(storyLoop);
}

function storyGlow(c, x, y, radius, color, strength = 1) {
  const glow = c.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color.replace("ALPHA", String(0.42 * strength)));
  glow.addColorStop(1, color.replace("ALPHA", "0"));
  c.fillStyle = glow;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function storyPerson(c, x, y, scale = 1, color = "#111820") {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, -34, 12, 0, Math.PI * 2);
  c.fill();
  c.fillRect(-13, -22, 26, 43);
  c.fillRect(-12, 18, 9, 28);
  c.fillRect(3, 18, 9, 28);
  c.fillRect(-23, -17, 10, 29);
  c.fillRect(13, -17, 10, 29);
  c.restore();
}

function drawStoryLab(c, t) {
  c.fillStyle = "#07111d";
  c.fillRect(0, 0, W, H);

  // Cold laboratory windows and ceiling lights.
  for (let x = 35; x < W; x += 185) {
    c.fillStyle = "#10283a";
    c.fillRect(x, 72, 135, 260);
    c.strokeStyle = "#294658";
    c.lineWidth = 5;
    c.strokeRect(x, 72, 135, 260);
    c.fillStyle = "rgba(95,166,194,.14)";
    c.fillRect(x + 10, 82, 115, 240);
  }
  c.fillStyle = "#1b2b37";
  c.fillRect(0, 424, W, 224);
  c.fillStyle = "#314451";
  for (let x = 0; x < W; x += 80) c.fillRect(x, 424, 38, 5);
  for (let x = 110; x < W; x += 300) {
    c.fillStyle = "#cad4d0";
    c.fillRect(x, 38, 118, 8);
    c.fillStyle = "rgba(170,230,240,.12)";
    c.fillRect(x - 5, 46, 128, 35);
  }

  storyGlow(c, 575, 280, 270, "rgba(45,235,175,ALPHA)", 1.1);

  // The containment tank.
  c.fillStyle = "#132b35";
  c.fillRect(475, 110, 202, 328);
  c.fillStyle = "rgba(65,217,170,.21)";
  c.fillRect(489, 126, 174, 290);
  c.strokeStyle = "#86b6b2";
  c.lineWidth = 8;
  c.strokeRect(475, 110, 202, 328);
  c.strokeStyle = "#233f48";
  c.lineWidth = 3;
  c.strokeRect(491, 126, 170, 290);
  c.fillStyle = "#d5e7d8";
  c.fillRect(465, 95, 222, 13);
  c.fillRect(465, 438, 222, 15);

  // Floating specimen silhouette.
  const bob = Math.sin(t * 1.7) * 5;
  c.save();
  c.translate(0, bob);
  c.fillStyle = "#173e35";
  c.beginPath(); c.arc(576, 190, 25, 0, Math.PI * 2); c.fill();
  c.fillRect(548, 218, 56, 112);
  c.fillRect(523, 232, 25, 92);
  c.fillRect(604, 232, 25, 92);
  c.fillRect(552, 326, 22, 68);
  c.fillRect(580, 326, 22, 68);
  c.fillStyle = "#7bffb6";
  c.fillRect(565, 187, 6, 4);
  c.fillRect(582, 187, 6, 4);
  c.restore();

  // Scientists watching from the foreground.
  storyPerson(c, 300, 510, 1.45, "#111a24");
  storyPerson(c, 840, 515, 1.35, "#111a24");
  c.fillStyle = "#d2e2e2";
  c.font = "bold 17px Courier New";
  c.fillText("VEYRON LABS", 45, 48);
  c.fillStyle = "#54dca6";
  c.font = "bold 13px Courier New";
  c.fillText("PROJECT REBIRTH  /  SPECIMEN 01", 735, 48);
  c.fillStyle = "rgba(170,230,230,.35)";
  c.fillRect(60, 574, 290, 3);
  c.fillRect(800, 574, 270, 3);
}

function drawStoryBreach(c, t) {
  const pulse = 0.35 + (Math.sin(t * 7) + 1) * 0.18;
  c.fillStyle = "#10090d";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#28131b";
  c.fillRect(0, 0, W, 110);
  c.fillRect(0, 500, W, 148);
  for (let x = 0; x < W; x += 96) {
    c.fillStyle = "#3b2029";
    c.fillRect(x, 105, 12, 400);
  }
  storyGlow(c, 580, 290, 360, `rgba(170,18,35,ALPHA)`, pulse * 1.7);
  c.fillStyle = "#090d12";
  c.fillRect(455, 108, 240, 360);
  c.fillStyle = "rgba(48,210,123,.18)";
  c.fillRect(470, 124, 210, 325);
  c.strokeStyle = "#a9b9b4";
  c.lineWidth = 7;
  c.strokeRect(455, 108, 240, 360);
  c.strokeStyle = "#e2d5cf";
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(480, 145); c.lineTo(525, 202); c.lineTo(507, 261);
  c.moveTo(670, 135); c.lineTo(624, 190); c.lineTo(650, 246);
  c.moveTo(485, 421); c.lineTo(535, 381); c.lineTo(518, 331);
  c.stroke();

  // The escaped specimen, now a threatening silhouette.
  c.fillStyle = "#020506";
  c.beginPath(); c.arc(574, 208, 37, 0, Math.PI * 2); c.fill();
  c.fillRect(526, 245, 96, 168);
  c.fillRect(505, 268, 25, 142);
  c.fillRect(618, 266, 26, 143);
  c.fillRect(534, 395, 35, 96);
  c.fillRect(580, 395, 35, 96);
  c.fillStyle = `rgba(255,55,45,${pulse + 0.25})`;
  c.fillRect(559, 201, 10, 6);
  c.fillRect(585, 201, 10, 6);

  // Broken glass and emergency lights.
  c.fillStyle = "#b5d6d0";
  for (let i = 0; i < 12; i++) {
    const x = 390 + i * 31;
    const y = 470 + Math.sin(t * 3 + i) * 12;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 13, y - 25 - (i % 3) * 9); c.lineTo(x + 21, y); c.fill();
  }
  c.fillStyle = `rgba(255,25,40,${pulse})`;
  c.fillRect(80, 55, 84, 15);
  c.fillRect(988, 55, 84, 15);
  c.fillStyle = "#f2b8b5";
  c.font = "bold 18px Courier New";
  c.fillText("WARNING  /  CONTAINMENT BREACH", 360, 70);
}

function drawStoryCity(c, t) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#111420");
  sky.addColorStop(.58, "#3c1b27");
  sky.addColorStop(1, "#110e13");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  // Distant skyline.
  for (let i = 0; i < 17; i++) {
    const x = i * 72 - 12;
    const h = 120 + ((i * 47) % 155);
    const y = 420 - h;
    c.fillStyle = i % 3 === 0 ? "#171923" : "#20202a";
    c.fillRect(x, y, 62, h);
    c.fillStyle = "rgba(255,190,112,.45)";
    for (let wy = y + 18; wy < 405; wy += 28) {
      for (let wx = x + 11; wx < x + 58; wx += 18) {
        if (((wx + wy + i) % 3) !== 0) c.fillRect(wx, wy, 6, 9);
      }
    }
  }

  // Burning blocks and smoke.
  for (let i = 0; i < 5; i++) {
    const x = 115 + i * 215;
    const flicker = 10 + Math.sin(t * 8 + i * 2) * 8;
    storyGlow(c, x, 415, 100, "rgba(255,76,28,ALPHA)", .95);
    c.fillStyle = "#d34b22";
    c.beginPath();
    c.moveTo(x - 34, 432); c.lineTo(x - 18, 375 - flicker); c.lineTo(x - 5, 409);
    c.lineTo(x + 12, 360 - flicker); c.lineTo(x + 31, 432); c.fill();
    c.fillStyle = "#f1a23c";
    c.fillRect(x - 6, 405 - flicker, 12, 28);
  }
  c.fillStyle = "#0b0d12";
  c.fillRect(0, 465, W, 183);
  c.fillStyle = "#55515a";
  c.fillRect(0, 520, W, 4);
  c.fillRect(0, 622, W, 3);

  // Abandoned vehicles on the road.
  for (const car of [{x:165,y:490,w:150},{x:790,y:544,w:190}]) {
    c.fillStyle = "#11151b";
    c.fillRect(car.x, car.y, car.w, 43);
    c.fillStyle = "#242f36";
    c.fillRect(car.x + 27, car.y - 22, car.w - 58, 25);
    c.fillStyle = "#9d3d33";
    c.fillRect(car.x + 8, car.y + 14, 12, 9);
    c.fillRect(car.x + car.w - 20, car.y + 14, 12, 9);
    c.fillStyle = "#050608";
    c.beginPath(); c.arc(car.x + 35, car.y + 42, 15, 0, Math.PI * 2); c.arc(car.x + car.w - 35, car.y + 42, 15, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = "#e2d7c8";
  c.fillRect(455, 350, 240, 54);
  c.fillStyle = "#17171b";
  c.font = "bold 22px Courier New";
  c.textAlign = "center";
  c.fillText("QUARANTINE FAILED", 575, 384);
  c.textAlign = "left";
}

function drawStoryHighway(c, t) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#101b27");
  sky.addColorStop(.48, "#4a3432");
  sky.addColorStop(1, "#17171a");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#141a1c";
  c.fillRect(0, 360, W, 288);

  // Road perspective.
  c.fillStyle = "#303238";
  c.beginPath(); c.moveTo(425, 300); c.lineTo(730, 300); c.lineTo(1080, 648); c.lineTo(80, 648); c.closePath(); c.fill();
  c.strokeStyle = "#92908a";
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(425, 300); c.lineTo(80, 648); c.moveTo(730, 300); c.lineTo(1080, 648); c.stroke();
  c.fillStyle = "#d0c5a9";
  for (let i = 0; i < 6; i++) {
    const y = 350 + i * 55;
    const w = 5 + i * 3;
    c.fillRect(575 - w / 2, y, w, 24 + i * 5);
  }

  // Distant wreckage.
  for (let i = 0; i < 4; i++) {
    const x = 110 + i * 285;
    const y = 382 + (i % 2) * 40;
    c.fillStyle = "#0b1015";
    c.fillRect(x, y, 125, 34);
    c.fillRect(x + 20, y - 18, 83, 20);
    c.fillStyle = "#08090b";
    c.beginPath(); c.arc(x + 25, y + 34, 13, 0, Math.PI * 2); c.arc(x + 98, y + 34, 13, 0, Math.PI * 2); c.fill();
  }

  // Road sign and makeshift barrier.
  c.fillStyle = "#080e12";
  c.fillRect(88, 205, 11, 193);
  c.fillStyle = "#d7c99b";
  c.fillRect(25, 205, 145, 60);
  c.fillStyle = "#20262a";
  c.font = "bold 21px Courier New";
  c.fillText("HIGHWAY", 39, 229);
  c.fillStyle = "#a22e2b";
  c.fillText("13", 78, 252);

  c.fillStyle = "#b9a58b";
  c.fillRect(430, 535, 290, 17);
  c.fillStyle = "#8c332f";
  for (let x = 442; x < 710; x += 48) {
    c.beginPath(); c.moveTo(x, 535); c.lineTo(x + 22, 535); c.lineTo(x + 45, 552); c.lineTo(x + 22, 552); c.fill();
  }
  c.fillStyle = "#e3c98f";
  c.font = "bold 15px Courier New";
  c.fillText("EVACUATION ROUTE", 442, 584);
}

function drawStoryFinal(c, t) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#090d15");
  sky.addColorStop(.6, "#29212a");
  sky.addColorStop(1, "#08090b");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  storyGlow(c, 870, 335, 250, "rgba(152,26,37,ALPHA)", .75 + Math.sin(t * 2) * .12);
  c.fillStyle = "#151519";
  c.fillRect(0, 460, W, 188);

  // Road disappearing into darkness.
  c.fillStyle = "#28282d";
  c.beginPath(); c.moveTo(450, 315); c.lineTo(700, 315); c.lineTo(1015, 648); c.lineTo(130, 648); c.closePath(); c.fill();
  c.fillStyle = "#d1c19a";
  for (let i = 0; i < 5; i++) c.fillRect(572 - (i * 2), 365 + i * 57, 8 + i * 3, 24 + i * 4);

  // The safe hut.
  c.fillStyle = "#090d0e";
  c.fillRect(80, 342, 300, 250);
  c.fillStyle = "#33302a";
  c.beginPath(); c.moveTo(48, 356); c.lineTo(225, 245); c.lineTo(410, 356); c.closePath(); c.fill();
  c.fillStyle = "#594b38";
  c.fillRect(102, 367, 258, 220);
  c.fillStyle = "#171a1b";
  c.fillRect(200, 420, 68, 167);
  c.fillStyle = "#d5b34f";
  c.fillRect(127, 391, 52, 48);
  c.fillRect(292, 391, 48, 48);
  c.fillStyle = "#1d2926";
  c.fillRect(134, 398, 38, 34);
  c.fillRect(299, 398, 34, 34);
  c.fillStyle = "#ead18c";
  c.font = "bold 17px Courier New";
  c.fillText("SAFE HUT", 163, 327);

  // Survivor silhouette in front of the shelter.
  storyPerson(c, 480, 582, 1.2, "#050708");
  c.fillStyle = "#aeb6b1";
  c.fillRect(492, 540, 27, 5);
  c.fillRect(510, 536, 18, 5);

  // The Decayer looming over the far side of the road.
  c.fillStyle = "#030405";
  c.beginPath(); c.arc(870, 245, 62, 0, Math.PI * 2); c.fill();
  c.fillRect(790, 292, 160, 210);
  c.fillRect(760, 330, 38, 145);
  c.fillRect(942, 326, 39, 150);
  c.fillRect(810, 470, 50, 125);
  c.fillRect(884, 470, 50, 125);
  const eye = .58 + (Math.sin(t * 4) + 1) * .18;
  c.fillStyle = `rgba(255,36,35,${eye})`;
  c.fillRect(840, 237, 16, 8);
  c.fillRect(885, 237, 16, 8);

  // A few drifting embers.
  for (let i = 0; i < 26; i++) {
    const x = (i * 83 + Math.sin(t * .6 + i) * 24) % W;
    const y = (H - ((t * (15 + i % 9) + i * 37) % H));
    c.fillStyle = i % 3 ? "rgba(226,117,61,.55)" : "rgba(207,50,42,.7)";
    c.fillRect(x, y, 3, 3);
  }
  c.fillStyle = "#c8ad71";
  c.font = "bold 15px Courier New";
  c.fillText("ROAD 13", 875, 570);
}

function drawStoryScene(index, now, elapsed) {
  const c = storyCtx;
  const t = now / 1000;
  c.clearRect(0, 0, W, H);

  if (index === 0) drawStoryLab(c, t);
  else if (index === 1) drawStoryBreach(c, t);
  else if (index === 2) drawStoryCity(c, t);
  else if (index === 3) drawStoryHighway(c, t);
  else drawStoryFinal(c, t);

  // Film grain, scanlines, and a soft cinematic vignette.
  c.fillStyle = "rgba(0,0,0,.16)";
  for (let y = 0; y < H; y += 5) c.fillRect(0, y, W, 1);
  const vignette = c.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 690);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,.62)");
  c.fillStyle = vignette;
  c.fillRect(0, 0, W, H);

  const fadeIn = Math.min(1, elapsed / 500);
  const fadeOut = Math.min(1, Math.max(0, (storyChapters[index].duration - elapsed) / 450));
  const fade = Math.min(fadeIn, fadeOut);
  if (fade < 1) {
    c.fillStyle = `rgba(0,0,0,${1 - fade})`;
    c.fillRect(0, 0, W, H);
  }
}


function resetGame() {

  game.running = true;

  game.dead = false;



  game.money = 0;



  game.health = 3;

  game.maxHealth = 3;



  game.selectedWeapon = "pistol";



  game.ownedWeapons = {

    pistol: true,

    shotgun: false,

    rifle: false,

    minigun: false

  };



  game.inventory = [];



  game.bearTraps = 0;

  game.traps = [];

  game.protectorRune = false;

  game.shieldHits = 0;

  game.shieldMaxHits = 10;



  game.player = {

    x: START.playerX,

    y: START.playerY,

    speed: 185,

    facing: -Math.PI / 2,

    hurtTimer: 0

  };



  game.zombies = [];

  game.bullets = [];

  game.drops = [];

  game.particles = [];

  game.boss = null;

  game.bossProjectiles = [];

  game.screenShake = 0;



  game.spawnTimer = 0;

  game.spawnRate = 1.35;



  game.kills = 0;

  game.elapsed = 0;

  game.lastShot = 0;

  game.toastTimer = 0;

  game.bugCheckTimer = 0;



  mouse.down = false;



  for (const k in keys) {

    keys[k] = false;

  }



  document

    .querySelectorAll(".touchBtn")

    .forEach(btn => btn.classList.remove("pressed"));



  mobileControls.classList.toggle(

    "hidden",

    controlMode !== "mobile"

  );



  document.getElementById("startScreen").classList.add("hidden");

  document.getElementById("deathScreen").classList.add("hidden");



  /* START MUSIC */

  startMusic();



  showToast("Survive the road.");

  updateUI();

}



/* =========================

   BUTTONS

========================= */



document.getElementById("startBtn").onclick = startStoryCutscene;
document.getElementById("skipStoryBtn").onclick = finishStoryCutscene;
document.getElementById("continueStoryBtn").onclick = advanceStoryChapter;
storyCanvas.addEventListener("pointerdown", advanceStoryChapter);

document.getElementById("restartBtn").onclick = resetGame;

document.getElementById("closeShopBtn").onclick = closeShop;



const pcModeBtn = document.getElementById("pcModeBtn");

const mobileModeBtn = document.getElementById("mobileModeBtn");

const pcControls = document.getElementById("pcControls");

const mobileControlsInfo =

  document.getElementById("mobileControlsInfo");

const mobileControls =

  document.getElementById("mobileControls");



/* =========================

   CONTROL MODE

========================= */



function setControlMode(mode) {

  controlMode = mode;



  const isMobile = mode === "mobile";



  pcModeBtn.classList.toggle("active", !isMobile);

  mobileModeBtn.classList.toggle("active", isMobile);



  pcControls.classList.toggle(

    "hiddenControlInfo",

    isMobile

  );



  mobileControlsInfo.classList.toggle(

    "hiddenControlInfo",

    !isMobile

  );



  mobileControls.classList.toggle(

    "hidden",

    !isMobile

  );



  if (!isMobile) {

    mouse.down = false;



    for (const k in keys) {

      keys[k] = false;

    }

  }

}



pcModeBtn.onclick = () => setControlMode("pc");

mobileModeBtn.onclick = () => setControlMode("mobile");



/* =========================

   KEYBOARD

========================= */



window.addEventListener("keydown", e => {

  keys[e.key.toLowerCase()] = true;



  if (

    [

      "w",

      "a",

      "s",

      "d",

      "e",

      "1",

      "2",

      "3",

      "4",

      "t",

      " "

    ].includes(e.key.toLowerCase())

  ) {

    e.preventDefault();

  }



  if (storyPlaying) {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      advanceStoryChapter();
    } else if (e.key === "Escape") {
      e.preventDefault();
      finishStoryCutscene();
    }
    return;
  }

  if (!game.running || game.dead) return;



  if (e.key === "Escape") {

    closeShop();

    return;

  }



  if (e.key.toLowerCase() === "t") {

    if (document.getElementById("shopMenu").classList.contains("hidden")) {

      deployBearTrap();

    }

    return;

  }



  if (e.key === "1") {

    selectWeapon("pistol");

  }



  if (e.key === "2") {

    selectWeapon("shotgun");

  }



  if (e.key === "3") {

    selectWeapon("rifle");

  }



  if (e.key === "4") {

    selectWeapon("minigun");

  }



  if (

    e.key.toLowerCase() === "e" &&

    document

      .getElementById("shopMenu")

      .classList.contains("hidden")

  ) {

    interact();

  }

});



window.addEventListener("keyup", e => {

  keys[e.key.toLowerCase()] = false;

});



/* =========================

   MOUSE

========================= */



canvas.addEventListener("mousemove", e => {

  const rect = canvas.getBoundingClientRect();



  mouse.x =

    (e.clientX - rect.left) * W / rect.width;



  mouse.y =

    (e.clientY - rect.top) * H / rect.height;

});



canvas.addEventListener("mousedown", e => {

  if (controlMode === "pc" && e.button === 0) {

    mouse.down = true;

  }

});



canvas.addEventListener("mouseup", e => {

  if (e.button === 0) {

    mouse.down = false;

  }

});



/* =========================

   ZOMBIE TARGETING

========================= */



function getNearestZombie() {

  let nearest = null;

  let nearestDist = Infinity;



  for (const z of game.zombies) {

    const dx = z.x - game.player.x;

    const dy = z.y - game.player.y;

    const dist = Math.hypot(dx, dy);



    if (dist < nearestDist) {

      nearestDist = dist;

      nearest = z;

    }

  }



  return nearest;

}



/* =========================

   MOBILE SHOOTING

========================= */



function mobileShootStart(e) {

  e.preventDefault();



  if (

    !game.running ||

    game.dead ||

    controlMode !== "mobile"

  ) {

    return;

  }



  document

    .getElementById("mobileShoot")

    .classList.add("pressed");



  mouse.down = true;



  const target = getNearestZombie();



  if (target) {

    mouse.x = target.x;

    mouse.y = target.y;

  } else {

    mouse.x =

      game.player.x +

      Math.cos(game.player.facing) * 400;



    mouse.y =

      game.player.y +

      Math.sin(game.player.facing) * 400;

  }



  shoot();

}



function mobileShootEnd(e) {

  e.preventDefault();



  document

    .getElementById("mobileShoot")

    .classList.remove("pressed");



  mouse.down = false;

}



const mobileShootBtn =

  document.getElementById("mobileShoot");



mobileShootBtn.addEventListener(

  "pointerdown",

  mobileShootStart

);



window.addEventListener(

  "pointerup",

  mobileShootEnd

);



window.addEventListener(

  "pointercancel",

  mobileShootEnd

);



/* =========================

   MOBILE USE

========================= */



document

  .getElementById("mobileUse")

  .addEventListener("pointerdown", e => {

    e.preventDefault();



    if (

      !game.running ||

      game.dead ||

      controlMode !== "mobile"

    ) {

      return;

    }



    const shopHidden =

      document

        .getElementById("shopMenu")

        .classList.contains("hidden");



    if (shopHidden) {

      if (

        isInsideZone(game.player, sellZone, 18) ||

        isInsideZone(game.player, shopZone, 18)

      ) {

        interact();

      } else {

        deployBearTrap();

      }

    } else {

      closeShop();

    }

  });



/* =========================

   MOBILE MOVEMENT

========================= */



for (

  const button of document.querySelectorAll(".dpad")

) {

  const key = button.dataset.key;



  const press = e => {

    e.preventDefault();



    if (controlMode !== "mobile") return;



    button.classList.add("pressed");

    keys[key] = true;

  };



  const release = e => {

    e.preventDefault();



    button.classList.remove("pressed");

    keys[key] = false;

  };



  button.addEventListener("pointerdown", press);

  button.addEventListener("pointerup", release);

  button.addEventListener("pointercancel", release);

  button.addEventListener("pointerleave", release);

}



window.addEventListener("blur", () => {

  mouse.down = false;



  for (const k in keys) {

    keys[k] = false;

  }

});



/* =========================

   WEAPONS

========================= */



function selectWeapon(id) {

  if (!game.ownedWeapons[id]) {

    showToast(

      `YOU DON'T OWN THE ${weapons[id].name.toUpperCase()}`

    );



    return;

  }



  game.selectedWeapon = id;

  updateUI();

}



/* =========================

   ZONES / HUT

========================= */



function isInsideZone(p, z, pad = 0) {

  return (

    p.x >= z.x - pad &&

    p.x <= z.x + z.w + pad &&

    p.y >= z.y - pad &&

    p.y <= z.y + z.h + pad

  );

}



function inHut() {

  return (

    game.player.x > hut.x - 10 &&

    game.player.x < hut.x + hut.w + 10 &&

    game.player.y > hut.y - 10 &&

    game.player.y < hut.y + hut.h + 10

  );

}



/* =========================

   INTERACTION

========================= */



function interact() {

  if (

    isInsideZone(game.player, sellZone, 18)

  ) {

    sellInventory();

    return;

  }



  if (

    isInsideZone(game.player, shopZone, 18)

  ) {

    openShop();

    return;

  }



  showToast(

    "Move into a station and press E."

  );

}



function openShop() {

  document

    .getElementById("shopMenu")

    .classList.remove("hidden");



  renderShop();

}



function closeShop() {

  document

    .getElementById("shopMenu")

    .classList.add("hidden");

}



/* =========================

   SHOP

========================= */



function buyItem(id) {

  const prices = {

    health: 20,

    shotgun: 30,

    rifle: 50,

    minigun: 150,

    bearTrap: 30,

    protectorRune: 270,

    shield: 50

  };



  const price = prices[id];



  if (game.money < price) {

    showToast("NOT ENOUGH MONEY");

    return;

  }



  if (id === "health") {

    if (game.health >= game.maxHealth) {

      showToast(

        "YOUR HEALTH IS ALREADY FULL"

      );

      return;

    }



    game.money -= price;

    game.health++;



    showToast("+1 HEART PURCHASED");

  } else if (id === "bearTrap") {

    game.money -= price;

    game.bearTraps++;

    showToast(`BEAR TRAP PURCHASED — ${game.bearTraps} READY`);

  } else if (id === "protectorRune") {

    if (game.protectorRune) {

      showToast("YOU ALREADY HAVE THE PROTECTOR RUNE");

      return;

    }



    game.money -= price;

    game.protectorRune = true;

    showToast("PROTECTOR RUNE ACTIVATED");

  } else if (id === "shield") {

    if (game.shieldHits > 0) {

      showToast(`SHIELD ALREADY ACTIVE — ${game.shieldHits} HITS LEFT`);

      return;

    }



    game.money -= price;

    game.shieldHits = game.shieldMaxHits;

    showToast("SHIELD EQUIPPED — 10 HITS");

  } else {

    if (game.ownedWeapons[id]) {

      showToast(

        "YOU ALREADY OWN THIS WEAPON"

      );

      return;

    }



    game.money -= price;

    game.ownedWeapons[id] = true;

    game.selectedWeapon = id;



    showToast(

      `${weapons[id].name.toUpperCase()} PURCHASED`

    );

  }



  renderShop();

  updateUI();

}



function renderShop() {

  const items = [

    {

      id: "health",

      icon: "♥",

      name: "MORE HEALTH",

      price: 20,

      desc: "+1 heart"

    },



    {

      id: "shotgun",

      icon: "🔫",

      name: "SHOTGUN",

      price: 30,

      desc: "7-pellet spread"

    },



    {

      id: "rifle",

      icon: "🎯",

      name: "RIFLE",

      price: 50,

      desc: "Powerful and accurate"

    },



    {

      id: "minigun",

      icon: "⚡",

      name: "MINIGUN",

      price: 150,

      desc: "Rapid automatic fire"

    },



    {

      id: "bearTrap",

      icon: "⛓",

      name: "BEAR TRAP",

      price: 30,

      desc: "Press T / USE to place • kills one zombie"

    },



    {

      id: "protectorRune",

      icon: "✦",

      name: "PROTECTOR RUNE",

      price: 270,

      desc: "Enemy attacks trigger a blast that kills nearby zombies"

    },



    {

      id: "shield",

      icon: "🛡",

      name: "SHIELD",

      price: 50,

      desc: "Blocks 10 hits, then breaks"

    }

  ];



  const container =

    document.getElementById("shopItems");



  container.innerHTML = "";



  for (const item of items) {

    const owned =

      item.id !== "health" &&

      (

        (["shotgun", "rifle", "minigun"].includes(item.id) && game.ownedWeapons[item.id]) ||

        (item.id === "protectorRune" && game.protectorRune)

      );



    const full =

      item.id === "health" &&

      game.health >= game.maxHealth;



    const shieldActive =

      item.id === "shield" &&

      game.shieldHits > 0;



    const b =

      document.createElement("button");



    b.className = "shopItem";



    b.disabled =

      owned ||

      full ||

      shieldActive ||

      game.money < item.price;



    b.innerHTML =

      `<span class="shopIcon">${item.icon}</span>` +

      `<span class="shopInfo">` +

      `<strong>${item.name}</strong>` +

      `<small>${

        owned

          ? "OWNED"

          : full

          ? "HEALTH FULL"

          : shieldActive

          ? `ACTIVE — ${game.shieldHits} HITS LEFT`

          : item.desc

      }</small>` +

      `</span>` +

      `<span class="shopPrice">${

        owned

          ? "✓"

          : shieldActive

          ? "ACTIVE"

          : "$" + item.price

      }</span>`;



    b.onclick = () =>

      buyItem(item.id);



    container.appendChild(b);

  }



  document.getElementById(

    "shopMoney"

  ).textContent = `$${game.money}`;

}



/* =========================

   SELL

========================= */



function sellInventory() {

  if (!game.inventory.length) {

    showToast("Your inventory is empty.");

    return;

  }



  let earned = 0;

  let count = 0;



  for (const stack of game.inventory) {

    earned +=

      stack.value * stack.amount;



    count += stack.amount;

  }



  game.money += earned;

  game.inventory = [];



  showToast(

    `SOLD ${count} LOOT — +$${earned}`

  );



  updateUI();

}



/* =========================

   AUTO BUY

========================= */



function buyNextUsefulItem() {

  const options = [

    ["health", 20],

    ["shotgun", 30],

    ["rifle", 50],

    ["minigun", 150],

    ["bearTrap", 30],

    ["protectorRune", 270],

    ["shield", 50]

  ];



  if (

    game.health < game.maxHealth &&

    game.money >= 20

  ) {

    game.money -= 20;



    game.health =

      Math.min(

        game.maxHealth,

        game.health + 1

      );



    showToast("+1 HEART");

    updateUI();



    return;

  }



  for (

    const [item, cost]

    of options.slice(1)

  ) {

    if (

      !game.ownedWeapons[item] &&

      game.money >= cost

    ) {

      game.money -= cost;

      game.ownedWeapons[item] = true;



      selectWeapon(item);



      showToast(

        `${weapons[item].name.toUpperCase()} PURCHASED`

      );



      updateUI();



      return;

    }

  }



  if (game.money < 20) {

    showToast(

      "NOT ENOUGH MONEY — BOOT = $1, GOLD = $10"

    );

  } else {

    showToast(

      "BUYABLE UPGRADES: HEALTH / NEW GUNS"

    );

  }

}



/* =========================

   LOOT

========================= */



function randomLoot() {

  const total =

    lootTypes.reduce(

      (s, x) => s + x.weight,

      0

    );



  let r =

    Math.random() * total;



  for (const loot of lootTypes) {

    r -= loot.weight;



    if (r <= 0) {

      return loot;

    }

  }



  return lootTypes[0];

}



function addLoot(loot) {

  const stack =

    game.inventory.find(

      item =>

        item.type === loot.type &&

        item.amount < MAX_STACK

    );



  if (stack) {

    stack.amount++;



    showToast(

      `${loot.name} +1 — ${stack.amount}/${MAX_STACK}`

    );



    updateUI();



    return true;

  }



  if (

    game.inventory.length >= MAX_SLOTS

  ) {

    showToast(

      "INVENTORY FULL — RETURN TO THE HUT"

    );



    return false;

  }



  game.inventory.push({

    type: loot.type,

    icon: loot.icon,

    name: loot.name,

    value: loot.value,

    amount: 1

  });



  showToast(

    `${loot.name} COLLECTED 1/${MAX_STACK}`

  );



  updateUI();



  return true;

}



/* =========================

   SHOOTING

========================= */



function shoot() {

  const now =

    performance.now();



  const gun =

    weapons[game.selectedWeapon];



  if (

    now - game.lastShot <

    gun.fireDelay

  ) {

    return;

  }



  game.lastShot = now;



  const angBase =

    Math.atan2(

      mouse.y - game.player.y,

      mouse.x - game.player.x

    );



  game.player.facing = angBase;



  for (

    let i = 0;

    i < gun.pellets;

    i++

  ) {

    const ang =

      angBase +

      (Math.random() - 0.5) *

        gun.spread;



    game.bullets.push({

      x:

        game.player.x +

        Math.cos(ang) * 18,



      y:

        game.player.y +

        Math.sin(ang) * 18,



      vx:

        Math.cos(ang) *

        gun.bulletSpeed,



      vy:

        Math.sin(ang) *

        gun.bulletSpeed,



      life:

        gun.range /

        gun.bulletSpeed,



      damage: gun.damage,

      color: gun.color

    });

  }



  const recoil =

    gun.name === "Shotgun"

      ? 2

      : 0.5;



  game.player.x -=

    Math.cos(angBase) *

    recoil;



  game.player.y -=

    Math.sin(angBase) *

    recoil;



  for (

    let i = 0;

    i <

    (gun.name === "Shotgun"

      ? 5

      : 2);

    i++

  ) {

    addParticle(

      game.player.x +

        Math.cos(angBase) *

        20,



      game.player.y +

        Math.sin(angBase) *

        20,



      gun.color,

      0.25

    );

  }

}



/* =========================

   ZOMBIE SPAWNING

========================= */



function spawnZombie() {

  const fromSide =

    Math.random() < 0.22;



  let x;

  let y;



  if (fromSide) {

    const side =

      Math.random() < 0.5

        ? -1

        : 1;



    x =

      side < 0

        ? 25

        : W - 25;



    y = Math.max(

      MIN_WORLD_Y,

      game.player.y +

        (Math.random() - 0.5) *

          750

    );

  } else {

    x =

      ROAD.x +

      25 +

      Math.random() *

        (ROAD.w - 50);



    y = Math.max(

      MIN_WORLD_Y,

      game.player.y -

        (300 +

          Math.random() *

            750)

    );

  }



  if (y > hut.y - 40) {

    y =

      hut.y -

      50 -

      Math.random() *

        250;

  }



  const hp =

    2 +

    Math.floor(

      game.elapsed / 35

    );



  const speed =

    44 +

    Math.random() * 19 +

    Math.min(

      game.elapsed * 0.15,

      24

    );



  game.zombies.push({

    x,

    y,

    hp,

    maxHp: hp,

    speed,

    radius: 15,

    hitFlash: 0,

    attackCooldown: 0,

    wobble:

      Math.random() *

      Math.PI *

      2

  });

}



/* =========================

   THE DECAYER BOSS

========================= */



function spawnBoss() {

  if (game.boss) return;



  const hp = Math.max(20, (2 + Math.floor(game.elapsed / 35)) * 50);

  const x = ROAD.x + ROAD.w / 2 + (Math.random() - 0.5) * 90;

  const y = Math.max(MIN_WORLD_Y + 60, game.player.y - 680);



  game.boss = {

    name: "The Decayer",

    x,

    y,

    hp,

    maxHp: hp,

    speed: 31,

    radius: 34,

    hitFlash: 0,

    attackCooldown: 0,

    attackTimer: 2.2,

    attack: null,

    wobble: 0,

    phase: Math.random() * Math.PI * 2,

    summonDone: false

  };



  showToast("THE DECAYER IS COMING...");



  for (let i = 0; i < 35; i++) {

    addParticle(

      game.boss.x + (Math.random() - 0.5) * 60,

      game.boss.y + (Math.random() - 0.5) * 90,

      Math.random() < 0.5 ? "#8d9191" : "#626666",

      0.8 + Math.random() * 0.8,

      20 + Math.random() * 35

    );

  }

}



function bossSummon() {

  if (!game.boss) return;



  for (let i = 0; i < 5; i++) {

    spawnZombie();

    const z = game.zombies[game.zombies.length - 1];

    if (z) {

      z.x = game.boss.x + (Math.random() - 0.5) * 150;

      z.y = game.boss.y + 45 + Math.random() * 90;

    }

  }



  for (let i = 0; i < 18; i++) {

    addParticle(

      game.boss.x,

      game.boss.y + 25,

      "#757979",

      0.5,

      45

    );

  }



  showToast("THE DECAYER SUMMONED 5 ZOMBIES!");

}



function startBossAttack() {

  if (!game.boss || game.boss.attack) return;



  const roll = Math.floor(Math.random() * 3);



  if (roll === 0) {

    game.boss.attack = { type: "summon", timer: 1.0 };

  } else if (roll === 1) {

    game.boss.attack = { type: "stomp", timer: 1.25, radius: 105 };

    game.screenShake = Math.max(game.screenShake, 8);

  } else {

    game.boss.attack = { type: "projectiles", timer: 0.7 };

  }

}



function bossExplodeProjectile(p) {

  p.exploded = true;



  for (let i = 0; i < 18; i++) {

    addParticle(

      p.x,

      p.y,

      i % 2 ? "#8c9090" : "#c3c6c6",

      0.45 + Math.random() * 0.35,

      35 + Math.random() * 55

    );

  }



  game.screenShake = Math.max(game.screenShake, 12);



  if (Math.hypot(game.player.x - p.x, game.player.y - p.y) <= p.radius) {

    hurtPlayer(1);

  }

}



function updateBoss(dt) {

  const b = game.boss;

  if (!b) return;



  b.hitFlash = Math.max(0, b.hitFlash - dt);

  b.attackCooldown = Math.max(0, b.attackCooldown - dt);

  b.wobble += dt * 5;



  const vx = game.player.x - b.x;

  const vy = game.player.y - b.y;

  const dist = Math.hypot(vx, vy) || 1;



  // The Decayer stays outside the hut just like the normal zombies.

  if (!inHut()) {

    b.x += (vx / dist) * b.speed * dt;

    b.y += (vy / dist) * b.speed * dt;

  } else {

    const push = b.x < hut.x + hut.w / 2 ? -1 : 1;

    b.x += push * b.speed * dt;

    b.y += ((hut.y - 45) - b.y) * dt * 2;

  }



  // Clamp the boss to the playable area and keep it on the road-ish zone.

  b.x = Math.max(28, Math.min(W - 28, b.x));

  b.y = Math.max(MIN_WORLD_Y, Math.min(MAX_WORLD_Y, b.y));



  // Constant decaying particles.

  if (Math.random() < 0.72) {

    addParticle(

      b.x + (Math.random() - 0.5) * 55,

      b.y - 5 + (Math.random() - 0.5) * 70,

      Math.random() < 0.5 ? "#8e9292" : "#5f6363",

      0.35 + Math.random() * 0.55,

      10 + Math.random() * 25

    );

  }



  if (!inHut() && dist < b.radius + 18 && b.attackCooldown <= 0) {

    hurtPlayer(1);

    b.attackCooldown = 0.95;

  }



  if (!b.attack) {

    b.attackTimer -= dt;



    if (b.attackTimer <= 0) {

      startBossAttack();

    }

  } else {

    // Keep a local reference so an attack can safely finish and

    // set b.attack = null without the rest of this block touching null.

    const attack = b.attack;

    attack.timer -= dt;



    if (attack.type === "summon") {

      if (attack.timer <= 0) {

        bossSummon();

        b.attack = null;

        b.attackTimer = 2.4 + Math.random() * 1.7;

      }

    } else if (attack.type === "stomp") {

      game.screenShake = Math.max(game.screenShake, 10);



      if (attack.timer <= 0) {

        const radius = attack.radius;



        for (let i = 0; i < 26; i++) {

          addParticle(

            b.x + (Math.random() - 0.5) * radius * 1.7,

            b.y + (Math.random() - 0.5) * radius * 1.7,

            i % 2 ? "#9b9e9e" : "#646868",

            0.35 + Math.random() * 0.4,

            35 + Math.random() * 65

          );

        }



        game.screenShake = Math.max(game.screenShake, 22);



        if (Math.hypot(game.player.x - b.x, game.player.y - b.y) <= radius) {

          hurtPlayer(1);

        }



        b.attack = null;

        b.attackTimer = 2.8 + Math.random() * 1.8;

      }

    } else if (attack.type === "projectiles") {

      if (attack.timer <= 0) {

        const base = Math.atan2(

          game.player.y - b.y,

          game.player.x - b.x

        );



        for (let i = 0; i < 5; i++) {

          const angle = base + (i - 2) * 0.22;

          const speed = 150 + Math.random() * 35;



          game.bossProjectiles.push({

            x: b.x,

            y: b.y,

            vx: Math.cos(angle) * speed,

            vy: Math.sin(angle) * speed,

            life: 1.15 + Math.random() * 0.45,

            radius: 52,

            exploded: false,

            spin: Math.random() * Math.PI * 2

          });

        }



        showToast("THE DECAYER LAUNCHED 5 EXPLOSIVE PROJECTILES!");

        b.attack = null;

        b.attackTimer = 2.5 + Math.random() * 1.5;

      }

    }

  }



  // Update the explosive projectiles.

  for (let i = game.bossProjectiles.length - 1; i >= 0; i--) {

    const p = game.bossProjectiles[i];



    if (p.exploded) {

      game.bossProjectiles.splice(i, 1);

      continue;

    }



    p.x += p.vx * dt;

    p.y += p.vy * dt;

    p.life -= dt;

    p.spin += dt * 8;



    if (p.life <= 0) {

      bossExplodeProjectile(p);

      game.bossProjectiles.splice(i, 1);

    }

  }

}



function killBoss() {

  const b = game.boss;

  if (!b) return;



  game.kills++;



  // Boss pays better: three loot drops.

  for (let i = 0; i < 3; i++) {

    const loot = randomLoot();

    game.drops.push({

      x: b.x + (Math.random() - 0.5) * 42,

      y: b.y + (Math.random() - 0.5) * 42,

      item: loot,

      bob: Math.random() * 6.28,

      pulse: 0

    });

  }



  for (let i = 0; i < 60; i++) {

    addParticle(

      b.x + (Math.random() - 0.5) * 70,

      b.y + (Math.random() - 0.5) * 90,

      i % 3 === 0 ? "#c4c7c7" : "#747878",

      0.7 + Math.random() * 0.8,

      45 + Math.random() * 80

    );

  }



  game.screenShake = 26;

  game.boss = null;

  game.bossProjectiles = [];

  showToast("THE DECAYER HAS FALLEN!");

}



function drawBossProjectiles() {

  for (const p of game.bossProjectiles) {

    ctx.save();

    ctx.translate(p.x, p.y);

    ctx.rotate(p.spin);



    ctx.fillStyle = "rgba(190,195,195,.24)";

    ctx.fillRect(-10, -10, 20, 20);



    ctx.fillStyle = "#aeb2b2";

    ctx.fillRect(-5, -5, 10, 10);



    ctx.fillStyle = "#505454";

    ctx.fillRect(-2, -9, 4, 18);

    ctx.fillRect(-9, -2, 18, 4);



    ctx.restore();

  }

}



function drawBoss() {

  const b = game.boss;

  if (!b) return;



  // Stomp warning ring.

  if (b.attack && b.attack.type === "stomp") {

    const pulse = 1 + Math.sin(performance.now() / 90) * 0.045;

    ctx.save();

    ctx.strokeStyle = "rgba(255,70,70,.95)";

    ctx.fillStyle = "rgba(255,45,45,.10)";

    ctx.lineWidth = 4;

    ctx.beginPath();

    ctx.arc(b.x, b.y, b.attack.radius * pulse, 0, Math.PI * 2);

    ctx.fill();

    ctx.stroke();

    ctx.restore();

  }



  ctx.save();

  ctx.translate(b.x, b.y);



  const wobble = Math.sin(b.wobble) * 2;



  ctx.fillStyle = "rgba(0,0,0,.42)";

  ctx.fillRect(-30, 26, 60, 10);



  // Legs.

  ctx.fillStyle = b.hitFlash > 0 ? "#d0d0d0" : "#454949";

  ctx.fillRect(-21, 18 + wobble, 15, 28);

  ctx.fillRect(6, 18 - wobble, 15, 28);



  // Huge decaying torso.

  ctx.fillStyle = b.hitFlash > 0 ? "#ededed" : "#707575";

  ctx.fillRect(-31, -17, 62, 42);



  // Rotting holes / patches.

  ctx.fillStyle = "#3c4141";

  ctx.fillRect(-26, -9, 12, 10);

  ctx.fillRect(13, -2, 11, 15);

  ctx.fillRect(-8, 8, 13, 10);

  ctx.fillRect(-28, 15, 7, 7);



  // Head.

  ctx.fillStyle = b.hitFlash > 0 ? "#f0f0f0" : "#898e8e";

  ctx.fillRect(-25, -56, 50, 40);



  ctx.fillStyle = "#555a5a";

  ctx.fillRect(-27, -52, 8, 22);

  ctx.fillRect(19, -44, 9, 20);

  ctx.fillRect(-9, -18, 13, 6);

  ctx.fillRect(11, -31, 7, 5);



  // Face.

  ctx.fillStyle = "#242828";

  ctx.fillRect(-15, -42, 10, 8);

  ctx.fillRect(7, -42, 10, 8);

  ctx.fillRect(-5, -27, 15, 5);



  ctx.fillStyle = "#d84a4a";

  ctx.fillRect(-12, -40, 4, 4);

  ctx.fillRect(10, -40, 4, 4);



  // Massive arms.

  ctx.strokeStyle = b.hitFlash > 0 ? "#d7d7d7" : "#606565";

  ctx.lineWidth = 10;

  ctx.beginPath();

  ctx.moveTo(-30, -8);

  ctx.lineTo(-50, 23 + wobble);

  ctx.moveTo(30, -8);

  ctx.lineTo(50, 23 - wobble);

  ctx.stroke();



  // Boss title.

  ctx.textAlign = "center";

  ctx.font = "bold 13px Courier New";

  ctx.fillStyle = "#d7d7d7";

  ctx.fillText("THE DECAYER", 0, -70);



  // Boss HP bar.

  const bw = 82;

  ctx.fillStyle = "#161616";

  ctx.fillRect(-bw / 2, -82, bw, 8);

  ctx.fillStyle = "#aaa";

  ctx.fillRect(-bw / 2, -82, bw * Math.max(0, b.hp / b.maxHp), 8);

  ctx.strokeStyle = "#222";

  ctx.lineWidth = 2;

  ctx.strokeRect(-bw / 2, -82, bw, 8);



  ctx.restore();

}





/* =========================

   SURVIVAL GEAR

========================= */



function registerZombieKill() {

  game.kills++;



  // Keep every kill source consistent: bullets, traps, and the rune

  // should all be able to trigger the Decayer milestone.

  if (game.kills % 30 === 0 && !game.boss) {

    spawnBoss();

  }

}



function killZombieAtIndex(index, reason = "BEAR TRAP") {

  const z = game.zombies[index];

  if (!z) return;



  registerZombieKill();



  const loot = randomLoot();

  game.drops.push({

    x: z.x,

    y: z.y,

    item: loot,

    bob: Math.random() * 6.28,

    pulse: 0

  });



  for (let p = 0; p < 12; p++) {

    addParticle(

      z.x,

      z.y,

      p % 2 ? "#b9b0a0" : "#8d6b44",

      0.5,

      24

    );

  }



  game.screenShake = Math.max(game.screenShake, 5);

  game.zombies.splice(index, 1);



  showToast(`${reason} — ZOMBIE KILLED`);

}



function deployBearTrap() {

  if (!game.running || game.dead) return;



  if (game.bearTraps <= 0) {

    showToast("NO BEAR TRAPS READY");

    return;

  }



  if (inHut()) {

    showToast("YOU CAN'T PLACE A TRAP INSIDE THE SAFE HUT");

    return;

  }



  const overlappingTrap = game.traps.some(

    trap => Math.hypot(trap.x - game.player.x, trap.y - game.player.y) < 28

  );



  if (overlappingTrap) {

    showToast("TOO CLOSE TO ANOTHER TRAP");

    return;

  }



  game.bearTraps--;



  game.traps.push({

    x: game.player.x,

    y: game.player.y,

    armed: true

  });



  for (let i = 0; i < 8; i++) {

    addParticle(

      game.player.x,

      game.player.y,

      "#b7b0a2",

      0.35,

      18

    );

  }



  showToast(`BEAR TRAP PLACED — ${game.bearTraps} LEFT`);

}



function updateBearTraps() {

  for (let ti = game.traps.length - 1; ti >= 0; ti--) {

    const trap = game.traps[ti];



    if (!trap.armed) continue;



    for (let zi = game.zombies.length - 1; zi >= 0; zi--) {

      const z = game.zombies[zi];

      if (!z) continue;



      if (

        Math.hypot(

          z.x - trap.x,

          z.y - trap.y

        ) < z.radius + 11

      ) {

        trap.armed = false;

        killZombieAtIndex(zi, "BEAR TRAP");



        for (let p = 0; p < 16; p++) {

          addParticle(

            trap.x,

            trap.y,

            p % 2 ? "#d0c7b7" : "#6e6658",

            0.5,

            35

          );

        }



        game.screenShake = Math.max(game.screenShake, 9);

        game.traps.splice(ti, 1);

        break;

      }

    }

  }

}



function protectorBlast() {

  if (!game.protectorRune) return;



  const radius = 135;

  let killed = 0;



  for (let i = game.zombies.length - 1; i >= 0; i--) {

    const z = game.zombies[i];



    if (

      Math.hypot(

        z.x - game.player.x,

        z.y - game.player.y

      ) <= radius

    ) {

      registerZombieKill();



      const loot = randomLoot();

      game.drops.push({

        x: z.x,

        y: z.y,

        item: loot,

        bob: Math.random() * 6.28,

        pulse: 0

      });



      for (let p = 0; p < 8; p++) {

        addParticle(

          z.x,

          z.y,

          p % 2 ? "#e5d98b" : "#fff3aa",

          0.45,

          28

        );

      }



      game.zombies.splice(i, 1);

      killed++;

    }

  }



  for (let i = 0; i < 42; i++) {

    const a = Math.random() * Math.PI * 2;

    const dist = 10 + Math.random() * radius;



    addParticle(

      game.player.x + Math.cos(a) * dist,

      game.player.y + Math.sin(a) * dist,

      i % 2 ? "#f0d96a" : "#fff8c8",

      0.55,

      55

    );

  }



  game.screenShake = Math.max(game.screenShake, 15);

  showToast(

    killed

      ? `PROTECTOR RUNE BLAST — ${killed} ZOMBIES DESTROYED`

      : "PROTECTOR RUNE BLAST"

  );

}



function drawTraps() {

  for (const trap of game.traps) {

    ctx.save();

    ctx.translate(trap.x, trap.y);



    ctx.fillStyle = "rgba(0,0,0,.32)";

    ctx.fillRect(-16, 9, 32, 7);



    ctx.fillStyle = "#575757";

    ctx.fillRect(-16, -4, 32, 8);



    ctx.fillStyle = "#c8c8c8";

    ctx.fillRect(-14, -10, 5, 7);

    ctx.fillRect(-3, -10, 6, 7);

    ctx.fillRect(9, -10, 5, 7);



    ctx.fillStyle = "#9d8f69";

    ctx.fillRect(-6, -2, 12, 8);



    ctx.fillStyle = "#252525";

    ctx.fillRect(-2, 0, 4, 4);



    ctx.restore();

  }

}



/* =========================

   DAMAGE / DEATH

========================= */



function hurtPlayer(amount) {

  if (

    game.player.hurtTimer > 0 ||

    game.dead

  ) {

    return;

  }



  game.player.hurtTimer = 0.8;



  // The Protector Rune reacts whenever an enemy attacks.

  protectorBlast();



  // The shield absorbs the hit before health is lost.

  if (game.shieldHits > 0) {

    game.shieldHits--;



    addParticle(

      game.player.x,

      game.player.y,

      "#a8d8ff",

      0.55,

      24

    );



    game.screenShake = Math.max(game.screenShake, 6);



    if (game.shieldHits <= 0) {

      showToast("SHIELD BROKE!");

    } else {

      showToast(`SHIELD BLOCKED THE HIT — ${game.shieldHits} LEFT`);

    }



    updateUI();

    return;

  }



  game.health -= amount;



  addParticle(

    game.player.x,

    game.player.y,

    "#ff4f4f",

    0.45,

    15

  );



  if (game.health <= 0) {

    die();

  }



  updateUI();

}



function die() {

  game.dead = true;

  game.running = false;

  mouse.down = false;



  /* STOP MUSIC WHEN PLAYER DIES */

  stopMusic();



  document.getElementById(

    "deathStats"

  ).textContent =

    `You survived ${Math.floor(

      game.elapsed

    )} seconds and killed ${

      game.kills

    } zombies.`;



  document

    .getElementById("deathScreen")

    .classList.remove("hidden");

}



/* =========================

   BUG CHECKS / SAFETY

========================= */



function runBugChecks() {

  // Remove accidental invalid objects instead of letting one bad object

  // crash the entire frame loop. These checks run only once per second.

  game.zombies = game.zombies.filter(z => z &&

    Number.isFinite(z.x) && Number.isFinite(z.y) &&

    Number.isFinite(z.hp) && Number.isFinite(z.radius)

  );



  game.bullets = game.bullets.filter(b => b &&

    Number.isFinite(b.x) && Number.isFinite(b.y) &&

    Number.isFinite(b.life)

  );



  game.traps = game.traps.filter(trap => trap &&

    Number.isFinite(trap.x) && Number.isFinite(trap.y) && trap.armed

  );



  game.drops = game.drops.filter(d => d && d.item &&

    Number.isFinite(d.x) && Number.isFinite(d.y)

  );



  if (!Number.isFinite(game.money) || game.money < 0) {

    game.money = Math.max(0, Number.isFinite(game.money) ? game.money : 0);

  }



  if (!Number.isFinite(game.health)) {

    game.health = Math.max(0, game.maxHealth);

  }



  if (!Number.isFinite(game.shieldHits) || game.shieldHits < 0) {

    game.shieldHits = 0;

  }



  if (!Array.isArray(game.inventory)) {

    game.inventory = [];

  }



  // Enforce the inventory rules if a bad state ever slips through.

  game.inventory = game.inventory

    .filter(item => item && Number.isFinite(item.amount) && item.amount > 0)

    .slice(0, MAX_SLOTS);



  for (const item of game.inventory) {

    item.amount = Math.min(MAX_STACK, Math.max(1, Math.floor(item.amount)));

  }

}



/* =========================

   UPDATE

========================= */



function update(dt) {

  if (

    !game.running ||

    game.dead

  ) {

    return;

  }



  game.elapsed += dt;



  game.bugCheckTimer += dt;

  if (game.bugCheckTimer >= 1) {

    game.bugCheckTimer = 0;

    runBugChecks();

  }



  game.player.hurtTimer =

    Math.max(

      0,

      game.player.hurtTimer - dt

    );



  const speedBoost =

    keys["shift"]

      ? 1.25

      : 1;



  let dx =

    (keys["d"] ? 1 : 0) -

    (keys["a"] ? 1 : 0);



  let dy =

    (keys["s"] ? 1 : 0) -

    (keys["w"] ? 1 : 0);



  if (dx || dy) {

    const len =

      Math.hypot(dx, dy) ||

      1;



    dx /= len;

    dy /= len;



    const moveSpeed =

      game.player.speed *

      speedBoost;



    game.player.x +=

      dx *

      moveSpeed *

      dt;



    game.player.y +=

      dy *

      moveSpeed *

      dt;

  }



  game.player.x =

    Math.max(

      18,

      Math.min(

        W - 18,

        game.player.x

      )

    );



  game.player.y =

    Math.max(

      MIN_WORLD_Y,

      Math.min(

        MAX_WORLD_Y,

        game.player.y

      )

    );



  if (

    controlMode === "mobile"

  ) {

    const target =

      getNearestZombie();



    if (target) {

      mouse.x = target.x;

      mouse.y = target.y;

    } else {

      mouse.x =

        game.player.x +

        Math.cos(

          game.player.facing

        ) *

          400;



      mouse.y =

        game.player.y +

        Math.sin(

          game.player.facing

        ) *

          400;

    }

  }



  game.player.facing =

    Math.atan2(

      mouse.y -

        game.player.y,

      mouse.x -

        game.player.x

    );



  if (mouse.down) {

    shoot();

  }



  game.spawnTimer -= dt;



  game.spawnRate =

    Math.max(

      0.42,

      1.35 -

        game.elapsed *

          0.0055

    );



  if (

    game.spawnTimer <= 0

  ) {

    const currentNear =

      game.zombies.length;



    if (currentNear < 22) {

      spawnZombie();

    }



    game.spawnTimer =

      game.spawnRate;

  }



  /* =========================

     BULLETS

  ========================= */



  for (

    let i =

      game.bullets.length - 1;

    i >= 0;

    i--

  ) {

    const b =

      game.bullets[i];



    b.x += b.vx * dt;

    b.y += b.vy * dt;

    b.life -= dt;



    let hit = false;



    if (

      b.life <= 0 ||

      b.x < -20 ||

      b.x > W + 20 ||

      b.y < -30 ||

      b.y > H + 30

    ) {

      game.bullets.splice(i, 1);

      continue;

    }



    for (

      let j =

        game.zombies.length - 1;

      j >= 0;

      j--

    ) {

      const z =

        game.zombies[j];



      if (!z) continue;



      if (

        Math.hypot(

          b.x - z.x,

          b.y - z.y

        ) <

        z.radius + 3

      ) {

        z.hp -= b.damage;

        z.hitFlash = 0.12;



        addParticle(

          b.x,

          b.y,

          "#fff",

          0.2,

          6

        );



        hit = true;



        if (z.hp <= 0) {

          registerZombieKill();



          const loot =

            randomLoot();



          game.drops.push({

            x: z.x,

            y: z.y,

            item: loot,

            bob:

              Math.random() *

              6.28,

            pulse: 0

          });



          for (

            let p = 0;

            p < 8;

            p++

          ) {

            addParticle(

              z.x,

              z.y,

              "#a33",

              0.5,

              10

            );

          }



          game.zombies.splice(

            j,

            1

          );

        }



        break;

      }

    }



    if (hit) {

      game.bullets.splice(i, 1);

    }

  }



  /* =========================

     BOSS

  ========================= */



  if (game.boss) {

    // Check each still-existing bullet against The Decayer.

    for (let bi = game.bullets.length - 1; bi >= 0; bi--) {

      const b = game.bullets[bi];

      const boss = game.boss;

      if (!b || !boss) continue;



      if (Math.hypot(b.x - boss.x, b.y - boss.y) < boss.radius + 5) {

        boss.hp -= b.damage;

        boss.hitFlash = 0.12;



        addParticle(b.x, b.y, "#fff", 0.2, 7);

        game.bullets.splice(bi, 1);



        if (boss.hp <= 0) {

          killBoss();

          break;

        }

      }

    }

  }



  /* =========================

     ZOMBIES

  ========================= */



  // Work from a snapshot because the Protector Rune can remove

  // zombies while this loop is running. This prevents stale array

  // indexes from turning into undefined zombie objects.

  const zombiesThisFrame = [...game.zombies];



  for (const z of zombiesThisFrame) {

    if (!game.zombies.includes(z)) continue;



    z.hitFlash =

      Math.max(

        0,

        z.hitFlash - dt

      );



    z.attackCooldown =

      Math.max(

        0,

        z.attackCooldown - dt

      );



    z.wobble +=

      dt * 7;



    const vx =

      game.player.x -

      z.x;



    const vy =

      game.player.y -

      z.y;



    const dist =

      Math.hypot(

        vx,

        vy

      ) || 1;



    let zx = vx / dist;

    let zy = vy / dist;



    const targetInHut =

      inHut() ||

      isInsideZone(

        game.player,

        hut,

        0

      );



    if (

      z.y >

        hut.y - 22 &&

      z.x >

        hut.x - 20 &&

      z.x <

        hut.x +

          hut.w +

          20

    ) {

      if (

        z.x <

        hut.x +

          hut.w / 2

      ) {

        zx = -1;

      } else {

        zx = 1;

      }



      zy *= 0.2;

    }



    z.x +=

      zx *

      z.speed *

      dt;



    z.y +=

      zy *

      z.speed *

      dt;



    if (

      !inHut() &&

      dist <

        z.radius + 13 &&

      z.attackCooldown <= 0

    ) {

      hurtPlayer(1);

      z.attackCooldown =

        0.7;

    }



    if (

      z.x > hut.x &&

      z.x <

        hut.x +

          hut.w &&

      z.y > hut.y &&

      z.y <

        hut.y +

          hut.h

    ) {

      const pushLeft =

        Math.abs(

          z.x -

            hut.x

        );



      const pushRight =

        Math.abs(

          z.x -

            (hut.x +

              hut.w)

        );



      z.x =

        pushLeft <

        pushRight

          ? hut.x - 18

          : hut.x +

              hut.w +

              18;

    }



    if (

      z.x < -60 ||

      z.x >

        W + 60 ||

      z.y < -80 ||

      z.y >

        MAX_WORLD_Y +

          100

    ) {

      const index = game.zombies.indexOf(z);

      if (index !== -1) {

        game.zombies.splice(index, 1);

      }

    }

  }



  /* =========================

     BEAR TRAPS

  ========================= */



  updateBearTraps();



  /* =========================

     BOSS UPDATE

  ========================= */



  if (game.boss) {

    updateBoss(dt);

  }



  /* =========================

     LOOT PICKUP

  ========================= */



  for (

    let i =

      game.drops.length - 1;

    i >= 0;

    i--

  ) {

    const d =

      game.drops[i];



    d.bob +=

      dt * 3;



    d.pulse += dt;



    if (

      Math.hypot(

        game.player.x -

          d.x,

        game.player.y -

          d.y

      ) < 25

    ) {

      if (

        addLoot(d.item)

      ) {

        game.drops.splice(

          i,

          1

        );

      }

    }

  }



  updateParticles(dt);

  updateUI();

}



/* =========================

   PARTICLES

========================= */



function addParticle(

  x,

  y,

  color,

  life = 0.35,

  speed = 12

) {

  const a =

    Math.random() *

    Math.PI *

    2;



  game.particles.push({

    x,

    y,



    vx:

      Math.cos(a) *

      speed *

      (0.5 +

        Math.random()),



    vy:

      Math.sin(a) *

      speed *

      (0.5 +

        Math.random()),



    color,

    life,

    maxLife: life,



    size:

      2 +

      Math.random() *

        3

  });

}



function updateParticles(dt) {

  for (

    let i =

      game.particles.length - 1;

    i >= 0;

    i--

  ) {

    const p =

      game.particles[i];



    p.life -= dt;



    p.x +=

      p.vx * dt;



    p.y +=

      p.vy * dt;



    p.vx *= 0.97;

    p.vy *= 0.97;



    if (p.life <= 0) {

      game.particles.splice(

        i,

        1

      );

    }

  }

}



/* =========================

   DRAW

========================= */



function draw() {

  ctx.clearRect(

    0,

    0,

    W,

    H

  );



  if (game.screenShake > 0) {

    const shake = game.screenShake;

    ctx.save();

    ctx.translate(

      (Math.random() - 0.5) * shake,

      (Math.random() - 0.5) * shake

    );

  }



  drawWorld();

  drawRoadside();

  drawHut();

  drawDrops();

  drawTraps();

  drawZombies();

  drawBoss();

  drawBullets();

  drawBossProjectiles();

  drawPlayer();

  drawParticles();

  drawCrosshair();



  const g =

    ctx.createRadialGradient(

      W / 2,

      H / 2,

      150,

      W / 2,

      H / 2,

      600

    );



  g.addColorStop(

    0,

    "rgba(0,0,0,0)"

  );



  g.addColorStop(

    1,

    "rgba(0,0,0,.38)"

  );



  ctx.fillStyle = g;

  ctx.fillRect(

    0,

    0,

    W,

    H

  );



  if (

    game.player.hurtTimer >

    0

  ) {

    ctx.fillStyle =

      `rgba(255,0,0,${game.player.hurtTimer * 0.15})`;



    ctx.fillRect(

      0,

      0,

      W,

      H

    );

  }



  if (game.screenShake > 0) {

    ctx.restore();

    game.screenShake = Math.max(0, game.screenShake - 1.6);

  }

}



/* =========================

   WORLD

========================= */



function drawWorld() {

  ctx.fillStyle =

    "#4c5a3d";



  ctx.fillRect(

    0,

    0,

    W,

    H

  );



  for (

    let y = 0;

    y < H;

    y += 26

  ) {

    for (

      let x = 0;

      x < W;

      x += 26

    ) {

      const seed =

        Math.sin(

          (x *

            12.9898 +

            y *

              78.233) *

            0.013

        ) *

        43758.5453;



      const r =

        seed -

        Math.floor(seed);



      if (r > 0.55) {

        ctx.fillStyle =

          r > 0.8

            ? "#465536"

            : "#536243";



        ctx.fillRect(

          x +

            (r * 16) |

              0,



          y +

            (r * 9) |

              0,



          3,

          2

        );

      }

    }

  }



  ctx.fillStyle =

    "#4a4a4a";



  ctx.fillRect(

    ROAD.x,

    0,

    ROAD.w,

    H

  );



  ctx.fillStyle =

    "#2b2b2b";



  ctx.fillRect(

    ROAD.x,

    0,

    8,

    H

  );



  ctx.fillRect(

    ROAD.x +

      ROAD.w -

      8,

    0,

    8,

    H

  );



  ctx.fillStyle =

    "#b9a85d";



  for (

    let y = -30;

    y < H;

    y += 58

  ) {

    ctx.fillRect(

      W / 2 - 3,

      y,

      6,

      30

    );

  }



  ctx.fillStyle =

    "#8d8d8d";



  for (

    let y = 12;

    y < H;

    y += 80

  ) {

    ctx.fillRect(

      ROAD.x - 20,

      y,

      8,

      18

    );



    ctx.fillRect(

      ROAD.x +

        ROAD.w +

        12,

      y + 30,

      8,

      18

    );

  }

}



/* =========================

   ROADSIDE

========================= */



function drawRoadside() {

  const objs = [

    {

      x: 340,

      y: 140,

      t: "rock"

    },



    {

      x: 820,

      y: 160,

      t: "rock"

    },



    {

      x: 360,

      y: 380,

      t: "tree"

    },



    {

      x: 780,

      y: 300,

      t: "tree"

    },



    {

      x: 330,

      y: 530,

      t: "crate"

    },



    {

      x: 850,

      y: 510,

      t: "crate"

    }

  ];



  for (const o of objs) {

    if (o.t === "rock") {

      ctx.fillStyle =

        "#5d625d";



      ctx.fillRect(

        o.x - 9,

        o.y - 6,

        18,

        12

      );



      ctx.fillStyle =

        "#737a72";



      ctx.fillRect(

        o.x - 4,

        o.y - 9,

        8,

        4

      );

    } else if (

      o.t === "tree"

    ) {

      ctx.fillStyle =

        "#40362b";



      ctx.fillRect(

        o.x - 6,

        o.y,

        12,

        28

      );



      ctx.fillStyle =

        "#243922";



      ctx.fillRect(

        o.x - 20,

        o.y - 16,

        40,

        30

      );



      ctx.fillStyle =

        "#314a29";



      ctx.fillRect(

        o.x - 26,

        o.y - 6,

        52,

        20

      );

    } else {

      ctx.fillStyle =

        "#705438";



      ctx.fillRect(

        o.x - 18,

        o.y - 14,

        36,

        28

      );



      ctx.strokeStyle =

        "#312517";



      ctx.lineWidth = 3;



      ctx.strokeRect(

        o.x - 18,

        o.y - 14,

        36,

        28

      );



      ctx.beginPath();



      ctx.moveTo(

        o.x - 14,

        o.y - 10

      );



      ctx.lineTo(

        o.x + 14,

        o.y + 10

      );



      ctx.moveTo(

        o.x + 14,

        o.y - 10

      );



      ctx.lineTo(

        o.x - 14,

        o.y + 10

      );



      ctx.stroke();

    }

  }

}



/* =========================

   HUT

========================= */



function drawHut() {

  ctx.fillStyle =

    "rgba(0,0,0,.3)";



  ctx.fillRect(

    hut.x + 8,

    hut.y + 8,

    hut.w,

    hut.h

  );



  ctx.fillStyle =

    "#7d5a3d";



  ctx.fillRect(

    hut.x,

    hut.y,

    hut.w,

    hut.h

  );



  ctx.strokeStyle =

    "#4f3726";



  ctx.lineWidth = 2;



  for (

    let x =

      hut.x + 10;

    x < hut.x + hut.w;

    x += 22

  ) {

    ctx.beginPath();



    ctx.moveTo(

      x,

      hut.y

    );



    ctx.lineTo(

      x,

      hut.y +

        hut.h

    );



    ctx.stroke();

  }



  ctx.fillStyle =

    "#352a26";



  ctx.beginPath();



  ctx.moveTo(

    hut.x - 18,

    hut.y + 8

  );



  ctx.lineTo(

    hut.x + 24,

    hut.y - 30

  );



  ctx.lineTo(

    hut.x +

      hut.w -

      24,

    hut.y - 30

  );



  ctx.lineTo(

    hut.x +

      hut.w +

      18,

    hut.y + 8

  );



  ctx.closePath();

  ctx.fill();



  ctx.fillStyle =

    "#2a221e";



  ctx.fillRect(

    hut.x +

      hut.w / 2 -

      18,

    hut.y + 50,

    36,

    80

  );



  ctx.fillStyle =

    "#92734d";



  ctx.fillRect(

    hut.x +

      hut.w / 2 +

      10,

    hut.y + 88,

    5,

    5

  );



  ctx.strokeStyle =

    "#f2d279";



  ctx.lineWidth = 3;



  ctx.strokeRect(

    hut.x + 3,

    hut.y + 3,

    hut.w - 6,

    hut.h - 6

  );



  ctx.fillStyle =

    "#275c34";



  ctx.fillRect(

    sellZone.x,

    sellZone.y,

    sellZone.w,

    sellZone.h

  );



  ctx.fillStyle =

    "#d8f1d5";



  ctx.font =

    "bold 12px Courier New";



  ctx.textAlign = "center";



  ctx.fillText(

    "SELL",

    sellZone.x +

      sellZone.w / 2,

    sellZone.y + 27

  );



  ctx.font =

    "10px Courier New";



  ctx.fillText(

    "E",

    sellZone.x +

      sellZone.w / 2,

    sellZone.y + 44

  );



  ctx.fillStyle =

    "#3f4f72";



  ctx.fillRect(

    shopZone.x,

    shopZone.y,

    shopZone.w,

    shopZone.h

  );



  ctx.fillStyle =

    "#dbe4ff";



  ctx.font =

    "bold 12px Courier New";



  ctx.fillText(

    "BUY",

    shopZone.x +

      shopZone.w / 2,

    shopZone.y + 27

  );



  ctx.font =

    "10px Courier New";



  ctx.fillText(

    "E",

    shopZone.x +

      shopZone.w / 2,

    shopZone.y + 44

  );



  ctx.fillStyle =

    "#fff";



  ctx.font =

    "bold 11px Courier New";



  ctx.fillText(

    "SAFE HUT",

    hut.x +

      hut.w / 2,

    hut.y - 10

  );



  ctx.textAlign =

    "left";

}



/* =========================

   DROPS

========================= */



function drawDrops() {

  for (

    const d of game.drops

  ) {

    const bob =

      Math.sin(d.bob) *

      3;



    ctx.save();



    ctx.translate(

      d.x,

      d.y + bob

    );



    const glow =

      7 +

      Math.sin(

        d.pulse * 5

      ) *

        2;



    ctx.fillStyle =

      d.item.type === "gold"

        ? "rgba(255,215,50,.28)"

        : "rgba(255,255,255,.08)";



    ctx.beginPath();



    ctx.arc(

      0,

      0,

      glow,

      0,

      Math.PI * 2

    );



    ctx.fill();



    ctx.font =

      "22px Arial";



    ctx.textAlign =

      "center";



    ctx.fillText(

      d.item.icon,

      0,

      8

    );



    ctx.font =

      "9px Courier New";



    ctx.fillStyle =

      "#fff";



    ctx.fillText(

      d.item.name,

      0,

      22

    );



    ctx.restore();

  }

}



/* =========================

   ZOMBIES

========================= */



function drawZombies() {

  for (

    const z of game.zombies

  ) {

    ctx.save();



    ctx.translate(

      z.x,

      z.y

    );



    const wiggle =

      Math.sin(

        z.wobble

      ) * 2;



    ctx.fillStyle =

      "rgba(0,0,0,.35)";



    ctx.fillRect(

      -13,

      10,

      26,

      7

    );



    ctx.fillStyle =

      "#293226";



    ctx.fillRect(

      -10,

      8 + wiggle,

      7,

      12

    );



    ctx.fillRect(

      3,

      8 - wiggle,

      7,

      12

    );



    ctx.fillStyle =

      z.hitFlash > 0

        ? "#f2b1a5"

        : "#57704e";



    ctx.fillRect(

      -12,

      -6,

      24,

      18

    );



    ctx.fillStyle =

      z.hitFlash > 0

        ? "#ffd0be"

        : "#7d936e";



    ctx.fillRect(

      -10,

      -19,

      20,

      17

    );



    ctx.fillStyle =

      "#293026";



    ctx.fillRect(

      -11,

      -22,

      22,

      5

    );



    ctx.fillStyle =

      "#d93636";



    ctx.fillRect(

      -6,

      -15,

      3,

      3

    );



    ctx.fillRect(

      4,

      -15,

      3,

      3

    );



    ctx.strokeStyle =

      "#6f8660";



    ctx.lineWidth = 5;



    ctx.beginPath();



    ctx.moveTo(

      -12,

      -1

    );



    ctx.lineTo(

      -21,

      7 + wiggle

    );



    ctx.moveTo(

      12,

      -1

    );



    ctx.lineTo(

      21,

      7 - wiggle

    );



    ctx.stroke();



    const bw = 30;



    ctx.fillStyle =

      "#1a1a1a";



    ctx.fillRect(

      -bw / 2,

      -29,

      bw,

      4

    );



    ctx.fillStyle =

      "#d55";



    ctx.fillRect(

      -bw / 2,

      -29,

      bw *

        (z.hp /

          z.maxHp),

      4

    );



    ctx.restore();

  }

}



/* =========================

   BULLETS

========================= */



function drawBullets() {

  for (

    const b of game.bullets

  ) {

    ctx.fillStyle =

      b.color;



    ctx.fillRect(

      b.x - 2,

      b.y - 2,

      4,

      4

    );

  }

}



/* =========================

   PLAYER

========================= */



function drawPlayer() {

  const p =

    game.player;



  ctx.save();



  ctx.translate(

    p.x,

    p.y

  );



  ctx.rotate(

    p.facing

  );



  ctx.fillStyle =

    "rgba(0,0,0,.4)";



  ctx.fillRect(

    -11,

    10,

    23,

    7

  );



  ctx.fillStyle =

    "#2d5b8a";



  ctx.fillRect(

    -11,

    -2,

    22,

    18

  );



  ctx.fillStyle =

    "#d9a77a";



  ctx.fillRect(

    -9,

    -17,

    18,

    16

  );



  ctx.fillStyle =

    "#2b211d";



  ctx.fillRect(

    -10,

    -20,

    20,

    6

  );



  ctx.fillStyle =

    "#d9a77a";



  ctx.fillRect(

    1,

    -1,

    18,

    6

  );



  ctx.fillStyle =

    "#222";



  if (

    game.selectedWeapon ===

    "minigun"

  ) {

    ctx.fillRect(

      8,

      -6,

      22,

      8

    );



    ctx.fillRect(

      20,

      -9,

      13,

      4

    );



    ctx.fillRect(

      20,

      3,

      13,

      4

    );

  } else if (

    game.selectedWeapon ===

    "shotgun"

  ) {

    ctx.fillRect(

      8,

      -4,

      26,

      6

    );

  } else if (

    game.selectedWeapon ===

    "rifle"

  ) {

    ctx.fillRect(

      8,

      -4,

      34,

      4

    );

  } else {

    ctx.fillRect(

      8,

      -3,

      17,

      5

    );

  }



  ctx.restore();

}



/* =========================

   PARTICLES

========================= */



function drawParticles() {

  for (

    const p of game.particles

  ) {

    ctx.globalAlpha =

      Math.max(

        0,

        p.life /

          p.maxLife

      );



    ctx.fillStyle =

      p.color;



    ctx.fillRect(

      p.x,

      p.y,

      p.size,

      p.size

    );

  }



  ctx.globalAlpha = 1;

}



/* =========================

   CROSSHAIR

========================= */



function drawCrosshair() {

  ctx.strokeStyle =

    "rgba(255,255,255,.8)";



  ctx.lineWidth = 2;



  ctx.beginPath();



  ctx.moveTo(

    mouse.x - 7,

    mouse.y

  );



  ctx.lineTo(

    mouse.x - 2,

    mouse.y

  );



  ctx.moveTo(

    mouse.x + 2,

    mouse.y

  );



  ctx.lineTo(

    mouse.x + 7,

    mouse.y

  );



  ctx.moveTo(

    mouse.x,

    mouse.y - 7

  );



  ctx.lineTo(

    mouse.x,

    mouse.y - 2

  );



  ctx.moveTo(

    mouse.x,

    mouse.y + 2

  );



  ctx.lineTo(

    mouse.x,

    mouse.y + 7

  );



  ctx.stroke();

}



/* =========================

   UI

========================= */



function updateUI() {

  const hearts =

    "♥".repeat(

      Math.max(

        0,

        game.health

      )

    ) +

    "♡".repeat(

      Math.max(

        0,

        game.maxHealth -

          game.health

      )

    );



  document.getElementById(

    "hearts"

  ).textContent =

    hearts;



  document.getElementById(

    "money"

  ).textContent =

    `$${game.money}`;



  document.getElementById(

    "weaponName"

  ).textContent =

    weapons[

      game.selectedWeapon

    ].name.toUpperCase();



  document.getElementById(

    "zombieCount"

  ).textContent =

    game.zombies.length +

    (game.boss ? 1 : 0);



  const ammo =

    game.selectedWeapon ===

    "pistol"

      ? "∞"

      : "UNLIMITED";



  document.getElementById(

    "ammoText"

  ).textContent =

    ammo;



  const slots =

    document.getElementById(

      "slots"

    );



  slots.innerHTML = "";



  for (

    let i = 0;

    i < 3;

    i++

  ) {

    const slot =

      document.createElement(

        "div"

      );



    slot.className =

      "slot";



    if (game.inventory[i]) {

      const item =

        game.inventory[i];



      slot.innerHTML =

        `<div class="icon">${item.icon}</div>` +

        `<div>${item.name}</div>` +

        `<div class="stackCount">x${item.amount}</div>` +

        `<div>$${item.value * item.amount}</div>`;

    } else {

      slot.classList.add(

        "empty"

      );



      slot.innerHTML =

        `<div class="icon">·</div>` +

        `<div>EMPTY</div>`;

    }



    slots.appendChild(

      slot

    );

  }



  let gearStatus = document.getElementById("gearStatus");



  if (!gearStatus) {

    gearStatus = document.createElement("div");

    gearStatus.id = "gearStatus";

    slots.parentElement.appendChild(gearStatus);

  }



  const gearParts = [

    `TRAPS: ${game.bearTraps}`

  ];



  if (game.protectorRune) {

    gearParts.push("RUNE: ON (AUTO)");

  } else {

    gearParts.push("RUNE: OFF");

  }



  gearParts.push(

    game.shieldHits > 0

      ? `SHIELD: ${game.shieldHits}/10`

      : "SHIELD: OFF"

  );



  gearStatus.textContent = gearParts.join(" • ");



  const sell =

    document.getElementById(

      "sellPanel"

    );



  const buy =

    document.getElementById(

      "buyPanel"

    );



  sell.classList.toggle(

    "show",

    isInsideZone(

      game.player,

      sellZone,

      25

    )

  );



  buy.classList.toggle(

    "show",

    isInsideZone(

      game.player,

      shopZone,

      25

    )

  );



  let msg = "";



  if (

    isInsideZone(

      game.player,

      sellZone,

      25

    )

  ) {

    msg =

      "SELL AREA — PRESS E";

  } else if (

    isInsideZone(

      game.player,

      shopZone,

      25

    )

  ) {

    msg =

      "BUY AREA — PRESS E";

  } else if (

    game.inventory.length >=

      MAX_SLOTS &&

    game.inventory.every(

      item =>

        item.amount >=

        MAX_STACK

    )

  ) {

    msg =

      "INVENTORY FULL — RETURN TO THE HUT";

  } else if (

    controlMode ===

    "mobile"

  ) {

    msg = game.bearTraps > 0

      ? "ARROWS TO MOVE • SHOOT TO ATTACK • USE: INTERACT / PLACE TRAP"

      : "ARROWS TO MOVE • SHOOT TO ATTACK • BUY A BEAR TRAP TO USE IT";

  } else if (game.boss) {

    msg =

      `THE DECAYER — ${Math.max(0, Math.ceil(game.boss.hp))}/${game.boss.maxHp} HP`;

  } else {

    msg = game.bearTraps > 0

      ? "LEFT CLICK TO SHOOT • WASD TO MOVE • T TO PLACE TRAP"

      : "LEFT CLICK TO SHOOT • WASD TO MOVE • BUY A BEAR TRAP TO USE T";

  }



  document.getElementById(

    "message"

  ).textContent =

    msg;

}



/* =========================

   TOAST

========================= */



function showToast(text) {

  const el =

    document.getElementById(

      "toast"

    );



  el.textContent =

    text;



  el.style.display =

    "block";



  game.toastTimer =

    1.5;

}



/* =========================

   GAME LOOP

========================= */



let lastTime =

  performance.now();



function loop(now) {

  const dt =

    Math.min(

      0.033,

      (now - lastTime) /

        1000

    );



  lastTime = now;



  if (

    game.toastTimer >

    0

  ) {

    game.toastTimer -=

      dt;



    if (

      game.toastTimer <=

      0

    ) {

      document.getElementById(

        "toast"

      ).style.display =

        "none";

    }

  }



  update(dt);

  draw();



  requestAnimationFrame(

    loop

  );

}



updateUI();

requestAnimationFrame(

  loop

);

