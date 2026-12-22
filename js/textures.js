import * as THREE from "three";

/**
 * Generates a subtle woven dark cinema carpet texture for floors and stadium risers.
 */
export function createCarpetTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#181920";
  ctx.fillRect(0, 0, size, size);

  // Subtle geometric micro-weave pattern
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const n = Math.random();
      const base = 18 + Math.floor(n * 14);
      const warm = ((x + y) % 8 === 0) ? 5 : 0;
      ctx.fillStyle = `rgb(${base + warm}, ${base + 1}, ${base + 7})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Faint diagonal acoustic carpet motif
  ctx.strokeStyle = "rgba(110, 38, 52, 0.08)";
  ctx.lineWidth = 1;
  for (let i = -size; i < size * 2; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

/**
 * Generates a textured dark fabric acoustic wall panel map.
 */
export function createAcousticPanelTexture() {
  const width = 256;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#171a22";
  ctx.fillRect(0, 0, width, height);

  // Fine vertical acoustic rib shading
  for (let x = 0; x < width; x += 4) {
    const shade = x % 8 === 0 ? 28 : 19;
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 7})`;
    ctx.fillRect(x, 0, 2, height);
  }

  // Subtle fabric noise
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const alpha = Math.random() * 0.05;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

/**
 * Generates a brushed dark walnut/charcoal slat texture for wall fins.
 */
export function createWoodSlatTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, "#241914");
  grad.addColorStop(0.5, "#3a271d");
  grad.addColorStop(1, "#1f1511");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 512);

  for (let x = 0; x < 128; x += 3) {
    ctx.fillStyle = `rgba(255, 215, 175, ${Math.random() * 0.04})`;
    ctx.fillRect(x, 0, 1, 512);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Generates an illuminated aisle row label plaque texture (e.g. "A", "B", ... "J").
 */
export function createRowLabelTexture(letter) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#101218";
  ctx.fillRect(0, 0, 128, 128);

  // Subtle recessed border
  ctx.strokeStyle = "rgba(240, 180, 76, 0.72)";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 112, 112);

  // Warm backlit letter
  ctx.shadowColor = "rgba(255, 188, 78, 0.85)";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#ffcf75";
  ctx.font = "700 72px 'Inter', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 64, 68);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Generates a glowing classic green fire EXIT sign texture.
 */
export function createExitSignTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#082919";
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = "#39d98a";
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.shadowColor = "#39d98a";
  ctx.shadowBlur = 12;
  ctx.fillStyle = "#8dffbe";
  ctx.font = "700 50px 'Inter', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EXIT", 128, 52);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a small subtle metallic seat-number badge texture (e.g. "8").
 */
export function createSeatNumberTexture(num) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#181a20";
  ctx.fillRect(0, 0, 64, 64);

  ctx.strokeStyle = "rgba(240, 180, 76, 0.38)";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 58, 58);

  ctx.fillStyle = "#e6d8be";
  ctx.font = "600 32px 'Inter', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(num), 32, 34);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates an animated movie-like CinemaScope display using HTML5 CanvasTexture.
 * Renders an atmospheric sci-fi orbital horizon, volumetric light shafts, twinkling stars,
 * subtle nebula drift, cinematic letterbox title, and returns a dynamic ambient bounce color.
 */
export function createAnimatedScreenTexture() {
  const width = 1024;
  const height = 432; // Matches 2.37:1 CinemaScope ratio
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  // Deterministic starfield for crisp smooth parallax
  const stars = [];
  for (let i = 0; i < 160; i++) {
    stars.push({
      x: (i * 197.31) % width,
      y: (i * 89.77) % (height * 0.72),
      r: 0.6 + (i % 4) * 0.45,
      speed: 2 + (i % 5) * 1.6,
      phase: i * 0.73,
    });
  }

  // Soft atmospheric drifting cloud wisps
  const clouds = [
    { x: 240, y: 240, r: 240, hue: 205, alpha: 0.22 },
    { x: 640, y: 195, r: 280, hue: 28, alpha: 0.16 },
    { x: 830, y: 270, r: 210, hue: 190, alpha: 0.18 },
    { x: 460, y: 290, r: 260, hue: 34, alpha: 0.24 },
  ];

  const bounceColor = new THREE.Color(0x4b749e);

  function renderFrame(elapsedSeconds) {
    const t = elapsedSeconds;

    // 1. Deep cinematic twilight sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0.0, "#050914");
    sky.addColorStop(0.42, "#0d1b33");
    sky.addColorStop(0.68, "#1e3a5c");
    sky.addColorStop(0.82, "#b36b38");
    sky.addColorStop(0.92, "#f0a95b");
    sky.addColorStop(1.0, "#1d1416");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // 2. Twinkling parallax stars
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const sx = (s.x + t * s.speed * 0.6) % width;
      const twinkle = 0.45 + 0.55 * Math.sin(t * 1.6 + s.phase);
      ctx.fillStyle = `rgba(235, 244, 255, ${twinkle * 0.85})`;
      ctx.beginPath();
      ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Drifting atmospheric nebula / clouds
    ctx.save();
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const cx = ((c.x + Math.sin(t * 0.18 + i) * 55 + width) % width);
      const cy = c.y + Math.cos(t * 0.14 + i * 1.3) * 14;
      const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, c.r);
      g.addColorStop(0, `hsla(${c.hue}, 78%, 62%, ${c.alpha})`);
      g.addColorStop(1, `hsla(${c.hue}, 78%, 40%, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Giant glowing gas planet rising off-center
    const planetX = width * 0.52 + Math.sin(t * 0.08) * 16;
    const planetY = height * 0.52;
    const planetR = 132;

    // Outer atmospheric rim halo
    const halo = ctx.createRadialGradient(planetX, planetY, planetR * 0.88, planetX, planetY, planetR * 1.48);
    halo.addColorStop(0, "rgba(122, 198, 255, 0.52)");
    halo.addColorStop(0.55, "rgba(255, 178, 92, 0.16)");
    halo.addColorStop(1, "rgba(255, 178, 92, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Planet body
    ctx.save();
    ctx.beginPath();
    ctx.arc(planetX, planetY, planetR, 0, Math.PI * 2);
    ctx.clip();

    const pGrad = ctx.createRadialGradient(
      planetX - 65, planetY - 58, 12,
      planetX + 18, planetY + 25, planetR * 1.35
    );
    pGrad.addColorStop(0, "#101b30");
    pGrad.addColorStop(0.55, "#193052");
    pGrad.addColorStop(0.84, "#5d90bd");
    pGrad.addColorStop(0.95, "#ffd08a");
    pGrad.addColorStop(1, "#fff1d0");
    ctx.fillStyle = pGrad;
    ctx.fillRect(planetX - planetR, planetY - planetR, planetR * 2, planetR * 2);

    // Subtle atmospheric cloud bands on the planet
    for (let b = -4; b <= 4; b++) {
      const by = planetY + b * 24 + Math.sin(t * 0.25 + b) * 5;
      ctx.fillStyle = b % 2 === 0 ? "rgba(130, 195, 240, 0.08)" : "rgba(255, 210, 150, 0.05)";
      ctx.fillRect(planetX - planetR, by, planetR * 2, 11);
    }
    ctx.restore();

    // Tilted luminous orbital ring in front of the planet
    ctx.save();
    ctx.translate(planetX, planetY + 12);
    ctx.rotate(-0.19);
    const ringGrad = ctx.createLinearGradient(-260, 0, 260, 0);
    ringGrad.addColorStop(0, "rgba(120, 195, 255, 0)");
    ringGrad.addColorStop(0.28, "rgba(180, 224, 255, 0.42)");
    ringGrad.addColorStop(0.5, "rgba(255, 220, 155, 0.78)");
    ringGrad.addColorStop(0.75, "rgba(145, 205, 255, 0.36)");
    ringGrad.addColorStop(1, "rgba(120, 195, 255, 0)");
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, 258, 36, 0, Math.PI * 0.06, Math.PI * 0.94);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(0, 0, 276, 40, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();
    ctx.restore();

    // 5. Rising solar flare along the horizon ridge
    const flareX = width * 0.52 + Math.sin(t * 0.22) * 35;
    const flareY = height * 0.805;
    const flare = ctx.createRadialGradient(flareX, flareY, 4, flareX, flareY, 210);
    flare.addColorStop(0, "rgba(255, 245, 218, 0.95)");
    flare.addColorStop(0.25, "rgba(255, 189, 98, 0.55)");
    flare.addColorStop(1, "rgba(255, 130, 50, 0)");
    ctx.fillStyle = flare;
    ctx.fillRect(0, flareY - 190, width, 250);

    // Anamorphic horizontal lens flare streak
    const streak = ctx.createLinearGradient(0, flareY, width, flareY);
    streak.addColorStop(0, "rgba(100, 190, 255, 0)");
    streak.addColorStop(0.35, "rgba(140, 215, 255, 0.35)");
    streak.addColorStop(0.5, "rgba(255, 240, 200, 0.85)");
    streak.addColorStop(0.65, "rgba(140, 215, 255, 0.35)");
    streak.addColorStop(1, "rgba(100, 190, 255, 0)");
    ctx.fillStyle = streak;
    ctx.fillRect(0, flareY - 3, width, 6);

    // 6. Dramatic foreground mountain ridge silhouette
    ctx.fillStyle = "#080b12";
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height * 0.82);
    ctx.lineTo(width * 0.14, height * 0.74);
    ctx.lineTo(width * 0.26, height * 0.81);
    ctx.lineTo(width * 0.42, height * 0.79);
    ctx.lineTo(width * 0.53, height * 0.84);
    ctx.lineTo(width * 0.68, height * 0.77);
    ctx.lineTo(width * 0.84, height * 0.73);
    ctx.lineTo(width, height * 0.81);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Subtle glowing ridge highlight near center flare
    ctx.strokeStyle = "rgba(255, 206, 136, 0.42)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width * 0.26, height * 0.81);
    ctx.lineTo(width * 0.42, height * 0.79);
    ctx.lineTo(width * 0.53, height * 0.84);
    ctx.lineTo(width * 0.68, height * 0.77);
    ctx.stroke();

    // 7. Gentle breathing cinema title card
    const titlePulse = 0.78 + 0.16 * Math.sin(t * 0.55);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.7)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = `rgba(255, 246, 228, ${titlePulse})`;
    ctx.font = "600 42px 'Inter', 'Segoe UI', system-ui, sans-serif";
    // Manual wide letter spacing via subtle canvas transform/drawing
    drawSpacedText(ctx, "HORIZON", width / 2, height * 0.50, 22);

    ctx.shadowBlur = 10;
    ctx.fillStyle = `rgba(232, 214, 182, ${titlePulse * 0.82})`;
    ctx.font = "500 13px 'Inter', 'Segoe UI', system-ui, sans-serif";
    drawSpacedText(ctx, "ECHOES OF LIGHT  ·  DOLBY ATMOS", width / 2, height * 0.605, 5.5);
    ctx.restore();

    // 8. Soft cinema vignette
    const vig = ctx.createRadialGradient(
      width / 2, height / 2, width * 0.24,
      width / 2, height / 2, width * 0.62
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.48)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Sample subtle shifting ambient bounce color for lighting the room
    const mix = 0.5 + 0.5 * Math.sin(t * 0.35);
    bounceColor.setRGB(
      0.34 + 0.18 * mix,
      0.42 + 0.08 * mix,
      0.62 - 0.12 * mix
    );

    texture.needsUpdate = true;
    return bounceColor;
  }

  // Paint initial frame immediately
  renderFrame(0);

  return {
    texture,
    update: renderFrame,
    dispose: () => texture.dispose(),
  };
}

function drawSpacedText(ctx, text, centerX, y, spacing) {
  const chars = text.split("");
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + spacing * (chars.length - 1);
  let x = centerX - totalWidth / 2;
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x + widths[i] / 2, y);
    x += widths[i] + spacing;
  }
}

