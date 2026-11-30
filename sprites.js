/**
 * Procedural offscreen sprite generator & renderer for Enchanted Forest.
 * Produces animated 4-direction player sprites, 3 tree styles, mossy rocks,
 * rune monoliths, enchanted bushes, glowing mushrooms, flowers, and the hidden shrine.
 */
class SpriteAtlas {
  constructor() {
    this.playerFrames = { down: [], up: [], left: [], right: [] };
    this.trees = [];
    this.rocks = [];
    this.bushes = [];
    this._buildPlayerSprites();
    this._buildTreeSprites();
    this._buildRockSprites();
    this._buildBushSprites();
  }

  _makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  _buildPlayerSprites() {
    const dirs = ["down", "up", "left", "right"];
    for (const dir of dirs) {
      for (let frame = 0; frame < 4; frame++) {
        const c = this._makeCanvas(48, 52);
        const ctx = c.getContext("2d");
        this._drawPlayerFrame(ctx, dir, frame);
        this.playerFrames[dir].push(c);
      }
    }
  }

  _drawPlayerFrame(ctx, dir, frame) {
    const cx = 24;
    const cy = 28;
    const stride = frame === 1 ? -2.8 : frame === 3 ? 2.8 : 0;
    const bob = frame === 1 || frame === 3 ? -1.4 : 0;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, 44, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Boots
    ctx.fillStyle = "#3b2314";
    if (dir === "left" || dir === "right") {
      ctx.beginPath();
      ctx.ellipse(cx + stride * 0.9, 41, 4, 2.8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - stride * 0.9, 41, 4, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(cx - 4.2, 41 + stride * 0.55, 3.2, 2.8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 4.2, 41 - stride * 0.55, 3.2, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cloak body
    const cloakGrad = ctx.createLinearGradient(cx - 10, cy - 8, cx + 10, cy + 14);
    cloakGrad.addColorStop(0, "#147a6d");
    cloakGrad.addColorStop(1, "#0b4642");
    ctx.fillStyle = cloakGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 10 + bob);
    ctx.quadraticCurveTo(cx - 11, cy - 2 + bob, cx - 6, cy - 9 + bob);
    ctx.lineTo(cx + 6, cy - 9 + bob);
    ctx.quadraticCurveTo(cx + 11, cy - 2 + bob, cx + 9, cy + 10 + bob);
    ctx.quadraticCurveTo(cx, cy + 13 + bob, cx - 9, cy + 10 + bob);
    ctx.fill();

    // Gold trim along cloak
    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 7.5, cy + 9.5 + bob);
    ctx.quadraticCurveTo(cx, cy + 12 + bob, cx + 7.5, cy + 9.5 + bob);
    ctx.stroke();

    // Satchel / belt detail
    if (dir === "up") {
      ctx.fillStyle = "#713f12";
      ctx.fillRect(cx - 5, cy - 2 + bob, 10, 8);
      ctx.strokeStyle = "#ca8a04";
      ctx.strokeRect(cx - 5, cy - 2 + bob, 10, 8);
    }

    // Head / Face
    ctx.fillStyle = "#fde6c4";
    ctx.beginPath();
    ctx.arc(cx, cy - 12 + bob, 6.8, 0, Math.PI * 2);
    ctx.fill();

    // Hood / Hair
    ctx.fillStyle = "#115e59";
    ctx.beginPath();
    if (dir === "up") {
      ctx.arc(cx, cy - 12.5 + bob, 7.8, 0, Math.PI * 2);
    } else if (dir === "left") {
      ctx.arc(cx + 1.2, cy - 13 + bob, 7.6, -Math.PI * 0.8, Math.PI * 0.72);
      ctx.closePath();
    } else if (dir === "right") {
      ctx.arc(cx - 1.2, cy - 13 + bob, 7.6, Math.PI * 0.28, Math.PI * 1.8);
      ctx.closePath();
    } else {
      ctx.arc(cx, cy - 13.8 + bob, 7.8, Math.PI * 0.92, Math.PI * 2.08);
      ctx.quadraticCurveTo(cx + 8, cy - 9 + bob, cx + 7, cy - 6 + bob);
      ctx.lineTo(cx - 7, cy - 6 + bob);
      ctx.quadraticCurveTo(cx - 8, cy - 9 + bob, cx - 7.8, cy - 13.8 + bob);
    }
    ctx.fill();

    // Eyes (when facing down/left/right)
    ctx.fillStyle = "#132a24";
    if (dir === "down") {
      ctx.fillRect(cx - 3.2, cy - 12.2 + bob, 1.8, 2.4);
      ctx.fillRect(cx + 1.4, cy - 12.2 + bob, 1.8, 2.4);
    } else if (dir === "left") {
      ctx.fillRect(cx - 4.2, cy - 12.2 + bob, 1.8, 2.4);
    } else if (dir === "right") {
      ctx.fillRect(cx + 2.4, cy - 12.2 + bob, 1.8, 2.4);
    }

    // Glowing Crystal Lantern carried by explorer
    let lx = cx + 9;
    let ly = cy + 2 + bob - stride * 0.35;
    if (dir === "left") {
      lx = cx - 9;
    } else if (dir === "up") {
      lx = cx + 8;
      ly = cy + 1 + bob;
    }

    // Lantern glow
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 11);
    glow.addColorStop(0, "rgba(153, 246, 228, 0.95)");
    glow.addColorStop(0.5, "rgba(45, 212, 191, 0.45)");
    glow.addColorStop(1, "rgba(45, 212, 191, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 11, 0, Math.PI * 2);
    ctx.fill();

    // Lantern core
    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(lx, ly, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  _buildTreeSprites() {
    // Variant 0: Ancient Deep Emerald Oak
    this.trees.push(this._createTree("#1b4332", "#2d6a4f", "#40916c", "#52b788", false));
    // Variant 1: Mystic Teal Pine/Cedar
    this.trees.push(this._createTree("#123735", "#1b4d4a", "#266862", "#3e8e85", false));
    // Variant 2: Spirit-Moss Tree with subtle bioluminescent blossoms
    this.trees.push(this._createTree("#1a3c34", "#28594e", "#387a6b", "#5eead4", true));
  }

  _createTree(c1, c2, c3, highlight, spiritBlossoms) {
    const c = this._makeCanvas(96, 112);
    const ctx = c.getContext("2d");
    const cx = 48;
    const baseY = 96;

    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 3, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Roots & Trunk
    const trunkGrad = ctx.createLinearGradient(cx - 10, baseY - 36, cx + 10, baseY);
    trunkGrad.addColorStop(0, "#4a3222");
    trunkGrad.addColorStop(1, "#2a1b12");
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 15, baseY + 2);
    ctx.quadraticCurveTo(cx - 8, baseY - 12, cx - 7, baseY - 38);
    ctx.lineTo(cx + 7, baseY - 38);
    ctx.quadraticCurveTo(cx + 8, baseY - 12, cx + 15, baseY + 2);
    ctx.quadraticCurveTo(cx, baseY + 5, cx - 15, baseY + 2);
    ctx.fill();

    // Moss on roots
    ctx.fillStyle = "#2d6a4f";
    ctx.beginPath();
    ctx.ellipse(cx - 8, baseY - 1, 5, 2.5, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 7, baseY, 4.5, 2.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Layered leafy canopy
    const puffs = [
      { x: cx - 18, y: 54, r: 21, color: c1 },
      { x: cx + 18, y: 54, r: 21, color: c1 },
      { x: cx, y: 58, r: 24, color: c2 },
      { x: cx - 13, y: 40, r: 20, color: c2 },
      { x: cx + 14, y: 41, r: 19, color: c2 },
      { x: cx, y: 31, r: 22, color: c3 },
      { x: cx - 6, y: 26, r: 12, color: highlight }
    ];

    for (const p of puffs) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (spiritBlossoms) {
      const dots = [
        [cx - 16, 48],
        [cx + 15, 44],
        [cx - 4, 24],
        [cx + 6, 56],
        [cx - 12, 34]
      ];
      for (const [bx, by] of dots) {
        ctx.fillStyle = "rgba(94, 234, 212, 0.85)";
        ctx.beginPath();
        ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    return c;
  }

  _buildRockSprites() {
    // Variant 0: Mossy Boulder
    {
      const c = this._makeCanvas(56, 48);
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath();
      ctx.ellipse(28, 38, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createLinearGradient(12, 12, 42, 38);
      grad.addColorStop(0, "#64748b");
      grad.addColorStop(1, "#334155");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(10, 35);
      ctx.quadraticCurveTo(8, 18, 22, 14);
      ctx.quadraticCurveTo(38, 12, 45, 25);
      ctx.quadraticCurveTo(48, 36, 36, 38);
      ctx.quadraticCurveTo(20, 40, 10, 35);
      ctx.fill();

      // Moss patch
      ctx.fillStyle = "#2d6a4f";
      ctx.beginPath();
      ctx.ellipse(22, 19, 9, 4.5, -0.25, 0, Math.PI * 2);
      ctx.fill();
      this.rocks.push(c);
    }

    // Variant 1: Twin Stones
    {
      const c = this._makeCanvas(56, 48);
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.beginPath();
      ctx.ellipse(28, 38, 20, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.ellipse(22, 28, 13, 10, -0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.ellipse(36, 31, 9, 7.5, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#34785a";
      ctx.beginPath();
      ctx.ellipse(20, 21, 6, 3, -0.2, 0, Math.PI * 2);
      ctx.fill();
      this.rocks.push(c);
    }

    // Variant 2: Ancient Rune Stone
    {
      const c = this._makeCanvas(56, 60);
      const ctx = c.getContext("2d");
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.ellipse(28, 50, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const grad = ctx.createLinearGradient(16, 8, 40, 50);
      grad.addColorStop(0, "#64748b");
      grad.addColorStop(1, "#1e293b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(15, 49);
      ctx.lineTo(18, 16);
      ctx.lineTo(28, 8);
      ctx.lineTo(38, 16);
      ctx.lineTo(41, 49);
      ctx.closePath();
      ctx.fill();

      // Glowing rune symbol
      ctx.strokeStyle = "#5eead4";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(28, 19);
      ctx.lineTo(28, 38);
      ctx.moveTo(23, 25);
      ctx.lineTo(28, 21);
      ctx.lineTo(33, 25);
      ctx.moveTo(24, 32);
      ctx.lineTo(32, 32);
      ctx.stroke();

      this.rocks.push(c);
    }
  }

  _buildBushSprites() {
    // Variant 0: Forest Berry Bush
    this.bushes.push(this._createBush("#144530", "#1f6246", "#2e8560", "#f43f5e"));
    // Variant 1: Moonflower Bush
    this.bushes.push(this._createBush("#163d3c", "#205a58", "#2d7c78", "#99f6e4"));
  }

  _createBush(c1, c2, c3, accent) {
    const c = this._makeCanvas(52, 42);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(26, 34, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    const blobs = [
      [17, 26, 11, c1],
      [35, 26, 11, c1],
      [26, 22, 13, c2],
      [21, 18, 8, c3],
      [30, 19, 8, c3]
    ];
    for (const [bx, by, br, col] of blobs) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Berries / blossoms
    const dots = [
      [18, 22],
      [28, 17],
      [33, 25],
      [23, 27]
    ];
    ctx.fillStyle = accent;
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  }

  drawHiddenShrine(ctx, x, y, time, awakened, discovered) {
    ctx.save();
    ctx.translate(x, y);

    // Outer mossy clearing ring
    const ringGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, 62);
    if (discovered) {
      ringGrad.addColorStop(0, "rgba(252, 211, 77, 0.35)");
      ringGrad.addColorStop(0.6, "rgba(94, 234, 212, 0.16)");
      ringGrad.addColorStop(1, "rgba(94, 234, 212, 0)");
    } else if (awakened) {
      ringGrad.addColorStop(0, "rgba(94, 234, 212, 0.35)");
      ringGrad.addColorStop(1, "rgba(94, 234, 212, 0)");
    } else {
      ringGrad.addColorStop(0, "rgba(30, 58, 52, 0.35)");
      ringGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    }
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();

    // Stone dais / platform
    ctx.fillStyle = "#1e293b";
    ctx.beginPath();
    ctx.ellipse(0, 12, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(0, 8, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = awakened ? "rgba(94, 234, 212, 0.7)" : "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 8, 28, 13, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Twin stone pillars + arch
    ctx.fillStyle = "#475569";
    ctx.fillRect(-24, -28, 10, 36);
    ctx.fillRect(14, -28, 10, 36);

    // Arch lintel
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(-29, -26);
    ctx.lineTo(0, -44);
    ctx.lineTo(29, -26);
    ctx.lineTo(25, -20);
    ctx.lineTo(0, -35);
    ctx.lineTo(-25, -20);
    ctx.closePath();
    ctx.fill();

    // Central altar pedestal
    ctx.fillStyle = "#334155";
    ctx.fillRect(-10, -8, 20, 16);

    // Floating Shrine Crystal
    const floatY = -18 + Math.sin(time * 2.5) * 3;
    const crystalColor = discovered ? "#fde047" : awakened ? "#5eead4" : "#475569";

    if (awakened || discovered) {
      const aura = ctx.createRadialGradient(0, floatY, 2, 0, floatY, discovered ? 36 : 26);
      aura.addColorStop(0, discovered ? "rgba(254, 240, 138, 0.9)" : "rgba(94, 234, 212, 0.85)");
      aura.addColorStop(1, "rgba(94, 234, 212, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, floatY, discovered ? 36 : 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = crystalColor;
    ctx.beginPath();
    ctx.moveTo(0, floatY - 11);
    ctx.lineTo(7, floatY);
    ctx.lineTo(0, floatY + 11);
    ctx.lineTo(-7, floatY);
    ctx.closePath();
    ctx.fill();

    // Arcane Veil Mist when not yet awakened (hidden shrine effect)
    if (!awakened) {
      for (let i = 0; i < 4; i++) {
        const angle = time * 0.7 + (i * Math.PI) / 2;
        const mx = Math.cos(angle) * 16;
        const my = Math.sin(angle) * 8 - 4;
        const mistGrad = ctx.createRadialGradient(mx, my, 4, mx, my, 28);
        mistGrad.addColorStop(0, "rgba(15, 38, 34, 0.84)");
        mistGrad.addColorStop(1, "rgba(15, 38, 34, 0)");
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.arc(mx, my, 28, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

window.SpriteAtlas = SpriteAtlas;
