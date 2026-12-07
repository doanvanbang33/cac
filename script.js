(() => {
  "use strict";

  const NAME_LETTERS = ["T", "H", "U", "T", "R", "A", "N", "G"];

  // 6 màu bóng đèn trang trí Giáng Sinh: đỏ, vàng, xanh lá, xanh dương, tím, hồng
  const BULB_PALETTE = [
    { color: "#ff3b5c", glow: "rgba(255, 59, 92, 0.88)" },
    { color: "#ffd93d", glow: "rgba(255, 217, 61, 0.9)" },
    { color: "#2ee59d", glow: "rgba(46, 229, 157, 0.86)" },
    { color: "#38bdf8", glow: "rgba(56, 189, 248, 0.88)" },
    { color: "#c084fc", glow: "rgba(192, 132, 252, 0.88)" },
    { color: "#ff6ec7", glow: "rgba(255, 110, 199, 0.88)" }
  ];

  const SPARKLE_COLORS = [
    "255, 245, 180",
    "253, 224, 71",
    "125, 211, 252",
    "244, 114, 182",
    "192, 132, 252",
    "110, 231, 183"
  ];

  const TREE_ROWS = 12;
  const TRUNK_ROWS = 2;
  const TRUNK_COLS = 3;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const treeContainer = document.getElementById("letter-tree");
  const treeWrapper = document.getElementById("tree-wrapper");
  const topStar = document.getElementById("top-star");
  const canvas = document.getElementById("festive-canvas");
  const ctx = canvas.getContext("2d");

  const bulbs = [];
  const rowElements = [];

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickRandomBulbColor(excludeIndex = -1) {
    let idx = Math.floor(Math.random() * BULB_PALETTE.length);
    if (idx === excludeIndex) {
      idx = (idx + 1 + Math.floor(Math.random() * (BULB_PALETTE.length - 1))) % BULB_PALETTE.length;
    }
    return { idx, palette: BULB_PALETTE[idx] };
  }

  function applyBulbStyle(el, palette, isBright) {
    el.style.setProperty("--bulb-color", palette.color);
    el.style.setProperty("--bulb-glow", palette.glow);
    el.classList.toggle("is-bright", isBright);
  }

  // =========================================================
  // 1. Dựng cây thông tam giác cân từ chữ cái THU TRANG
  // =========================================================
  function buildLetterTree() {
    const fragment = document.createDocumentFragment();
    let letterCursor = 0;

    for (let row = 1; row <= TREE_ROWS; row++) {
      const rowEl = document.createElement("div");
      rowEl.className = "tree-row";

      const rowBulbs = [];
      for (let col = 0; col < row; col++) {
        const char = NAME_LETTERS[letterCursor % NAME_LETTERS.length];
        letterCursor++;

        const span = document.createElement("span");
        span.className = "tree-letter";
        span.textContent = char;

        const { idx, palette } = pickRandomBulbColor();
        const isBright = Math.random() < 0.28;
        applyBulbStyle(span, palette, isBright);

        const bulb = {
          el: span,
          colorIdx: idx,
          nextSwitchAt: performance.now() + randomRange(350, 1650)
        };

        span.addEventListener("pointerenter", () => flashBulb(bulb));
        span.addEventListener("click", () => flashBulb(bulb, true));

        bulbs.push(bulb);
        rowBulbs.push(bulb);
        rowEl.appendChild(span);
      }

      rowElements.push(rowBulbs);
      fragment.appendChild(rowEl);
    }

    // Thân cây nhỏ gọn tạo từ chính các chữ cái THU TRANG
    for (let tRow = 0; tRow < TRUNK_ROWS; tRow++) {
      const trunkEl = document.createElement("div");
      trunkEl.className = "tree-row tree-row--trunk";

      for (let tCol = 0; tCol < TRUNK_COLS; tCol++) {
        const char = NAME_LETTERS[letterCursor % NAME_LETTERS.length];
        letterCursor++;

        const span = document.createElement("span");
        span.className = "tree-letter tree-letter--trunk";
        span.textContent = char;
        trunkEl.appendChild(span);
      }

      fragment.appendChild(trunkEl);
    }

    treeContainer.appendChild(fragment);
  }

  function flashBulb(bulb, emitBurst = false) {
    const { idx, palette } = pickRandomBulbColor(bulb.colorIdx);
    bulb.colorIdx = idx;
    applyBulbStyle(bulb.el, palette, true);
    bulb.nextSwitchAt = performance.now() + randomRange(900, 1700);

    if (emitBurst) {
      const rect = bulb.el.getBoundingClientRect();
      particleEngine.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 10);
    }
  }

  // Hiệu ứng sóng ánh sáng cầu vồng khi chạm vào ngôi sao
  function triggerStarCelebration() {
    const rect = topStar.getBoundingClientRect();
    particleEngine.spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 28, true);

    rowElements.forEach((rowBulbs, rowIdx) => {
      const palette = BULB_PALETTE[rowIdx % BULB_PALETTE.length];
      setTimeout(() => {
        rowBulbs.forEach((bulb) => {
          bulb.colorIdx = rowIdx % BULB_PALETTE.length;
          applyBulbStyle(bulb.el, palette, true);
          bulb.nextSwitchAt = performance.now() + randomRange(1100, 1900);
        });
      }, rowIdx * 55);
    });
  }

  // =========================================================
  // 2. Động cơ Canvas: Sao trời, Tuyết rơi & Hạt sáng lấp lánh
  // =========================================================
  class FestiveParticleEngine {
    constructor() {
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.skyStars = [];
      this.snowflakes = [];
      this.treeSparkles = [];
      this.burstParticles = [];
      this.treeBounds = { cx: 0, cy: 0, rx: 160, ry: 220 };
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      canvas.width = Math.floor(this.width * this.dpr);
      canvas.height = Math.floor(this.height * this.dpr);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.updateTreeBounds();
      this.populateIfNeeded();
    }

    updateTreeBounds() {
      if (!treeWrapper) return;
      const rect = treeWrapper.getBoundingClientRect();
      this.treeBounds = {
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height * 0.54,
        rx: Math.max(rect.width * 0.68, 120),
        ry: Math.max(rect.height * 0.58, 170)
      };
    }

    populateIfNeeded() {
      const area = this.width * this.height;
      const targetStars = Math.max(48, Math.min(110, Math.floor(area / 16000)));
      const targetSnow = prefersReducedMotion
        ? 25
        : Math.max(55, Math.min(140, Math.floor(area / 12000)));
      const targetSparkles = prefersReducedMotion ? 16 : Math.max(28, Math.min(54, Math.floor(area / 28000)));

      if (this.skyStars.length !== targetStars) {
        this.skyStars = Array.from({ length: targetStars }, () => ({
          x: Math.random() * this.width,
          y: Math.random() * this.height * 0.85,
          r: randomRange(0.6, 1.8),
          phase: Math.random() * Math.PI * 2,
          speed: randomRange(0.9, 2.5),
          baseAlpha: randomRange(0.25, 0.85)
        }));
      }

      if (this.snowflakes.length !== targetSnow) {
        this.snowflakes = Array.from({ length: targetSnow }, () => this.createSnowflake(true));
      }

      if (this.treeSparkles.length !== targetSparkles) {
        this.treeSparkles = Array.from({ length: targetSparkles }, () => this.createTreeSparkle());
      }
    }

    createSnowflake(randomY = false) {
      // 3 tầng độ sâu tạo cảm giác tuyết rơi tự nhiên
      const depth = Math.random();
      const radius = depth < 0.5 ? randomRange(1.1, 2.1) : depth < 0.85 ? randomRange(2.2, 3.3) : randomRange(3.4, 4.7);
      const speedY = 22 + depth * 48 + randomRange(0, 16);

      return {
        x: Math.random() * this.width,
        y: randomY ? Math.random() * this.height : -10,
        r: radius,
        speedY,
        swayAmp: randomRange(10, 32),
        swayFreq: randomRange(0.5, 1.4),
        phase: Math.random() * Math.PI * 2,
        driftX: randomRange(-8, 12),
        alpha: randomRange(0.35, 0.92),
        soft: radius > 2.6
      };
    }

    createTreeSparkle() {
      const angle = Math.random() * Math.PI * 2;
      const distFactor = randomRange(0.35, 1.18);
      return {
        angle,
        distFactor,
        orbitSpeed: randomRange(0.12, 0.36) * (Math.random() < 0.5 ? 1 : -1),
        floatPhase: Math.random() * Math.PI * 2,
        floatAmp: randomRange(6, 18),
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: randomRange(1.8, 4.2),
        size: randomRange(1.4, 3.4),
        isFlare: Math.random() < 0.42,
        rgb: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)]
      };
    }

    spawnBurst(x, y, count, goldBias = false) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + randomRange(-0.25, 0.25);
        const speed = randomRange(45, 165);
        const rgb = goldBias && Math.random() < 0.65
          ? "253, 224, 71"
          : SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];

        this.burstParticles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          life: 0,
          maxLife: randomRange(0.65, 1.15),
          size: randomRange(1.8, 3.8),
          rgb
        });
      }
    }

    drawStarFlare(x, y, size, alpha, rgb) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
      ctx.shadowColor = `rgba(${rgb}, ${Math.min(1, alpha + 0.2)})`;
      ctx.shadowBlur = size * 4;

      // Chấm sáng trung tâm
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2);
      ctx.fill();

      // Tia lấp lánh 4 cánh
      const arm = size * 2.5;
      const waist = size * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, -arm);
      ctx.quadraticCurveTo(waist, -waist, arm, 0);
      ctx.quadraticCurveTo(waist, waist, 0, arm);
      ctx.quadraticCurveTo(-waist, waist, -arm, 0);
      ctx.quadraticCurveTo(-waist, -waist, 0, -arm);
      ctx.fill();
      ctx.restore();
    }

    render(nowSec, dt) {
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Vẽ các vì sao nhỏ lấp lánh trên bầu trời đêm
      for (let i = 0; i < this.skyStars.length; i++) {
        const s = this.skyStars[i];
        const twinkle = 0.55 + 0.45 * Math.sin(nowSec * s.speed + s.phase);
        const alpha = s.baseAlpha * twinkle;
        ctx.fillStyle = `rgba(226, 232, 240, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Vẽ các hạt sáng lấp lánh bay nhẹ xung quanh cây thông
      const { cx, cy, rx, ry } = this.treeBounds;
      for (let i = 0; i < this.treeSparkles.length; i++) {
        const sp = this.treeSparkles[i];
        if (!prefersReducedMotion) {
          sp.angle += sp.orbitSpeed * dt;
        }
        const x = cx + Math.cos(sp.angle) * rx * sp.distFactor;
        const y = cy + Math.sin(sp.angle) * ry * sp.distFactor + Math.sin(nowSec * 1.4 + sp.floatPhase) * sp.floatAmp;
        const pulse = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(nowSec * sp.twinkleSpeed + sp.twinklePhase));

        if (sp.isFlare) {
          this.drawStarFlare(x, y, sp.size, pulse * 0.9, sp.rgb);
        } else {
          const grad = ctx.createRadialGradient(x, y, 0, x, y, sp.size * 2.8);
          grad.addColorStop(0, `rgba(${sp.rgb}, ${pulse.toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(${sp.rgb}, ${(pulse * 0.45).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${sp.rgb}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, sp.size * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 3. Vẽ tuyết rơi tự nhiên toàn màn hình
      for (let i = 0; i < this.snowflakes.length; i++) {
        const flake = this.snowflakes[i];
        if (!prefersReducedMotion) {
          flake.y += flake.speedY * dt;
          flake.x += (Math.sin(nowSec * flake.swayFreq + flake.phase) * flake.swayAmp + flake.driftX) * dt;

          if (flake.y > this.height + 12) {
            flake.y = -10;
            flake.x = Math.random() * this.width;
          }
          if (flake.x > this.width + 12) {
            flake.x = -12;
          } else if (flake.x < -12) {
            flake.x = this.width + 12;
          }
        }

        if (flake.soft) {
          const grad = ctx.createRadialGradient(flake.x, flake.y, 0, flake.x, flake.y, flake.r * 1.6);
          grad.addColorStop(0, `rgba(255, 255, 255, ${flake.alpha})`);
          grad.addColorStop(0.6, `rgba(224, 242, 254, ${(flake.alpha * 0.55).toFixed(3)})`);
          grad.addColorStop(1, "rgba(224, 242, 254, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.r * 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(248, 250, 252, ${flake.alpha})`;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Vẽ các hạt ánh sáng tương tác khi chạm vào ngôi sao hoặc chữ cái
      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const p = this.burstParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.burstParticles.splice(i, 1);
          continue;
        }
        p.vy += 85 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = 1 - p.life / p.maxLife;
        this.drawStarFlare(p.x, p.y, p.size * (0.6 + alpha * 0.6), alpha, p.rgb);
      }
    }
  }

  const particleEngine = new FestiveParticleEngine();

  // =========================================================
  // 3. Vòng lặp điều khiển bóng đèn nhấp nháy & Canvas 60fps
  // =========================================================
  let lastFrameTime = performance.now();

  function tick(nowMs) {
    const dt = Math.min((nowMs - lastFrameTime) / 1000, 0.05);
    lastFrameTime = nowMs;

    if (!prefersReducedMotion) {
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        if (nowMs >= b.nextSwitchAt) {
          const { idx, palette } = pickRandomBulbColor(b.colorIdx);
          b.colorIdx = idx;
          applyBulbStyle(b.el, palette, Math.random() < 0.36);
          b.nextSwitchAt = nowMs + randomRange(520, 1550);
        }
      }
    }

    particleEngine.render(nowMs / 1000, dt);
    requestAnimationFrame(tick);
  }

  // =========================================================
  // Khởi tạo
  // =========================================================
  buildLetterTree();
  particleEngine.resize();

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => particleEngine.resize(), 120);
  });

  // Cập nhật lại vùng tỏa hạt sáng sau khi hiệu ứng zoom-in kết thúc
  setTimeout(() => particleEngine.updateTreeBounds(), 1600);

  topStar.addEventListener("click", triggerStarCelebration);

  requestAnimationFrame(tick);
})();
