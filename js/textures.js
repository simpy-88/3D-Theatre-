import * as THREE from "three";

/**
 * Subtle dark woven acoustic carpet matching the low-key IMAX floor & stepped risers.
 */
export function createCarpetTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#161922";
  ctx.fillRect(0, 0, size, size);

  // Fine patterned dot/weave texture visible under subtle blue aisle wash
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const n = Math.random();
      const base = 18 + Math.floor(n * 12);
      const blueTint = ((x + y) % 16 === 0) ? 10 : 4;
      ctx.fillStyle = `rgb(${base}, ${base + 2}, ${base + blueTint})`;
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 12);
  return texture;
}

/**
 * Matte charcoal-black acoustic fabric panel texture for side and rear walls.
 */
export function createAcousticPanelTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#111319";
  ctx.fillRect(0, 0, size, size);

  // Vertical fabric acoustic rib variation
  for (let x = 0; x < size; x += 4) {
    const shade = x % 8 === 0 ? 22 : 15;
    ctx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 5})`;
    ctx.fillRect(x, 0, 2, size);
  }

  // Subtle matte grain
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 3);
  return texture;
}

/**
 * Heavy pleated matte-black velvet curtain texture flanking the IMAX screen.
 */
export function createCurtainTexture() {
  const width = 256;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  for (let x = 0; x < width; x++) {
    const fold = 0.5 + 0.5 * Math.sin((x / width) * Math.PI * 18);
    const v = Math.floor(6 + fold * 14);
    ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
    ctx.fillRect(x, 0, 1, height);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

/**
 * Iconic backlit blue-white "IMAX" rear wall signage texture modeled after the reference photo.
 */
export function createRearImaxSignTexture() {
  const width = 1024;
  const height = 256;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, width, height);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "800 186px 'Inter', 'Arial Black', 'Segoe UI', system-ui, sans-serif";

  // Wide cyan-blue wall halo behind letters
  ctx.save();
  ctx.shadowColor = "rgba(46, 154, 255, 0.95)";
  ctx.shadowBlur = 34;
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#48b6ff";
  drawSpacedText(ctx, "IMAX", width / 2 - 14, height / 2 + 6, 46);
  ctx.restore();

  // Crisp glowing face
  ctx.fillStyle = "#e8f6ff";
  drawSpacedText(ctx, "IMAX", width / 2 - 14, height / 2 + 6, 46);

  // Subtle registered mark ®
  ctx.font = "700 28px 'Inter', 'Segoe UI', system-ui, sans-serif";
  ctx.fillStyle = "#b8e4ff";
  ctx.fillText("®", width / 2 + 345, height / 2 - 58);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Classic subtle illuminated aisle row letter plaque (A–P).
 */
export function createRowLabelTexture(letter) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0b101b";
  ctx.fillRect(0, 0, 96, 96);

  ctx.strokeStyle = "rgba(68, 148, 255, 0.78)";
  ctx.lineWidth = 5;
  ctx.strokeRect(7, 7, 82, 82);

  ctx.shadowColor = "rgba(64, 156, 255, 0.85)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#a8d2ff";
  ctx.font = "700 52px 'Inter', 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 48, 50);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Clean green fire EXIT sign texture.
 */
export function createExitSignTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#062115";
  ctx.fillRect(0, 0, 256, 96);

  ctx.strokeStyle = "#33cf82";
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 244, 84);

  ctx.shadowColor = "#33cf82";
  ctx.shadowBlur = 10;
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
 * Animated silver-blue 1.90:1 IMAX screen display inspired by the reference photo:
 * restrained realistic screen brightness with soft silver vignette, subtle blue light sweeps,
 * and crisp IMAX centerpiece typography (not over-saturated neon).
 */
export function createAnimatedScreenTexture() {
  const width = 1024;
  const height = 540; // Exact 1.90:1 digital IMAX ratio
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const bounceColor = new THREE.Color(0x4b77ad);

  function renderFrame(elapsedSeconds) {
    const t = elapsedSeconds;

    // 1. Silver-screen matte gradient (realistic bright-center falloff like a real IMAX projection)
    const bg = ctx.createRadialGradient(
      width * 0.5, height * 0.44, 40,
      width * 0.5, height * 0.5, width * 0.62
    );
    bg.addColorStop(0.0, "#dce6f2");
    bg.addColorStop(0.32, "#8ca4be");
    bg.addColorStop(0.68, "#29394e");
    bg.addColorStop(1.0, "#0b111a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle sweeping cyan-blue atmospheric ribbons inspired by the screen-facing reference photo
    const leftX = width * 0.14 + Math.sin(t * 0.32) * 38;
    const leftY = height * 0.58 + Math.cos(t * 0.25) * 18;
    const leftGlow = ctx.createRadialGradient(leftX, leftY, 12, leftX, leftY, 270);
    leftGlow.addColorStop(0, "rgba(76, 168, 255, 0.72)");
    leftGlow.addColorStop(0.45, "rgba(35, 110, 215, 0.36)");
    leftGlow.addColorStop(1, "rgba(18, 52, 120, 0)");
    ctx.fillStyle = leftGlow;
    ctx.fillRect(0, 0, width, height);

    const rightX = width * 0.72 + Math.cos(t * 0.28) * 34;
    const rightY = height * 0.74 + Math.sin(t * 0.22) * 16;
    const rightGlow = ctx.createRadialGradient(rightX, rightY, 10, rightX, rightY, 220);
    rightGlow.addColorStop(0, "rgba(105, 196, 255, 0.62)");
    rightGlow.addColorStop(0.5, "rgba(42, 125, 225, 0.24)");
    rightGlow.addColorStop(1, "rgba(20, 60, 120, 0)");
    ctx.fillStyle = rightGlow;
    ctx.fillRect(0, 0, width, height);

    // 3. Soft diagonal light ribbon sweeping cleanly beneath the title
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const ribbon = ctx.createLinearGradient(0, height * 0.68, width, height * 0.45);
    ribbon.addColorStop(0.0, "rgba(80, 165, 255, 0)");
    ribbon.addColorStop(0.35 + Math.sin(t * 0.4) * 0.08, "rgba(135, 206, 255, 0.22)");
    ribbon.addColorStop(0.6, "rgba(72, 155, 255, 0.14)");
    ribbon.addColorStop(1.0, "rgba(72, 155, 255, 0)");
    ctx.fillStyle = ribbon;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.78);
    ctx.bezierCurveTo(
      width * 0.3, height * (0.58 + Math.sin(t * 0.35) * 0.04),
      width * 0.65, height * (0.82 - Math.cos(t * 0.3) * 0.04),
      width, height * 0.62
    );
    ctx.lineTo(width, height * 0.74);
    ctx.bezierCurveTo(
      width * 0.65, height * 0.92,
      width * 0.3, height * 0.72,
      0, height * 0.9
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Crisp cool-blue IMAX centerpiece logo matching the reference photograph
    const pulse = 0.92 + 0.06 * Math.sin(t * 0.8);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 132px 'Inter', 'Arial Black', 'Segoe UI', system-ui, sans-serif";
    ctx.shadowColor = "rgba(40, 130, 235, 0.42)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = `rgba(176, 224, 245, ${pulse})`;
    drawSpacedText(ctx, "IMAX", width / 2 - 8, height * 0.49, 26);

    ctx.shadowBlur = 0;
    ctx.font = "600 18px 'Inter', 'Segoe UI', system-ui, sans-serif";
    ctx.fillStyle = "rgba(218, 236, 252, 0.74)";
    drawSpacedText(ctx, "PHOENIX MARKETCITY · VELACHERY", width / 2, height * 0.65, 5.5);
    ctx.restore();

    // 5. Realistic dark edge vignette (screen frame integration)
    const vig = ctx.createRadialGradient(
      width / 2, height / 2, width * 0.25,
      width / 2, height / 2, width * 0.66
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(4,7,14,0.38)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    // Subtle cool silver-blue bounce color for room illumination
    const mix = 0.5 + 0.5 * Math.sin(t * 0.35);
    bounceColor.setRGB(
      0.34 + 0.06 * mix,
      0.50 + 0.08 * mix,
      0.74 + 0.08 * mix
    );

    texture.needsUpdate = true;
    return bounceColor;
  }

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
