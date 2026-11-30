/**
 * Enchanted Forest — Single-Screen 2D Adventure Game
 * Features animated player sprites, Y-sorted forest obstacles with circle collision,
 * sequential magical light trail, guiding wisps, dynamic HUD state tracking,
 * exploration percentage, particle effects, and hidden shrine discovery.
 */
(() => {
  const WIDTH = 960;
  const HEIGHT = 580;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // HUD elements
  const hudStatus = document.getElementById("hud-status");
  const hudLights = document.getElementById("hud-lights");
  const hudLightPips = document.getElementById("hud-light-pips");
  const hudExploration = document.getElementById("hud-exploration");
  const hudExplorationBar = document.getElementById("hud-exploration-bar");
  const hudShrine = document.getElementById("hud-shrine");
  const hudObjective = document.getElementById("hud-objective");
  const eventToast = document.getElementById("event-toast");

  const btnPulse = document.getElementById("btn-pulse");
  const btnAudio = document.getElementById("btn-audio");
  const btnRestart = document.getElementById("btn-restart");
  const btnPlayAgain = document.getElementById("btn-play-again");

  const victoryOverlay = document.getElementById("victory-overlay");
  const finalLights = document.getElementById("final-lights");
  const finalExplored = document.getElementById("final-explored");
  const finalTime = document.getElementById("final-time");

  const audio = new window.EnchantedAudio();
  const atlas = new window.SpriteAtlas();

  // Trail waypoints connecting Spawn -> 7 Magical Lights -> Hidden Shrine
  const TRAIL_WAYPOINTS = [
    { x: 92, y: 490 },
    { x: 195, y: 445, name: "Whispering Glade" },
    { x: 355, y: 495, name: "Mushroom Hollow" },
    { x: 575, y: 460, name: "Rune Crossing" },
    { x: 475, y: 310, name: "Heartwood Spirit" },
    { x: 215, y: 240, name: "Moonflower Clearing" },
    { x: 410, y: 125, name: "Starlight Ridge" },
    { x: 665, y: 160, name: "Sanctuary Gate" },
    { x: 835, y: 118, name: "Hidden Shrine" }
  ];

  const SHRINE_POS = { x: 835, y: 118 };

  // Exploration tracking grid (24 x 14 cells)
  const GRID_COLS = 24;
  const GRID_ROWS = 14;
  const CELL_W = WIDTH / GRID_COLS;
  const CELL_H = HEIGHT / GRID_ROWS;

  // Input state
  const keys = new Set();
  let toastTimeout = null;

  // Game state
  let state = null;
  let bgCanvas = null;
  let lastTimestamp = 0;

  function dist(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return dist(px, py, ax, ay);
    let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return dist(px, py, ax + t * dx, ay + t * dy);
  }

  function minDistToTrail(px, py) {
    let minD = Infinity;
    for (let i = 0; i < TRAIL_WAYPOINTS.length - 1; i++) {
      const a = TRAIL_WAYPOINTS[i];
      const b = TRAIL_WAYPOINTS[i + 1];
      const d = pointToSegmentDist(px, py, a.x, a.y, b.x, b.y);
      if (d < minD) minD = d;
    }
    return minD;
  }

  function showToast(message, isGold = false, duration = 2600) {
    eventToast.textContent = message;
    eventToast.classList.toggle("gold", isGold);
    eventToast.classList.remove("hidden");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      eventToast.classList.add("hidden");
    }, duration);
  }

  // Deterministic PRNG for consistent, rich forest decoration
  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function buildWorldObstaclesAndFlora() {
    const rng = createRng(20261130);
    const obstacles = [];
    const mushrooms = [];
    const flowers = [];

    // Helper checks if a candidate obstacle keeps paths and landmarks clear
    function canPlaceObstacle(x, y, radius) {
      if (x < 28 || x > WIDTH - 28 || y < 34 || y > HEIGHT - 24) return false;
      if (dist(x, y, SHRINE_POS.x, SHRINE_POS.y) < 76 + radius) return false;
      if (dist(x, y, TRAIL_WAYPOINTS[0].x, TRAIL_WAYPOINTS[0].y) < 52 + radius) return false;

      // Keep clear of all magical lights
      for (let i = 1; i <= 7; i++) {
        if (dist(x, y, TRAIL_WAYPOINTS[i].x, TRAIL_WAYPOINTS[i].y) < 46 + radius) return false;
      }

      // Keep walkable trail corridor open
      if (minDistToTrail(x, y) < 36 + radius) return false;

      // Ensure player (diameter 24px) can weave cleanly between any two obstacles
      for (const ob of obstacles) {
        if (dist(x, y, ob.x, ob.y) < ob.radius + radius + 28) return false;
      }
      return true;
    }

    // 1. Curated framing trees & landmark rune monoliths
    const curated = [
      // Outer perimeter framing trees
      { type: "tree", variant: 0, x: 38, y: 65, r: 16 },
      { type: "tree", variant: 1, x: 118, y: 52, r: 15 },
      { type: "tree", variant: 2, x: 240, y: 48, r: 16 },
      { type: "tree", variant: 0, x: 560, y: 48, r: 16 },
      { type: "tree", variant: 1, x: 922, y: 60, r: 16 },
      { type: "tree", variant: 0, x: 924, y: 205, r: 16 },
      { type: "tree", variant: 2, x: 916, y: 345, r: 16 },
      { type: "tree", variant: 1, x: 910, y: 495, r: 16 },
      { type: "tree", variant: 0, x: 780, y: 536, r: 16 },
      { type: "tree", variant: 2, x: 42, y: 350, r: 16 },
      { type: "tree", variant: 1, x: 38, y: 215, r: 16 },

      // Interior groves creating distinct forest regions
      { type: "tree", variant: 2, x: 295, y: 365, r: 16 },
      { type: "tree", variant: 0, x: 355, y: 340, r: 16 },
      { type: "tree", variant: 1, x: 645, y: 335, r: 16 },
      { type: "tree", variant: 2, x: 745, y: 295, r: 16 },
      { type: "tree", variant: 0, x: 550, y: 225, r: 16 },
      { type: "tree", variant: 1, x: 135, y: 135, r: 16 },
      { type: "tree", variant: 2, x: 735, y: 455, r: 16 },

      // Ancient Rune Stones near key landmarks
      { type: "rock", variant: 2, x: 150, y: 392, r: 14 },
      { type: "rock", variant: 2, x: 518, y: 405, r: 14 },
      { type: "rock", variant: 2, x: 355, y: 185, r: 14 },
      { type: "rock", variant: 2, x: 745, y: 175, r: 14 }
    ];

    for (const item of curated) {
      if (canPlaceObstacle(item.x, item.y, item.r)) {
        obstacles.push({
          type: item.type,
          variant: item.variant,
          x: item.x,
          y: item.y,
          radius: item.r
        });
      }
    }

    // 2. Scatter additional trees, mossy boulders, and enchanted bushes
    for (let i = 0; i < 190; i++) {
      const roll = rng();
      const x = 44 + rng() * (WIDTH - 88);
      const y = 52 + rng() * (HEIGHT - 92);

      if (roll < 0.42) {
        const r = 15;
        if (canPlaceObstacle(x, y, r)) {
          obstacles.push({ type: "tree", variant: Math.floor(rng() * 3), x, y, radius: r });
        }
      } else if (roll < 0.72) {
        const r = 13;
        if (canPlaceObstacle(x, y, r)) {
          obstacles.push({ type: "rock", variant: Math.floor(rng() * 2), x, y, radius: r });
        }
      } else {
        const r = 13;
        if (canPlaceObstacle(x, y, r)) {
          obstacles.push({ type: "bush", variant: Math.floor(rng() * 2), x, y, radius: r });
        }
      }
    }

    // 3. Place glowing bioluminescent mushrooms along groves and hollows
    const mushroomColors = ["#5eead4", "#c4b5fd", "#fcd34d"];
    for (let i = 0; i < 34; i++) {
      const x = 36 + rng() * (WIDTH - 72);
      const y = 48 + rng() * (HEIGHT - 80);
      if (dist(x, y, SHRINE_POS.x, SHRINE_POS.y) < 50) continue;
      let blocked = false;
      for (const ob of obstacles) {
        if (dist(x, y, ob.x, ob.y) < ob.radius + 10) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        mushrooms.push({
          x,
          y,
          color: mushroomColors[i % mushroomColors.length],
          phase: rng() * Math.PI * 2,
          scale: 0.8 + rng() * 0.45
        });
      }
    }

    // 4. Place enchanted wildflowers
    const flowerColors = ["#99f6e4", "#f9a8d4", "#fde68a", "#a5b4fc"];
    for (let i = 0; i < 65; i++) {
      const x = 30 + rng() * (WIDTH - 60);
      const y = 36 + rng() * (HEIGHT - 60);
      flowers.push({
        x,
        y,
        color: flowerColors[Math.floor(rng() * flowerColors.length)],
        size: 2.2 + rng() * 1.8
      });
    }

    return { obstacles, mushrooms, flowers };
  }

  function renderStaticBackground(flowers) {
    const off = document.createElement("canvas");
    off.width = WIDTH;
    off.height = HEIGHT;
    const bctx = off.getContext("2d");

    // Deep forest floor gradient
    const floorGrad = bctx.createRadialGradient(WIDTH * 0.55, HEIGHT * 0.45, 60, WIDTH * 0.5, HEIGHT * 0.5, 620);
    floorGrad.addColorStop(0, "#173c2e");
    floorGrad.addColorStop(0.55, "#0f2920");
    floorGrad.addColorStop(1, "#081712");
    bctx.fillStyle = floorGrad;
    bctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Subtle organic moss & grass texture patches
    const rng = createRng(9911);
    for (let i = 0; i < 160; i++) {
      const px = rng() * WIDTH;
      const py = rng() * HEIGHT;
      const rx = 18 + rng() * 48;
      const ry = 12 + rng() * 28;
      bctx.fillStyle = rng() > 0.5 ? "rgba(38, 102, 74, 0.14)" : "rgba(7, 22, 16, 0.22)";
      bctx.beginPath();
      bctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      bctx.fill();
    }

    // Soft winding forest path beneath the light trail
    bctx.save();
    bctx.lineCap = "round";
    bctx.lineJoin = "round";

    bctx.strokeStyle = "rgba(28, 61, 46, 0.55)";
    bctx.lineWidth = 44;
    bctx.beginPath();
    bctx.moveTo(TRAIL_WAYPOINTS[0].x, TRAIL_WAYPOINTS[0].y);
    for (let i = 1; i < TRAIL_WAYPOINTS.length; i++) {
      bctx.lineTo(TRAIL_WAYPOINTS[i].x, TRAIL_WAYPOINTS[i].y);
    }
    bctx.stroke();

    bctx.strokeStyle = "rgba(72, 92, 68, 0.28)";
    bctx.lineWidth = 24;
    bctx.stroke();
    bctx.restore();

    // Stepping stones along the path
    for (let i = 0; i < TRAIL_WAYPOINTS.length - 1; i++) {
      const a = TRAIL_WAYPOINTS[i];
      const b = TRAIL_WAYPOINTS[i + 1];
      const segLen = dist(a.x, a.y, b.x, b.y);
      const count = Math.floor(segLen / 38);
      for (let k = 1; k < count; k++) {
        const t = k / count;
        const sx = a.x + (b.x - a.x) * t + (rng() - 0.5) * 10;
        const sy = a.y + (b.y - a.y) * t + (rng() - 0.5) * 10;
        bctx.fillStyle = "rgba(100, 116, 139, 0.28)";
        bctx.beginPath();
        bctx.ellipse(sx, sy, 6 + rng() * 4, 4 + rng() * 2.5, rng() * Math.PI, 0, Math.PI * 2);
        bctx.fill();
      }
    }

    // Wildflowers & ferns
    for (const fl of flowers) {
      bctx.fillStyle = "rgba(52, 211, 153, 0.35)";
      bctx.beginPath();
      bctx.arc(fl.x, fl.y, fl.size + 1.5, 0, Math.PI * 2);
      bctx.fill();

      bctx.fillStyle = fl.color;
      bctx.beginPath();
      bctx.arc(fl.x, fl.y, fl.size * 0.7, 0, Math.PI * 2);
      bctx.fill();
    }

    // Dappled forest light beams
    const beams = [
      { x: 180, w: 95, alpha: 0.045 },
      { x: 470, w: 120, alpha: 0.05 },
      { x: 785, w: 110, alpha: 0.055 }
    ];
    for (const beam of beams) {
      const grad = bctx.createLinearGradient(beam.x, 0, beam.x + 120, HEIGHT);
      grad.addColorStop(0, `rgba(167, 243, 208, ${beam.alpha})`);
      grad.addColorStop(1, "rgba(167, 243, 208, 0)");
      bctx.fillStyle = grad;
      bctx.beginPath();
      bctx.moveTo(beam.x, 0);
      bctx.lineTo(beam.x + beam.w, 0);
      bctx.lineTo(beam.x + beam.w + 130, HEIGHT);
      bctx.lineTo(beam.x + 130, HEIGHT);
      bctx.closePath();
      bctx.fill();
    }

    return off;
  }

  function initGame() {
    const world = buildWorldObstaclesAndFlora();
    bgCanvas = renderStaticBackground(world.flowers);

    const lights = [];
    for (let i = 1; i <= 7; i++) {
      lights.push({
        id: i - 1,
        x: TRAIL_WAYPOINTS[i].x,
        y: TRAIL_WAYPOINTS[i].y,
        name: TRAIL_WAYPOINTS[i].name,
        collected: false,
        pulsePhase: i * 0.9
      });
    }

    // Ambient fireflies
    const fireflies = [];
    for (let i = 0; i < 42; i++) {
      fireflies.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        size: 1.4 + Math.random() * 1.9,
        color: i % 4 === 0 ? "#fde68a" : "#5eead4"
      });
    }

    state = {
      player: {
        x: TRAIL_WAYPOINTS[0].x,
        y: TRAIL_WAYPOINTS[0].y,
        radius: 12,
        speed: 148,
        sprintMult: 1.42,
        dir: "down",
        animTimer: 0,
        frame: 0,
        moving: false,
        sprinting: false,
        collided: false
      },
      obstacles: world.obstacles,
      mushrooms: world.mushrooms,
      lights,
      nextLightIndex: 0,
      shrineAwakened: false,
      shrineDiscovered: false,
      particles: [],
      guideWisps: [],
      fireflies,
      visitedCells: new Set(),
      playableCellsTotal: Math.floor(GRID_COLS * GRID_ROWS * 0.88),
      explorationPct: 0,
      guideCooldown: 0,
      autoGuideTimer: 1.2,
      veilToastCooldown: 0,
      startTime: performance.now(),
      elapsedSeconds: 0,
      time: 0,
      statusText: "Exploring",
      lastHudKey: ""
    };

    // Mark starting area explored
    markExploredAround(state.player.x, state.player.y);

    // Build HUD pips
    hudLightPips.innerHTML = "";
    for (let i = 0; i < lights.length; i++) {
      const pip = document.createElement("span");
      pip.className = "pip";
      hudLightPips.appendChild(pip);
    }

    victoryOverlay.classList.add("hidden");
    updateHUD();
    showToast("Follow the glowing cyan light into the forest!", false, 3000);
    canvas.focus();
  }

  function markExploredAround(px, py) {
    const col = Math.floor(px / CELL_W);
    const row = Math.floor(py / CELL_H);
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        const c = col + dc;
        const r = row + dr;
        if (c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS) {
          state.visitedCells.add(`${c},${r}`);
        }
      }
    }
    const pct = Math.min(100, Math.round((state.visitedCells.size / state.playableCellsTotal) * 100));
    state.explorationPct = pct;
  }

  function spawnBurst(x, y, color, count = 22, speed = 85) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.4 + Math.random() * 0.85);
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.55 + Math.random() * 0.55,
        maxLife: 1.1,
        size: 2 + Math.random() * 2.8,
        color
      });
    }
  }

  function spawnGuideWisp(playSound = false) {
    if (!state || state.shrineDiscovered) return;

    const target = state.shrineAwakened
      ? SHRINE_POS
      : state.lights[state.nextLightIndex];

    if (!target) return;

    state.guideWisps.push({
      x: state.player.x,
      y: state.player.y - 6,
      targetX: target.x,
      targetY: target.y,
      progress: 0,
      speed: 220,
      color: state.shrineAwakened ? "#fcd34d" : "#5eead4"
    });

    if (playSound) {
      audio.playGuidePulse();
    }
  }

  function updateHUD() {
    const collectedCount = state.nextLightIndex;
    const totalLights = state.lights.length;
    const hudKey = `${collectedCount}|${state.explorationPct}|${state.statusText}|${state.shrineAwakened}|${state.shrineDiscovered}`;
    if (hudKey === state.lastHudKey) return;
    state.lastHudKey = hudKey;

    hudLights.textContent = `${collectedCount} / ${totalLights}`;
    const pips = hudLightPips.children;
    for (let i = 0; i < pips.length; i++) {
      pips[i].classList.toggle("active", i < collectedCount);
    }

    hudExploration.textContent = `${state.explorationPct}%`;
    hudExplorationBar.style.width = `${state.explorationPct}%`;

    hudStatus.textContent = state.statusText;

    if (state.shrineDiscovered) {
      hudShrine.textContent = "Discovered!";
      hudShrine.style.color = "#fde047";
      hudObjective.textContent = "Hidden Shrine discovered! Press Restart or Explore Again to replay.";
    } else if (state.shrineAwakened) {
      hudShrine.textContent = "Awakened!";
      hudShrine.style.color = "#5eead4";
      hudObjective.textContent = "The mist has lifted! Enter the radiant Hidden Shrine in the northeast grove.";
    } else {
      hudShrine.textContent = "Veiled";
      hudShrine.style.color = "#fcd34d";
      const nextLight = state.lights[state.nextLightIndex];
      hudObjective.textContent = `Follow the magical light to ${nextLight.name} (${collectedCount + 1}/${totalLights}).`;
    }
  }

  function updatePlayer(dt) {
    const p = state.player;
    let mx = 0;
    let my = 0;

    if (keys.has("ArrowLeft") || keys.has("KeyA")) mx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) mx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) my -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) my += 1;

    p.sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
    p.moving = mx !== 0 || my !== 0;
    p.collided = false;

    if (p.moving) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;

      // Facing direction
      if (Math.abs(mx) > Math.abs(my)) {
        p.dir = mx < 0 ? "left" : "right";
      } else {
        p.dir = my < 0 ? "up" : "down";
      }

      const spd = p.speed * (p.sprinting ? p.sprintMult : 1);
      p.x += mx * spd * dt;
      p.y += my * spd * dt;

      // Walk cycle animation
      p.animTimer += dt * (p.sprinting ? 11.5 : 8.5);
      p.frame = Math.floor(p.animTimer) % 4;

      // Subtle step SFX & footstep glow
      audio.playStep();
      if (Math.random() < 0.28) {
        state.particles.push({
          x: p.x + (Math.random() - 0.5) * 8,
          y: p.y + 8,
          vx: (Math.random() - 0.5) * 12,
          vy: -6 - Math.random() * 10,
          life: 0.4,
          maxLife: 0.4,
          size: 1.6,
          color: "rgba(153, 246, 228, 0.7)"
        });
      }
    } else {
      p.frame = 0;
      p.animTimer = 0;
    }

    // Resolve collisions in 2 passes for smooth wall-sliding
    let hitSolid = false;
    let hitVeil = false;

    for (let pass = 0; pass < 2; pass++) {
      // World boundaries
      const minX = 20;
      const maxX = WIDTH - 20;
      const minY = 28;
      const maxY = HEIGHT - 18;
      if (p.x < minX) { p.x = minX; hitSolid = true; }
      if (p.x > maxX) { p.x = maxX; hitSolid = true; }
      if (p.y < minY) { p.y = minY; hitSolid = true; }
      if (p.y > maxY) { p.y = maxY; hitSolid = true; }

      // Forest obstacles (trees, rocks, bushes)
      for (const ob of state.obstacles) {
        const dx = p.x - ob.x;
        const dy = p.y - ob.y;
        const minDist = p.radius + ob.radius;
        const d = Math.hypot(dx, dy);
        if (d < minDist) {
          hitSolid = true;
          if (d > 0.0001) {
            const overlap = minDist - d;
            p.x += (dx / d) * overlap;
            p.y += (dy / d) * overlap;
          } else {
            p.y += minDist;
          }
        }
      }

      // Shrine collision: veiled barrier before awakening, central altar pillar after awakening
      const shrineBlockRadius = state.shrineAwakened ? 18 : 48;
      const sdx = p.x - SHRINE_POS.x;
      const sdy = p.y - SHRINE_POS.y;
      const sd = Math.hypot(sdx, sdy);
      const sMin = p.radius + shrineBlockRadius;
      if (!state.shrineAwakened && sd < sMin) {
        hitSolid = true;
        hitVeil = true;
        if (sd > 0.0001) {
          const overlap = sMin - sd;
          p.x += (sdx / sd) * overlap;
          p.y += (sdy / sd) * overlap;
        }
      }
    }

    p.collided = hitSolid;
    if (hitSolid && p.moving) {
      audio.playBump();
      if (hitVeil && state.veilToastCooldown <= 0) {
        state.veilToastCooldown = 2.0;
        showToast("Ancient mist veils the shrine! Follow the remaining lights first.", true, 2400);
      }
    }

    if (p.moving) {
      markExploredAround(p.x, p.y);
    }

    // Update player status text
    if (state.shrineDiscovered) {
      state.statusText = "Shrine Discovered!";
    } else if (state.shrineAwakened) {
      state.statusText = dist(p.x, p.y, SHRINE_POS.x, SHRINE_POS.y) < 160 ? "Approaching Shrine" : "Sanctuary Awakened";
    } else if (p.collided && p.moving) {
      state.statusText = "Obstacle Ahead";
    } else if (p.sprinting && p.moving) {
      state.statusText = "Sprinting";
    } else if (p.moving) {
      state.statusText = state.nextLightIndex > 0 ? "Following Trail" : "Exploring";
    } else {
      state.statusText = "Resting";
    }
  }

  function updateLightsAndShrine() {
    if (state.shrineDiscovered) return;

    const p = state.player;

    // Check active magical light collection
    if (!state.shrineAwakened && state.nextLightIndex < state.lights.length) {
      const activeLight = state.lights[state.nextLightIndex];
      if (dist(p.x, p.y, activeLight.x, activeLight.y) <= 28) {
        activeLight.collected = true;
        audio.playLightCollect(state.nextLightIndex, state.lights.length);
        spawnBurst(activeLight.x, activeLight.y, "#5eead4", 28, 105);
        state.nextLightIndex += 1;

        if (state.nextLightIndex >= state.lights.length) {
          state.shrineAwakened = true;
          audio.playShrineAwaken();
          spawnBurst(SHRINE_POS.x, SHRINE_POS.y, "#fcd34d", 42, 125);
          showToast("All 7 Magical Lights awakened! The Hidden Shrine reveals itself!", true, 3600);
          spawnGuideWisp(false);
        } else {
          const next = state.lights[state.nextLightIndex];
          showToast(`Light ${state.nextLightIndex}/7 awakened — Follow the wisp to ${next.name}!`, false, 2400);
          spawnGuideWisp(false);
        }
      }
    }

    // Check Hidden Shrine discovery once awakened
    if (state.shrineAwakened && dist(p.x, p.y, SHRINE_POS.x, SHRINE_POS.y) <= 44) {
      state.shrineDiscovered = true;
      state.statusText = "Shrine Discovered!";
      state.elapsedSeconds = Math.max(1, Math.round((performance.now() - state.startTime) / 1000));
      audio.playVictory();
      spawnBurst(SHRINE_POS.x, SHRINE_POS.y - 10, "#fde047", 60, 145);
      spawnBurst(SHRINE_POS.x, SHRINE_POS.y - 10, "#5eead4", 36, 110);
      showToast("You discovered the Hidden Shrine of the Enchanted Forest!", true, 4000);

      // Show Victory Summary
      const mins = Math.floor(state.elapsedSeconds / 60);
      const secs = String(state.elapsedSeconds % 60).padStart(2, "0");
      finalLights.textContent = `${state.lights.length} / ${state.lights.length}`;
      finalExplored.textContent = `${state.explorationPct}%`;
      finalTime.textContent = `${mins}:${secs}`;
      setTimeout(() => {
        if (state.shrineDiscovered) {
          victoryOverlay.classList.remove("hidden");
        }
      }, 650);
    }
  }

  function updateEffects(dt) {
    state.time += dt;
    if (state.guideCooldown > 0) state.guideCooldown -= dt;
    if (state.veilToastCooldown > 0) state.veilToastCooldown -= dt;

    // Periodic subtle guiding wisp so the player always knows where to go
    state.autoGuideTimer -= dt;
    if (state.autoGuideTimer <= 0 && !state.shrineDiscovered) {
      state.autoGuideTimer = 4.8;
      spawnGuideWisp(false);
    }

    // Update guiding wisps
    for (let i = state.guideWisps.length - 1; i >= 0; i--) {
      const w = state.guideWisps[i];
      const dx = w.targetX - w.x;
      const dy = w.targetY - w.y;
      const d = Math.hypot(dx, dy);

      if (d < 12) {
        spawnBurst(w.targetX, w.targetY, w.color, 10, 45);
        state.guideWisps.splice(i, 1);
        continue;
      }

      w.x += (dx / d) * w.speed * dt;
      w.y += (dy / d) * w.speed * dt;

      // Sparkling wisp trail particle
      state.particles.push({
        x: w.x + (Math.random() - 0.5) * 4,
        y: w.y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 14,
        life: 0.45,
        maxLife: 0.45,
        size: 2.3,
        color: w.color
      });
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
      }
    }

    // Update ambient fireflies
    for (const f of state.fireflies) {
      f.phase += dt * 2.2;
      f.x += f.vx * dt + Math.sin(f.phase * 0.7) * 5 * dt;
      f.y += f.vy * dt + Math.cos(f.phase * 0.6) * 5 * dt;

      if (f.x < 10) f.x = WIDTH - 10;
      if (f.x > WIDTH - 10) f.x = 10;
      if (f.y < 10) f.y = HEIGHT - 10;
      if (f.y > HEIGHT - 10) f.y = 10;
    }
  }

  function drawMushrooms() {
    const t = state.time;
    for (const m of state.mushrooms) {
      const pulse = 0.65 + 0.35 * Math.sin(t * 2.4 + m.phase);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.scale(m.scale, m.scale);

      // Bioluminescent halo
      const halo = ctx.createRadialGradient(0, -4, 1, 0, -4, 15 * pulse + 4);
      halo.addColorStop(0, m.color + "aa");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -4, 18, 0, Math.PI * 2);
      ctx.fill();

      // Stem
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-1.5, -5, 3, 6);
      ctx.fillRect(3.2, -3, 2.2, 4);

      // Glowing caps
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(0, -6, 5.2, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(4.3, -3.5, 3.4, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawMagicalLights() {
    const t = state.time;

    // Soft glowing energy tether between collected lights
    if (state.nextLightIndex > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(94, 234, 212, 0.22)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -t * 18;
      ctx.beginPath();
      for (let i = 0; i < state.nextLightIndex; i++) {
        const l = state.lights[i];
        if (i === 0) ctx.moveTo(l.x, l.y);
        else ctx.lineTo(l.x, l.y);
      }
      if (state.shrineAwakened) {
        ctx.lineTo(SHRINE_POS.x, SHRINE_POS.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < state.lights.length; i++) {
      const l = state.lights[i];
      const isActive = !state.shrineAwakened && i === state.nextLightIndex;
      const isCollected = l.collected;
      const pulse = 0.8 + 0.2 * Math.sin(t * 3.5 + l.pulsePhase);

      ctx.save();
      ctx.translate(l.x, l.y);

      if (isActive) {
        // Large radiant guiding aura
        const outer = ctx.createRadialGradient(0, 0, 2, 0, 0, 42 * pulse);
        outer.addColorStop(0, "rgba(224, 255, 252, 0.95)");
        outer.addColorStop(0.35, "rgba(94, 234, 212, 0.55)");
        outer.addColorStop(1, "rgba(94, 234, 212, 0)");
        ctx.fillStyle = outer;
        ctx.beginPath();
        ctx.arc(0, 0, 42 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Rotating rune ring
        ctx.strokeStyle = "rgba(153, 246, 228, 0.7)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 17 + Math.sin(t * 3) * 2, t, t + Math.PI * 1.4);
        ctx.stroke();

        // Orbiting sparkles
        for (let k = 0; k < 3; k++) {
          const ang = t * 2.6 + (k * Math.PI * 2) / 3;
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 15, Math.sin(ang) * 15, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Core orb
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (isCollected) {
        // Awakened lingering beacon
        const aura = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
        aura.addColorStop(0, "rgba(167, 243, 208, 0.7)");
        aura.addColorStop(1, "rgba(94, 234, 212, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#99f6e4";
        ctx.beginPath();
        ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Dormant faint shimmer waiting to be awakened
        const dim = ctx.createRadialGradient(0, 0, 1, 0, 0, 14 * pulse);
        dim.addColorStop(0, "rgba(165, 180, 252, 0.42)");
        dim.addColorStop(1, "rgba(165, 180, 252, 0)");
        ctx.fillStyle = dim;
        ctx.beginPath();
        ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(199, 210, 254, 0.6)";
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  function render() {
    // 1. Pre-rendered forest floor & path
    ctx.drawImage(bgCanvas, 0, 0);

    // 2. Glowing mushrooms
    drawMushrooms();

    // 3. Magical lights along the trail
    drawMagicalLights();

    // 4. Y-sorted entities: obstacles, shrine, and player
    const drawList = [];

    for (const ob of state.obstacles) {
      drawList.push({
        y: ob.y,
        draw: () => {
          if (ob.type === "tree") {
            const img = atlas.trees[ob.variant];
            ctx.drawImage(img, ob.x - 48, ob.y - 96);
          } else if (ob.type === "rock") {
            const img = atlas.rocks[ob.variant];
            const hOffset = ob.variant === 2 ? 48 : 36;
            ctx.drawImage(img, ob.x - 28, ob.y - hOffset);
          } else {
            const img = atlas.bushes[ob.variant];
            ctx.drawImage(img, ob.x - 26, ob.y - 31);
          }
        }
      });
    }

    drawList.push({
      y: SHRINE_POS.y,
      draw: () => {
        atlas.drawHiddenShrine(
          ctx,
          SHRINE_POS.x,
          SHRINE_POS.y,
          state.time,
          state.shrineAwakened,
          state.shrineDiscovered
        );
      }
    });

    const p = state.player;
    drawList.push({
      y: p.y,
      draw: () => {
        const sprite = atlas.playerFrames[p.dir][p.frame];
        const idleBob = p.moving ? 0 : Math.sin(state.time * 3.2) * 1.1;

        // Soft player lantern aura on ground
        const aura = ctx.createRadialGradient(p.x, p.y - 4, 4, p.x, p.y - 4, 46);
        aura.addColorStop(0, "rgba(94, 234, 212, 0.22)");
        aura.addColorStop(1, "rgba(94, 234, 212, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 4, 46, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(sprite, p.x - 24, p.y - 41 + idleBob);
      }
    });

    drawList.sort((a, b) => a.y - b.y);
    for (const item of drawList) {
      item.draw();
    }

    // 5. Guiding wisps
    for (const w of state.guideWisps) {
      const wg = ctx.createRadialGradient(w.x, w.y, 1, w.x, w.y, 15);
      wg.addColorStop(0, "#ffffff");
      wg.addColorStop(0.4, w.color);
      wg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(w.x, w.y, 15, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Burst & trail particles
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Ambient fireflies
    for (const f of state.fireflies) {
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(f.phase));
      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Soft forest vignette framing
    const vig = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, WIDTH * 0.34, WIDTH / 2, HEIGHT / 2, WIDTH * 0.68);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(3, 10, 8, 0.45)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    if (!state.shrineDiscovered) {
      updatePlayer(dt);
      updateLightsAndShrine();
    }
    updateEffects(dt);
    updateHUD();
    render();

    requestAnimationFrame(gameLoop);
  }

  // Event listeners
  window.addEventListener("keydown", (e) => {
    audio.unlock();

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    keys.add(e.code);

    if (e.code === "Space" && state.guideCooldown <= 0) {
      state.guideCooldown = 0.65;
      spawnGuideWisp(true);
    } else if (e.code === "KeyM") {
      const muted = audio.toggleMute();
      btnAudio.innerHTML = muted
        ? '<span aria-hidden="true">🔇</span> Sound: Off'
        : '<span aria-hidden="true">🔊</span> Sound: On';
      btnAudio.classList.toggle("muted", muted);
    } else if (e.code === "KeyR") {
      initGame();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  window.addEventListener("blur", () => {
    keys.clear();
  });

  btnPulse.addEventListener("click", () => {
    audio.unlock();
    if (state.guideCooldown <= 0) {
      state.guideCooldown = 0.65;
      spawnGuideWisp(true);
    }
    canvas.focus();
  });

  btnAudio.addEventListener("click", () => {
    const muted = audio.toggleMute();
    btnAudio.innerHTML = muted
      ? '<span aria-hidden="true">🔇</span> Sound: Off'
      : '<span aria-hidden="true">🔊</span> Sound: On';
    btnAudio.classList.toggle("muted", muted);
    canvas.focus();
  });

  btnRestart.addEventListener("click", () => {
    audio.unlock();
    initGame();
  });

  btnPlayAgain.addEventListener("click", () => {
    audio.unlock();
    initGame();
  });

  canvas.addEventListener("pointerdown", () => {
    audio.unlock();
    canvas.focus();
  });

  // Boot game
  initGame();
  requestAnimationFrame(gameLoop);
})();
