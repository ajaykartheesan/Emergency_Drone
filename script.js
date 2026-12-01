// ============================================================================
// Emergency Drone - Phase 18: Win/Lose & Restart System
// ============================================================================

// Fixed internal game resolution (4:3 aspect ratio)
const GAME_WIDTH = 800;
const GAME_HEIGHT = 600;
const HUD_HEIGHT = 56;
const POINTS_PER_SURVIVOR = 10;
const INITIAL_TIME_SECONDS = 60;
const LOW_TIME_THRESHOLD = 10;
const MAX_LEVEL = 5;

const GAME_STATUS = {
  PLAYING: "playing",
  GAME_OVER: "gameOver",
  GAME_WON: "gameWon"
};

// Level data separated from general game logic so future levels can be added easily
const LEVELS = {
  1: {
    levelNumber: 1,
    droneStart: { x: 376, y: 486 },
    // Fixed, well-separated survivor positions for Level 1 (clear of drone start & obstacles)
    survivorPositions: [
      { x: 84, y: 210 },
      { x: 280, y: 220 },
      { x: 520, y: 360 },
      { x: 616, y: 220 }
    ],
    // Hazard positions for Level 1
    hazardPositions: [
      { x: 382, y: 268 },
      { x: 224, y: 404 }
    ]
  },

  2: {
    levelNumber: 2,
    droneStart: { x: 376, y: 486 },
    // Separate Level 2 arrangement: 6 survivors spread farther toward outer sectors
    survivorPositions: [
      { x: 44, y: 204 },
      { x: 108, y: 404 },
      { x: 386, y: 112 },
      { x: 668, y: 216 },
      { x: 536, y: 492 },
      { x: 256, y: 320 }
    ],
    // Challenging but fair Level 2 hazard obstacle layout: 5 solid hazards
    // creating tactical routes while keeping all 6 survivors reachable
    hazardPositions: [
      { x: 364, y: 304, width: 44, height: 44 },
      { x: 540, y: 206, width: 44, height: 44 },
      { x: 212, y: 184, width: 44, height: 44 },
      { x: 468, y: 432, width: 44, height: 44 },
      { x: 152, y: 300, width: 44, height: 44 }
    ]
  },

  3: {
    levelNumber: 3,
    droneStart: { x: 376, y: 486 },
    // Separate Level 3 arrangement: 7 survivors requiring multi-route navigation
    survivorPositions: [
      { x: 148, y: 112 },
      { x: 48, y: 408 },
      { x: 288, y: 136 },
      { x: 520, y: 168 },
      { x: 716, y: 204 },
      { x: 644, y: 380 },
      { x: 432, y: 284 }
    ],
    // Separate Level 3 hazard layout: 7 solid 48x48 hazards forming tighter corridors
    hazardPositions: [
      { x: 268, y: 410, width: 48, height: 48 },
      { x: 484, y: 392, width: 48, height: 48 },
      { x: 356, y: 248, width: 48, height: 48 },
      { x: 500, y: 256, width: 48, height: 48 },
      { x: 184, y: 240, width: 48, height: 48 },
      { x: 604, y: 176, width: 48, height: 48 },
      { x: 368, y: 92, width: 48, height: 48 }
    ]
  },

  4: {
    levelNumber: 4,
    droneStart: { x: 376, y: 486 },
    // Separate Level 4 arrangement: 8 survivors across outer & inner pockets
    survivorPositions: [
      { x: 52, y: 172 },
      { x: 248, y: 92 },
      { x: 468, y: 96 },
      { x: 704, y: 184 },
      { x: 204, y: 380 },
      { x: 560, y: 344 },
      { x: 388, y: 244 },
      { x: 584, y: 504 }
    ],
    // Separate Level 4 hazard layout: 9 solid 48x48 hazards creating winding detours
    hazardPositions: [
      { x: 320, y: 420, width: 48, height: 48 },
      { x: 444, y: 420, width: 48, height: 48 },
      { x: 296, y: 296, width: 48, height: 48 },
      { x: 460, y: 296, width: 48, height: 48 },
      { x: 376, y: 164, width: 48, height: 48 },
      { x: 164, y: 180, width: 48, height: 48 },
      { x: 140, y: 324, width: 48, height: 48 },
      { x: 580, y: 212, width: 48, height: 48 },
      { x: 588, y: 404, width: 48, height: 48 }
    ]
  },

  5: {
    levelNumber: 5,
    droneStart: { x: 376, y: 486 },
    // Separate Level 5 arrangement: 9 survivors across all quadrants & inner pockets
    survivorPositions: [
      { x: 32, y: 244 },
      { x: 184, y: 88 },
      { x: 384, y: 80 },
      { x: 588, y: 92 },
      { x: 740, y: 248 },
      { x: 648, y: 416 },
      { x: 244, y: 480 },
      { x: 316, y: 268 },
      { x: 492, y: 316 }
    ],
    // Separate Level 5 hazard layout: 11 solid 48x48 hazards forming the toughest
    // navigation gauntlet while keeping every survivor reachable and start safe
    hazardPositions: [
      { x: 376, y: 380, width: 48, height: 48 },
      { x: 260, y: 392, width: 48, height: 48 },
      { x: 492, y: 400, width: 48, height: 48 },
      { x: 140, y: 468, width: 48, height: 48 },
      { x: 144, y: 220, width: 48, height: 48 },
      { x: 236, y: 200, width: 48, height: 48 },
      { x: 376, y: 232, width: 48, height: 48 },
      { x: 528, y: 204, width: 48, height: 48 },
      { x: 632, y: 236, width: 48, height: 48 },
      { x: 300, y: 128, width: 48, height: 48 },
      { x: 452, y: 128, width: 48, height: 48 }
    ]
  }
};

// ----------------------------------------------------------------------------
// 1. Canvas Initialization
// ----------------------------------------------------------------------------
function initCanvas() {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    console.error("Canvas element #gameCanvas was not found.");
    return null;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    console.error("Could not initialize 2D rendering context.");
    return null;
  }

  // Ensure the canvas uses our fixed logical resolution
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;

  return { canvas, ctx };
}

// ----------------------------------------------------------------------------
// 2. Game State
// ----------------------------------------------------------------------------
const gameState = {
  status: GAME_STATUS.PLAYING,
  currentLevel: 1,

  playableArea: {
    x: 16,
    y: HUD_HEIGHT + 16,
    width: GAME_WIDTH - 32,
    height: GAME_HEIGHT - HUD_HEIGHT - 32
  },

  // HUD state initialized by initializeLevel1()
  hud: {
    level: 1,
    score: 0,
    timer: INITIAL_TIME_SECONDS,
    survivorsFound: 0,
    totalSurvivors: 0
  },

  // Drone state with position, size, and movement speed (pixels per second)
  drone: {
    x: 376,
    y: 486,
    width: 48,
    height: 48,
    speed: 220
  },

  // Tracks currently held movement keys for smooth continuous motion
  input: {
    up: false,
    down: false,
    left: false,
    right: false
  },

  // Array holding survivor objects in the current scene
  survivors: [],

  // Array holding reusable hazard objects ({ x, y, width, height, active })
  hazards: [],

  // Simple static environmental elements placed around the outer areas
  // so the central search field stays open for survivor placement
  obstacles: [
    { x: 52, y: 104, width: 84, height: 48, type: "building" },
    { x: 644, y: 112, width: 100, height: 56, type: "building" },
    { x: 636, y: 472, width: 96, height: 64, type: "rubble" },
    { x: 68, y: 310, width: 58, height: 52, type: "rubble" }
  ],

  trees: [
    { x: 210, y: 116, radius: 22 },
    { x: 560, y: 120, radius: 20 },
    { x: 710, y: 290, radius: 24 },
    { x: 732, y: 332, radius: 18 },
    { x: 110, y: 492, radius: 22 }
  ]
};

// ----------------------------------------------------------------------------
// 3. Keyboard Input Handling & Drone Movement
// ----------------------------------------------------------------------------

// Maps WASD and Arrow keys to directional flags in gameState.input
function setMovementKey(key, isPressed) {
  switch (key) {
    case "w":
    case "W":
    case "ArrowUp":
      gameState.input.up = isPressed;
      return true;
    case "s":
    case "S":
    case "ArrowDown":
      gameState.input.down = isPressed;
      return true;
    case "a":
    case "A":
    case "ArrowLeft":
      gameState.input.left = isPressed;
      return true;
    case "d":
    case "D":
    case "ArrowRight":
      gameState.input.right = isPressed;
      return true;
    default:
      return false;
  }
}

// Clears directional movement flags (used on blur and level initialization)
function resetInputState() {
  gameState.input.up = false;
  gameState.input.down = false;
  gameState.input.left = false;
  gameState.input.right = false;
}

// Registers keyboard listeners for movement and temporary level testing shortcuts
function initControls() {
  window.addEventListener("keydown", (event) => {
    // Temporary development/testing shortcut: press L to start Level 2 directly
    if (!event.repeat && (event.key === "l" || event.key === "L")) {
      initializeLevel2();
      return;
    }

    // Temporary development/testing shortcut: press 3 to start Level 3 directly
    if (!event.repeat && event.key === "3") {
      initializeLevel3();
      return;
    }

    // Temporary development/testing shortcut: press 4 to start Level 4 directly
    if (!event.repeat && event.key === "4") {
      initializeLevel4();
      return;
    }

    // Temporary development/testing shortcut: press 5 to start Level 5 directly
    if (!event.repeat && event.key === "5") {
      initializeLevel5();
      return;
    }

    if (!event.repeat && event.key === "1") {
      initializeLevel1();
      return;
    }

    // Block normal drone movement controls unless actively playing
    if (gameState.status !== GAME_STATUS.PLAYING) {
      return;
    }

    const handled = setMovementKey(event.key, true);
    // Prevent page scrolling when using Arrow keys
    if (handled && event.key.startsWith("Arrow")) {
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", (event) => {
    setMovementKey(event.key, false);
  });

  // Reset held keys if the browser window loses focus
  window.addEventListener("blur", resetInputState);
}

// Updates drone position smoothly using deltaTime and enforces boundaries
function updateDroneMovement(deltaTime) {
  if (gameState.status !== GAME_STATUS.PLAYING) {
    return;
  }

  const { drone, input } = gameState;

  let moveX = 0;
  let moveY = 0;

  if (input.left) moveX -= 1;
  if (input.right) moveX += 1;
  if (input.up) moveY -= 1;
  if (input.down) moveY += 1;

  // Skip position update when no movement key is held
  if (moveX === 0 && moveY === 0) {
    return;
  }

  // Normalize diagonal movement so speed remains consistent in all directions
  if (moveX !== 0 && moveY !== 0) {
    const inverseSqrt2 = 1 / Math.SQRT2;
    moveX *= inverseSqrt2;
    moveY *= inverseSqrt2;
  }

  // Apply velocity scaled by frame elapsed time
  drone.x += moveX * drone.speed * deltaTime;
  drone.y += moveY * drone.speed * deltaTime;

  // Keep the entire drone inside the playable canvas area
  constrainDroneToPlayableArea(drone, gameState.playableArea);
}

// ----------------------------------------------------------------------------
// 4. Boundary Enforcement & Reusable AABB Collision Detection
// ----------------------------------------------------------------------------

/**
 * Keeps the drone completely inside the playable area boundaries.
 * Subtracts the drone's actual width and height from the right and bottom
 * edges so no part of the drone sprite can extend past any edge.
 */
function constrainDroneToPlayableArea(drone, area) {
  const minX = area.x;
  const maxX = area.x + area.width - drone.width;
  const minY = area.y;
  const maxY = area.y + area.height - drone.height;

  // Left and right edge clamping
  if (drone.x < minX) {
    drone.x = minX;
  } else if (drone.x > maxX) {
    drone.x = maxX;
  }

  // Top and bottom edge clamping
  if (drone.y < minY) {
    drone.y = minY;
  } else if (drone.y > maxY) {
    drone.y = maxY;
  }
}

/**
 * Reusable Axis-Aligned Bounding Box (AABB) collision detection function.
 * Returns true if two rectangular objects overlap, false otherwise.
 * Expects each object to provide { x, y, width, height }.
 * Ready for future checks: drone vs survivor, drone vs hazard, and other objects.
 */
function checkRectCollision(rectA, rectB) {
  if (!rectA || !rectB) {
    return false;
  }

  return (
    rectA.x < rectB.x + rectB.width &&
    rectA.x + rectA.width > rectB.x &&
    rectA.y < rectB.y + rectB.height &&
    rectA.y + rectA.height > rectB.y
  );
}

// ----------------------------------------------------------------------------
// 5. Survivor System (Creation, Placement & Rescue Detection)
// ----------------------------------------------------------------------------

/**
 * Clamps a rectangular entity's top-left (x, y) inside the playable area
 * so spawned survivors and hazards always stay completely inside the canvas.
 */
function clampEntityToPlayableArea(x, y, width, height) {
  const area = gameState.playableArea;
  return {
    x: Math.max(area.x, Math.min(area.x + area.width - width, x)),
    y: Math.max(area.y, Math.min(area.y + area.height - height, y))
  };
}

/**
 * Factory function returning a reusable survivor data object.
 * Clamps initial coordinates inside the playable area so survivors
 * can never spawn outside the game screen.
 */
function createSurvivor(x, y, width = 28, height = 28) {
  const pos = clampEntityToPlayableArea(x, y, width, height);

  return {
    x: pos.x,
    y: pos.y,
    width,
    height,
    active: true
  };
}

/**
 * Populates gameState.survivors from a list of positions (defaults to Level 1).
 * Reuses checkRectCollision() to ensure survivors do not overlap static
 * obstacles or each other when spawned.
 */
function createSurvivors(spawnPositions = LEVELS[1].survivorPositions) {
  const created = [];

  for (const pos of spawnPositions) {
    const candidate = createSurvivor(pos.x, pos.y);

    // Reuse existing AABB collision check to verify spawn validity
    const overlapsObstacle = gameState.obstacles.some((obstacle) =>
      checkRectCollision(candidate, obstacle)
    );
    const overlapsSurvivor = created.some((existing) =>
      checkRectCollision(candidate, existing)
    );

    if (!overlapsObstacle && !overlapsSurvivor) {
      created.push(candidate);
    }
  }

  gameState.survivors = created;
}

/**
 * Awards exactly 10 points when a survivor is rescued.
 * Kept separate from drawHUD() so scoring logic stays in the update phase.
 */
function awardSurvivorScore() {
  gameState.hud.score += POINTS_PER_SURVIVOR;
}

/**
 * Checks the drone against every active survivor using the reusable AABB
 * collision detector (works from any approach direction). When touched,
 * marks the survivor inactive so it disappears, awards +10 points once,
 * and triggers level completion if all survivors in the level are rescued.
 */
function checkSurvivorCollisions() {
  if (gameState.status !== GAME_STATUS.PLAYING) {
    return;
  }

  const { drone, survivors } = gameState;
  let rescuedThisFrame = false;

  for (const survivor of survivors) {
    // Skip survivors already marked inactive after a previous rescue;
    // because active is set to false on first contact, a rescued survivor
    // can never trigger another collision or award duplicate points.
    if (!survivor.active) {
      continue;
    }

    if (checkRectCollision(drone, survivor)) {
      survivor.active = false;
      gameState.hud.survivorsFound += 1;
      awardSurvivorScore();
      rescuedThisFrame = true;
    }
  }

  if (
    rescuedThisFrame &&
    survivors.length > 0 &&
    survivors.every((survivor) => !survivor.active)
  ) {
    handleLevelComplete();
  }
}

// ----------------------------------------------------------------------------
// 6. Countdown Timer System
// ----------------------------------------------------------------------------

// Stores the active setInterval ID so duplicate timers are never created
let countdownIntervalId = null;

/**
 * Clears any active countdown interval to guarantee only one timer runs.
 */
function stopCountdownTimer() {
  if (countdownIntervalId !== null) {
    clearInterval(countdownIntervalId);
    countdownIntervalId = null;
  }
}

/**
 * Starts the 60-second countdown timer when the game begins.
 * Decrements once per second while playing and triggers Game Over if it hits 0
 * before all survivors are rescued.
 */
function startCountdownTimer() {
  stopCountdownTimer();
  gameState.hud.timer = INITIAL_TIME_SECONDS;

  countdownIntervalId = setInterval(() => {
    if (gameState.status !== GAME_STATUS.PLAYING) {
      return;
    }

    if (gameState.hud.timer > 0) {
      gameState.hud.timer -= 1;
    }

    // Stop at 0 and trigger Game Over if the level has not been completed
    if (gameState.hud.timer <= 0) {
      gameState.hud.timer = 0;
      stopCountdownTimer();
      triggerGameOver();
    }
  }, 1000);
}

// ----------------------------------------------------------------------------
// 7. Reusable Hazard System (Creation, Placement & Solid Collision)
// ----------------------------------------------------------------------------

/**
 * Factory function returning a reusable hazard object with
 * x, y, width, height, and active state, clamped inside the playable area.
 */
function createHazard(x, y, width = 36, height = 36) {
  const pos = clampEntityToPlayableArea(x, y, width, height);

  return {
    x: pos.x,
    y: pos.y,
    width,
    height,
    active: true
  };
}

/**
 * Initializes gameState.hazards from a level's hazard configuration array.
 * Ensures hazards stay inside the playable canvas and do not overlap the
 * drone's starting position, static obstacles, survivors, or each other.
 */
function initializeHazards(hazardConfigs = []) {
  const created = [];

  for (const cfg of hazardConfigs) {
    const candidate = createHazard(
      cfg.x,
      cfg.y,
      cfg.width || 36,
      cfg.height || 36
    );

    const overlapsDroneStart = checkRectCollision(candidate, gameState.drone);
    const overlapsObstacle = gameState.obstacles.some((obstacle) =>
      checkRectCollision(candidate, obstacle)
    );
    const overlapsSurvivor = gameState.survivors.some((survivor) =>
      checkRectCollision(candidate, survivor)
    );
    const overlapsHazard = created.some((existing) =>
      checkRectCollision(candidate, existing)
    );

    if (
      !overlapsDroneStart &&
      !overlapsObstacle &&
      !overlapsSurvivor &&
      !overlapsHazard
    ) {
      created.push(candidate);
    }
  }

  gameState.hazards = created;
}

/**
 * Resolves overlap between a moving rectangle and a solid hazard rectangle
 * along the axis of smallest penetration so the drone stays outside the
 * hazard from any approach direction while still sliding/moving away freely.
 */
function resolveSolidCollision(mover, target) {
  const overlapLeft = mover.x + mover.width - target.x;
  const overlapRight = target.x + target.width - mover.x;
  const overlapTop = mover.y + mover.height - target.y;
  const overlapBottom = target.y + target.height - mover.y;

  const minOverlapX = Math.min(overlapLeft, overlapRight);
  const minOverlapY = Math.min(overlapTop, overlapBottom);

  if (minOverlapX < minOverlapY) {
    mover.x = overlapLeft < overlapRight
      ? target.x - mover.width
      : target.x + target.width;
  } else {
    mover.y = overlapTop < overlapBottom
      ? target.y - mover.height
      : target.y + target.height;
  }
}

/**
 * Checks the drone against every active hazard using checkRectCollision().
 * Prevents the drone from passing through any hazard from top, bottom,
 * left, or right, and keeps it constrained within the playable area.
 */
function checkHazardCollisions() {
  if (gameState.status !== GAME_STATUS.PLAYING) {
    return;
  }

  const { drone, hazards, playableArea } = gameState;

  for (const hazard of hazards) {
    if (!hazard.active) {
      continue;
    }

    if (checkRectCollision(drone, hazard)) {
      resolveSolidCollision(drone, hazard);
      constrainDroneToPlayableArea(drone, playableArea);
    }
  }
}

// ----------------------------------------------------------------------------
// 8. Level Setup, Progression, Win/Lose & Restart System
// ----------------------------------------------------------------------------

/**
 * Updates the HTML Win / Game Over overlay visibility and text based on gameState.status.
 */
function updateEndScreenOverlay() {
  const overlay = document.getElementById("endScreenOverlay");
  if (!overlay) {
    return;
  }

  if (gameState.status === GAME_STATUS.PLAYING) {
    overlay.hidden = true;
    return;
  }

  const card = overlay.querySelector(".end-card");
  const titleEl = document.getElementById("endScreenTitle");
  const subtitleEl = document.getElementById("endScreenSubtitle");
  const scoreEl = document.getElementById("endScreenScore");

  const isWin = gameState.status === GAME_STATUS.GAME_WON;

  if (card) {
    card.classList.toggle("is-win", isWin);
    card.classList.toggle("is-lose", !isWin);
  }
  if (titleEl) {
    titleEl.textContent = isWin ? "YOU WIN!" : "GAME OVER";
  }
  if (subtitleEl) {
    subtitleEl.textContent = isWin ? "GAME COMPLETED" : "TIME UP";
  }
  if (scoreEl) {
    scoreEl.textContent = `Final Score: ${gameState.hud.score}`;
  }

  overlay.hidden = false;
}

/**
 * Wires the Restart button click listener once at startup.
 */
function initEndScreenControls() {
  const restartButton = document.getElementById("restartButton");
  if (restartButton) {
    restartButton.addEventListener("click", restartGame);
  }
}

/**
 * Transitions the game into the Win state after Level 5 is completed.
 */
function triggerGameWon() {
  gameState.status = GAME_STATUS.GAME_WON;
  stopCountdownTimer();
  resetInputState();
  updateEndScreenOverlay();
}

/**
 * Transitions the game into the Game Over state when time runs out.
 */
function triggerGameOver() {
  gameState.status = GAME_STATUS.GAME_OVER;
  stopCountdownTimer();
  resetInputState();
  updateEndScreenOverlay();
}

/**
 * Advances to the next level when all survivors are rescued, or completes
 * the game after Level 5. Preserves the accumulated score during progression.
 */
function handleLevelComplete() {
  const nextLevel = gameState.currentLevel + 1;

  if (nextLevel <= MAX_LEVEL && LEVELS[nextLevel]) {
    initializeLevel(nextLevel, false);
  } else {
    triggerGameWon();
  }
}

/**
 * Resets the entire game back to Level 1 with score 0, fresh timer,
 * active survivors, hazards, starting drone position, and hidden overlay.
 */
function restartGame() {
  initializeLevel1();
}

/**
 * Shared level initializer that configures a clean starting state for any
 * level defined in LEVELS (Levels 1 through 5) while reusing the single
 * timer, survivor, hazard, movement, and HUD systems.
 */
function initializeLevel(levelNumber, resetScore = true) {
  const levelConfig = LEVELS[levelNumber];
  if (!levelConfig) {
    console.error(`Level ${levelNumber} configuration does not exist.`);
    return;
  }

  gameState.status = GAME_STATUS.PLAYING;
  gameState.currentLevel = levelConfig.levelNumber;
  gameState.hud.level = levelConfig.levelNumber;
  if (resetScore) {
    gameState.hud.score = 0;
  }
  gameState.hud.survivorsFound = 0;

  resetInputState();

  gameState.drone.x = levelConfig.droneStart.x;
  gameState.drone.y = levelConfig.droneStart.y;
  constrainDroneToPlayableArea(gameState.drone, gameState.playableArea);

  createSurvivors(levelConfig.survivorPositions);
  gameState.hud.totalSurvivors = gameState.survivors.length;

  initializeHazards(levelConfig.hazardPositions || []);

  updateEndScreenOverlay();
  startCountdownTimer();
}

/**
 * Initializes Level 1 with its preserved 4-survivor layout.
 */
function initializeLevel1() {
  initializeLevel(1);
}

/**
 * Initializes Level 2 with its separate 6-survivor outer-sector layout.
 */
function initializeLevel2() {
  initializeLevel(2);
}

/**
 * Initializes Level 3 with its separate 7-survivor and 7-hazard layout.
 */
function initializeLevel3() {
  initializeLevel(3);
}

/**
 * Initializes Level 4 with its separate 8-survivor and 9-hazard layout.
 */
function initializeLevel4() {
  initializeLevel(4);
}

/**
 * Initializes Level 5 with its separate 9-survivor and 11-hazard gauntlet layout.
 */
function initializeLevel5() {
  initializeLevel(5);
}

// ----------------------------------------------------------------------------
// 9. Draw Background & Emergency Environment
// ----------------------------------------------------------------------------
function drawBackground(ctx) {
  const area = gameState.playableArea;

  // Base terrain fill
  ctx.fillStyle = "#c8d5c0";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Subtle search-sector grid across the terrain
  ctx.strokeStyle = "rgba(30, 41, 59, 0.08)";
  ctx.lineWidth = 1;
  const gridSize = 40;

  for (let x = 0; x <= GAME_WIDTH; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, HUD_HEIGHT);
    ctx.lineTo(x, GAME_HEIGHT);
    ctx.stroke();
  }

  for (let y = HUD_HEIGHT; y <= GAME_HEIGHT; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_WIDTH, y);
    ctx.stroke();
  }

  // Emergency access road running vertically on the left side
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(160, HUD_HEIGHT, 44, GAME_HEIGHT - HUD_HEIGHT);

  // Dashed road centerline
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  ctx.beginPath();
  ctx.moveTo(182, HUD_HEIGHT);
  ctx.lineTo(182, GAME_HEIGHT);
  ctx.stroke();
  ctx.setLineDash([]);

  // Open central search zone highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fillRect(240, 176, 360, 260);
  ctx.strokeStyle = "rgba(15, 23, 42, 0.2)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(240, 176, 360, 260);
  ctx.setLineDash([]);

  // Drone launch / landing pad at the bottom center
  const padX = 400;
  const padY = 510;
  ctx.fillStyle = "#475569";
  ctx.beginPath();
  ctx.arc(padX, padY, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(padX, padY, 30, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 18px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("H", padX, padY);

  // Static buildings and rubble obstacles
  for (const obs of gameState.obstacles) {
    if (obs.type === "building") {
      ctx.fillStyle = "#64748b";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);

      // Simple roof ridge line
      ctx.beginPath();
      ctx.moveTo(obs.x + 8, obs.y + obs.height / 2);
      ctx.lineTo(obs.x + obs.width - 8, obs.y + obs.height / 2);
      ctx.stroke();
    } else {
      // Rubble / debris patch
      ctx.fillStyle = "#a89f91";
      ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
      ctx.strokeStyle = "#6b6257";
      ctx.lineWidth = 2;
      ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
    }
  }

  // Static foliage / trees
  for (const tree of gameState.trees) {
    ctx.fillStyle = "#4d7c5b";
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, tree.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#2f523a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Clear boundary around the playable area
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 2;
  ctx.strokeRect(area.x, area.y, area.width, area.height);
}

// ----------------------------------------------------------------------------
// 10. Draw Hazards
// ----------------------------------------------------------------------------

/**
 * Draws every active hazard using simple red/yellow warning shapes
 * (crimson square + yellow border + warning triangle) so hazards look clearly
 * distinct from the blue circular survivor markers and orange drone.
 */
function drawHazards(ctx) {
  for (const hazard of gameState.hazards) {
    if (!hazard.active) {
      continue;
    }

    const { x, y, width, height } = hazard;
    const centerX = x + width / 2;

    // Crimson danger block
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(x, y, width, height);

    // High-contrast warning yellow border
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, width, height);

    // Inner warning triangle
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.moveTo(centerX, y + 6);
    ctx.lineTo(x + width - 7, y + height - 7);
    ctx.lineTo(x + 7, y + height - 7);
    ctx.closePath();
    ctx.fill();

    // Exclamation mark centered inside the warning triangle
    ctx.fillStyle = "#991b1b";
    ctx.fillRect(centerX - 1.5, y + height * 0.38, 3, height * 0.23);
    ctx.fillRect(centerX - 1.5, y + height * 0.67, 3, Math.max(3, height * 0.08));
  }
}

// ----------------------------------------------------------------------------
// 11. Draw Survivors
// ----------------------------------------------------------------------------

/**
 * Draws every active survivor using distinct high-visibility shapes/colors
 * (blue rescue marker + bright yellow figure) so survivors are easy to
 * distinguish from the orange drone and terrain.
 */
function drawSurvivors(ctx) {
  for (const survivor of gameState.survivors) {
    if (!survivor.active) {
      continue;
    }

    const centerX = survivor.x + survivor.width / 2;
    const centerY = survivor.y + survivor.height / 2;
    const radius = survivor.width / 2;

    // Outer rescue beacon circle
    ctx.fillStyle = "#0284c7";
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast white border ring
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Simple person silhouette inside the marker (head + shoulders/torso)
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(centerX, centerY - 5, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(centerX, centerY + 6, 7, Math.PI, 0);
    ctx.fill();
  }
}

// ----------------------------------------------------------------------------
// 12. Draw Drone
// ----------------------------------------------------------------------------
function drawDrone(ctx) {
  const { x, y, width, height } = gameState.drone;
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  // Keep armOffset + rotorRadius <= 0.47 * width so the full visual sprite
  // fits strictly inside the drone's (x, y, width, height) bounding box
  const armOffset = width * 0.3;
  const rotorRadius = width * 0.17;

  // Drone diagonal arms
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(centerX - armOffset, centerY - armOffset);
  ctx.lineTo(centerX + armOffset, centerY + armOffset);
  ctx.moveTo(centerX + armOffset, centerY - armOffset);
  ctx.lineTo(centerX - armOffset, centerY + armOffset);
  ctx.stroke();

  // Four corner rotors
  const rotorPositions = [
    { rx: centerX - armOffset, ry: centerY - armOffset },
    { rx: centerX + armOffset, ry: centerY - armOffset },
    { rx: centerX - armOffset, ry: centerY + armOffset },
    { rx: centerX + armOffset, ry: centerY + armOffset }
  ];

  for (const pos of rotorPositions) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.2)";
    ctx.beginPath();
    ctx.arc(pos.rx, pos.ry, rotorRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Central drone body
  const bodySize = width * 0.42;
  ctx.fillStyle = "#f97316";
  ctx.fillRect(
    centerX - bodySize / 2,
    centerY - bodySize / 2,
    bodySize,
    bodySize
  );
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 2;
  ctx.strokeRect(
    centerX - bodySize / 2,
    centerY - bodySize / 2,
    bodySize,
    bodySize
  );

  // Front direction indicator light
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.arc(centerX, centerY - bodySize / 2 + 4, 3, 0, Math.PI * 2);
  ctx.fill();
}

// ----------------------------------------------------------------------------
// 13. Draw HUD (Top Bar)
// ----------------------------------------------------------------------------

/**
 * Draws an individual HUD stat box so LEVEL, SCORE, and TIME share consistent styling.
 */
function drawHUDBox(ctx, x, y, width, height, label, style) {
  ctx.fillStyle = style.bg;
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = style.border;
  ctx.lineWidth = style.borderWidth;
  ctx.strokeRect(x, y, width, height);

  ctx.fillStyle = style.textColor;
  ctx.font = style.font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + width / 2, y + height / 2);
}

/**
 * Draws the top HUD panel displaying LEVEL, SCORE, and TIME in consistent boxes.
 * Positioned in the dedicated top HUD strip (y: 0..HUD_HEIGHT) so it remains
 * visible at all times without covering the playable area or drone.
 * When remaining time is 10 seconds or less, the TIME panel switches to a
 * high-contrast warning style (with a gentle pulse while counting down).
 */
function drawHUD(ctx) {
  const { level, score, timer } = gameState.hud;
  const isLowTime = timer <= LOW_TIME_THRESHOLD;
  // Alternate emphasis state roughly twice per second while time is 1..10s
  const pulseOn = isLowTime && timer > 0 && Math.floor(Date.now() / 450) % 2 === 0;

  // Semi-transparent dark HUD panel distinct from the game terrain
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fillRect(0, 0, GAME_WIDTH, HUD_HEIGHT);

  // Crisp bottom accent border separating HUD from the playable zone
  ctx.fillStyle = "#f97316";
  ctx.fillRect(0, HUD_HEIGHT - 3, GAME_WIDTH, 3);

  // Shared box geometry and default style for LEVEL, SCORE, and TIME
  const boxWidth = 176;
  const boxHeight = 36;
  const boxY = 8;
  const defaultStyle = {
    bg: "rgba(30, 41, 59, 0.95)",
    border: "#38bdf8",
    borderWidth: 1.5,
    textColor: "#f8fafc",
    font: "bold 18px system-ui, sans-serif"
  };

  const levelStyle = {
    bg: defaultStyle.bg,
    border: "#f97316",
    borderWidth: defaultStyle.borderWidth,
    textColor: defaultStyle.textColor,
    font: defaultStyle.font
  };

  const lowTimeStyle = {
    bg: pulseOn ? "rgba(185, 28, 28, 0.96)" : "rgba(127, 29, 29, 0.96)",
    border: pulseOn ? "#fca5a5" : "#ef4444",
    borderWidth: 2.5,
    textColor: pulseOn ? "#fef08a" : "#ffffff",
    font: pulseOn
      ? "bold 20px system-ui, sans-serif"
      : "bold 18px system-ui, sans-serif"
  };

  drawHUDBox(ctx, 20, boxY, boxWidth, boxHeight, `LEVEL: ${level}`, levelStyle);
  drawHUDBox(
    ctx,
    (GAME_WIDTH - boxWidth) / 2,
    boxY,
    boxWidth,
    boxHeight,
    `SCORE: ${score}`,
    defaultStyle
  );
  drawHUDBox(
    ctx,
    GAME_WIDTH - boxWidth - 20,
    boxY,
    boxWidth,
    boxHeight,
    `TIME: ${timer}`,
    isLowTime ? lowTimeStyle : defaultStyle
  );
}

// ----------------------------------------------------------------------------
// 14. Main Render Loop
// ----------------------------------------------------------------------------
function startRenderLoop(ctx) {
  let lastTimestamp = 0;

  function renderFrame(timestamp) {
    // Calculate elapsed time in seconds (capped to avoid large jumps after tab switch)
    const deltaTime = lastTimestamp
      ? Math.min((timestamp - lastTimestamp) / 1000, 0.05)
      : 0;
    lastTimestamp = timestamp;

    // Update drone movement, block solid hazard passage, and check rescues
    updateDroneMovement(deltaTime);
    checkHazardCollisions();
    checkSurvivorCollisions();

    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    drawBackground(ctx);
    drawHazards(ctx);
    drawSurvivors(ctx);
    drawDrone(ctx);
    drawHUD(ctx);

    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);
}

// ----------------------------------------------------------------------------
// Initialize Phase 18 Game Scene (Levels 1-5, Progression, Win/Lose & Restart)
// ----------------------------------------------------------------------------
const initialized = initCanvas();
if (initialized) {
  initEndScreenControls();
  initializeLevel1();
  initControls();
  startRenderLoop(initialized.ctx);
  console.log("Emergency Drone Phase 18 initialized with progression, win/lose, and restart.");
}
