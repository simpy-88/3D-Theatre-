import * as THREE from "three";
import {
  ROOM,
  SCREEN,
  SEATING,
  getScreenSurfaceZ,
  getRowCurveOffsetZ,
} from "./config.js";
import {
  createCarpetTexture,
  createAcousticPanelTexture,
  createCurtainTexture,
  createRearImaxSignTexture,
  createRowLabelTexture,
  createExitSignTexture,
} from "./textures.js";

/**
 * Recreates the real INOX LUXE IMAX — Phoenix Marketcity, Velachery auditorium architecture:
 * - Massive curved 63 ft × 33.1 ft (1.90:1) IMAX screen flanked by dark pleated velvet curtains
 * - Matte charcoal-black acoustic side & rear walls
 * - Continuous dark acoustic ceiling dotted with soft recessed circular pot-lights
 * - Steep curved stadium risers with subtle signature blue ambient LED edge lighting
 * - Iconic backlit blue-white "IMAX" rear wall signage & warm overhead grazing spots
 * - Visible glass projection booth window & acoustic entrance/exit double doors
 */
export function buildAuditorium(scene, screenTexture) {
  const group = new THREE.Group();
  group.name = "ImaxAuditorium";

  const carpetTex = createCarpetTexture();
  const acousticTex = createAcousticPanelTexture();
  const curtainTex = createCurtainTexture();
  const rearImaxTex = createRearImaxSignTexture();
  const exitTex = createExitSignTexture();

  // Shared dark matte architectural materials (no garish neon or walnut slats)
  const carpetMat = new THREE.MeshStandardMaterial({
    map: carpetTex,
    color: 0xb7c2d6,
    roughness: 0.96,
    metalness: 0.02,
  });

  const riserMat = new THREE.MeshStandardMaterial({
    color: 0x10131a,
    roughness: 0.92,
    metalness: 0.06,
  });

  const acousticWallMat = new THREE.MeshStandardMaterial({
    map: acousticTex,
    roughness: 0.95,
    metalness: 0.03,
  });

  const rearWallMat = new THREE.MeshStandardMaterial({
    map: acousticTex,
    color: 0x263f6d,   // Receives signature cool blue ambient wash
    roughness: 0.92,
    metalness: 0.04,
  });

  const curtainMat = new THREE.MeshStandardMaterial({
    map: curtainTex,
    roughness: 0.98,
    metalness: 0.02,
  });

  const matteBlackMat = new THREE.MeshStandardMaterial({
    color: 0x07080b,
    roughness: 0.95,
    metalness: 0.04,
  });

  const brushedMetalMat = new THREE.MeshStandardMaterial({
    color: 0x353b46,
    roughness: 0.42,
    metalness: 0.78,
  });

  // Signature subtle blue edge lighting from the reference photographs
  const blueEdgeLedMat = new THREE.MeshStandardMaterial({
    color: 0x4ca6ff,
    emissive: 0x1e6fff,
    emissiveIntensity: 1.5,
    roughness: 0.35,
    metalness: 0.1,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x0b0d12,
    roughness: 0.96,
    metalness: 0.03,
  });

  // 1. Base Front Carpeted Floor Apron
  const frontFloorDepth = SEATING.firstRowZ + SEATING.rowPitch - ROOM.frontWallZ;
  const frontFloor = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.2, 0.24, frontFloorDepth),
    carpetMat
  );
  frontFloor.position.set(0, -0.12, ROOM.frontWallZ + frontFloorDepth / 2);
  group.add(frontFloor);

  // Subtle curved dark apron step in front of the colossal screen
  const screenApron = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width, ROOM.stageHeight, ROOM.frontApronZ - ROOM.frontWallZ),
    matteBlackMat
  );
  screenApron.position.set(
    0,
    ROOM.stageHeight / 2,
    (ROOM.frontApronZ + ROOM.frontWallZ) / 2
  );
  group.add(screenApron);

  // Subtle recessed blue floor-wash line along base of front screen apron
  const apronLed = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width - 1.2, 0.025, 0.04),
    blueEdgeLedMat
  );
  apronLed.position.set(0, 0.06, ROOM.frontApronZ + 0.02);
  group.add(apronLed);

  // 2. Curved Stadium Risers & Stepped Blue-Lit Aisles (16 rows A–P)
  const aisleCentersX = computeAisleCentersX();
  const numRows = SEATING.rows.length;

  for (let r = 0; r < numRows; r++) {
    const rowLetter = SEATING.rows[r];
    const rowZ = SEATING.firstRowZ + r * SEATING.rowPitch;
    const floorY = r * SEATING.rowRise;
    const frontEdgeBaseZ = rowZ - SEATING.rowPitch / 2;
    const backEdgeBaseZ =
      r === numRows - 1
        ? SEATING.backWalkwayEndZ + 0.2
        : rowZ + SEATING.rowPitch / 2 + 0.08;

    // Build curved horizontal riser slab matching the gentle seating arc
    if (r > 0) {
      const slabGeo = buildCurvedRiserGeometry(
        ROOM.width + 0.1,
        floorY + 0.24,
        frontEdgeBaseZ,
        backEdgeBaseZ
      );
      const slab = new THREE.Mesh(slabGeo, carpetMat);
      slab.position.y = floorY;
      group.add(slab);

      // Thin subtle brushed-metal stair nosing across the front curve
      const nosingGeo = buildCurvedEdgeStripGeometry(
        ROOM.width - 0.8,
        0.028,
        0.036,
        frontEdgeBaseZ - 0.006
      );
      const nosing = new THREE.Mesh(nosingGeo, brushedMetalMat);
      nosing.position.y = floorY - 0.008;
      group.add(nosing);

      // Signature subtle blue ambient strip nestled under every row edge
      const stripGeo = buildCurvedEdgeStripGeometry(
        ROOM.width - 1.2,
        0.024,
        0.028,
        frontEdgeBaseZ - 0.012
      );
      const strip = new THREE.Mesh(stripGeo, blueEdgeLedMat);
      strip.position.y = floorY - SEATING.rowRise + 0.055;
      group.add(strip);
    }

    // Stepped intermediate half-steps & crisp blue row-letter markers along both aisles
    aisleCentersX.forEach((aisleX) => {
      const curveOffset = getRowCurveOffsetZ(aisleX);
      const localRowZ = rowZ + curveOffset;
      const localFrontZ = localRowZ - SEATING.rowPitch / 2;

      if (r > 0) {
        const halfH = SEATING.rowRise / 2;
        const halfDepth = 0.36;
        const halfStep = new THREE.Mesh(
          new THREE.BoxGeometry(SEATING.aisleWidth, halfH, halfDepth),
          riserMat
        );
        halfStep.position.set(
          aisleX,
          floorY - SEATING.rowRise + halfH / 2,
          localFrontZ - halfDepth / 2
        );
        group.add(halfStep);

        // Soft blue aisle step edge LED
        const stepLed = new THREE.Mesh(
          new THREE.BoxGeometry(SEATING.aisleWidth - 0.22, 0.02, 0.025),
          blueEdgeLedMat
        );
        stepLed.position.set(
          aisleX,
          floorY - halfH - 0.005,
          localFrontZ - halfDepth - 0.005
        );
        group.add(stepLed);
      }

      // Row marker plaque recessed cleanly into aisle carpet
      const plaqueTex = createRowLabelTexture(rowLetter);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissiveMap: plaqueTex,
        emissive: 0x3b8fff,
        emissiveIntensity: 0.72,
        roughness: 0.5,
      });
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), plaqueMat);
      plaque.rotation.x = -Math.PI / 2;
      plaque.position.set(aisleX, floorY + 0.006, localRowZ - 0.25);
      group.add(plaque);
    });
  }

  // 3. Massive Curved 63 ft × 33.1 ft (1.90:1) IMAX Screen & Pleated Velvet Masking
  const screenGroup = buildCurvedImaxScreen(screenTexture, matteBlackMat, curtainMat);
  group.add(screenGroup);

  // 4. Front Wall Behind Screen
  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.6, ROOM.ceilingFrontY + 0.5, 0.35),
    matteBlackMat
  );
  frontWall.position.set(0, ROOM.ceilingFrontY / 2, ROOM.frontWallZ - 0.175);
  group.add(frontWall);

  // 5. Matte Dark Acoustic Side Walls, Pleated Front Curtains, Surround Speakers & Exit Doors
  const wallLength = ROOM.backWallZ - ROOM.frontWallZ;
  const wallCenterZ = (ROOM.backWallZ + ROOM.frontWallZ) / 2;

  [-1, 1].forEach((side) => {
    const wallX = side * ROOM.halfWidth;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, ROOM.ceilingFrontY + 0.5, wallLength),
      acousticWallMat
    );
    wall.position.set(wallX + side * 0.18, ROOM.ceilingFrontY / 2, wallCenterZ);
    group.add(wall);

    // Tall pleated matte-black masking curtains running forward near screen
    const frontCurtain = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, ROOM.ceilingFrontY - 0.3, 4.4),
      curtainMat
    );
    frontCurtain.position.set(wallX - side * 0.14, ROOM.ceilingFrontY / 2, 0.1);
    group.add(frontCurtain);

    // Acoustic wall seam bays (restrained matte panels matching real auditorium)
    [4.6, 8.6, 12.6, 16.6, 20.6].forEach((bz) => {
      const seam = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, ROOM.ceilingFrontY - 0.6, 0.18),
        matteBlackMat
      );
      seam.position.set(wallX - side * 0.04, ROOM.ceilingFrontY / 2, bz);
      group.add(seam);
    });

    // Wall-mounted IMAX surround speakers + tiny understated warm accent indicator bar (matches reference photo!)
    [6.6, 11.4, 16.2, 20.8].forEach((sz, idx) => {
      const spY = 6.2 + idx * 0.72;
      const speaker = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.68, 0.48),
        matteBlackMat
      );
      speaker.position.set(wallX - side * 0.22, spY, sz);
      speaker.rotation.y = side * -0.22;
      group.add(speaker);

      // Subtle warm micro-line sconce below first two speakers (matching screen-facing reference photo)
      if (idx < 2) {
        const sconce = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.045, 0.95),
          new THREE.MeshBasicMaterial({ color: 0x9b5a3c })
        );
        sconce.position.set(wallX - side * 0.05, spY - 0.62, sz);
        group.add(sconce);
      }
    });

    // Front side EXIT double doors with brushed crash bars & green EXIT sign (matches blue-ambient photo!)
    const exitDoorZ = 3.25;
    const exitFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.55, 1.85),
      brushedMetalMat
    );
    exitFrame.position.set(wallX - side * 0.07, 1.275, exitDoorZ);
    group.add(exitFrame);

    [-0.44, 0.44].forEach((dz) => {
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 2.42, 0.82),
        matteBlackMat
      );
      leaf.position.set(wallX - side * 0.08, 1.21, exitDoorZ + dz);
      group.add(leaf);

      // Horizontal brushed metal panic push bar
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.05, 0.62),
        brushedMetalMat
      );
      bar.position.set(wallX - side * 0.17, 1.08, exitDoorZ + dz);
      group.add(bar);
    });

    const exitMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      emissiveMap: exitTex,
      emissive: 0x33cf82,
      emissiveIntensity: 0.95,
      roughness: 0.35,
    });
    const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), exitMat);
    exitSign.position.set(wallX - side * 0.18, 2.86, exitDoorZ);
    exitSign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(exitSign);
  });

  // 6. Signature Rear Wall: Deep Blue Ambient Wash, Huge Backlit "IMAX" Sign, Projection Booth & Entrances
  const backFloorY = (SEATING.rows.length - 1) * SEATING.rowRise;
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.6, ROOM.ceilingBackY + 0.6, 0.4),
    rearWallMat
  );
  backWall.position.set(0, ROOM.ceilingBackY / 2, ROOM.backWallZ + 0.2);
  group.add(backWall);

  // Iconic giant backlit white-cyan "IMAX" signage across upper rear wall
  const imaxSignMat = new THREE.MeshBasicMaterial({
    map: rearImaxTex,
    transparent: true,
    depthWrite: false,
  });
  const imaxSign = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.62), imaxSignMat);
  imaxSign.position.set(0.4, backFloorY + 3.05, ROOM.backWallZ - 0.04);
  imaxSign.rotation.y = Math.PI;
  group.add(imaxSign);

  // Upper rear-left/center recessed dual-pane projection booth window
  const boothX = -7.8;
  const boothY = backFloorY + 3.85;
  const boothFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.05, 0.18),
    brushedMetalMat
  );
  boothFrame.position.set(boothX, boothY, ROOM.backWallZ - 0.04);
  group.add(boothFrame);

  const boothGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.34, 0.8),
    new THREE.MeshStandardMaterial({
      color: 0x162235,
      emissive: 0x3b6090,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.88,
    })
  );
  boothGlass.position.set(boothX, boothY, ROOM.backWallZ - 0.14);
  boothGlass.rotation.y = Math.PI;
  group.add(boothGlass);

  // Subtle center IMAX dual-lens port above row center
  const centerPort = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.65, 0.14),
    brushedMetalMat
  );
  centerPort.position.set(0, backFloorY + 4.95, ROOM.backWallZ - 0.04);
  group.add(centerPort);
  const lensDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 20),
    new THREE.MeshBasicMaterial({ color: 0xe6f2ff })
  );
  lensDisc.position.set(0, backFloorY + 4.95, ROOM.backWallZ - 0.12);
  lensDisc.rotation.y = Math.PI;
  group.add(lensDisc);

  // Rear entrance double doors aligned with the two stepped aisles
  aisleCentersX.forEach((ax) => {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.55, 0.16),
      brushedMetalMat
    );
    frame.position.set(ax, backFloorY + 1.275, ROOM.backWallZ - 0.04);
    group.add(frame);

    [-0.45, 0.45].forEach((dx) => {
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 2.42, 0.14),
        matteBlackMat
      );
      leaf.position.set(ax + dx, backFloorY + 1.21, ROOM.backWallZ - 0.06);
      group.add(leaf);

      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.05, 0.04),
        brushedMetalMat
      );
      bar.position.set(ax + dx, backFloorY + 1.08, ROOM.backWallZ - 0.15);
      group.add(bar);
    });

    const rearExitMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      emissiveMap: exitTex,
      emissive: 0x33cf82,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    });
    const rearExit = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.22), rearExitMat);
    rearExit.position.set(ax, backFloorY + 2.86, ROOM.backWallZ - 0.12);
    rearExit.rotation.y = Math.PI;
    group.add(rearExit);
  });

  // 7. Continuous Dark Acoustic Ceiling with Soft Starfield-Style Recessed Pot-Lights
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.8, 0.34, wallLength + 0.8),
    ceilingMat
  );
  ceiling.position.set(0, ROOM.ceilingFrontY + 0.12, wallCenterZ);
  ceiling.rotation.x = Math.atan2(ROOM.ceilingFrontY - ROOM.ceilingBackY, wallLength);
  group.add(ceiling);

  // Subtle recessed circular downlights scattered in clean architectural grid (matches screen-facing photo!)
  const potLightMat = new THREE.MeshBasicMaterial({ color: 0xe6edf8 });
  const warmSpotMat = new THREE.MeshBasicMaterial({ color: 0xffc87a });
  const potGeo = new THREE.CircleGeometry(0.085, 16);
  const bezelGeo = new THREE.RingGeometry(0.085, 0.125, 16);
  const bezelMat = new THREE.MeshBasicMaterial({ color: 0x262b36, side: THREE.DoubleSide });

  const lightXPositions = [-9.2, -6.2, -3.1, 0, 3.1, 6.2, 9.2];
  const lightZPositions = [1.8, 4.9, 8.0, 11.1, 14.2, 17.3, 20.4, 23.0];

  lightZPositions.forEach((lz, zi) => {
    const t = (lz - ROOM.frontWallZ) / wallLength;
    const ceilY = ROOM.ceilingFrontY + (ROOM.ceilingBackY - ROOM.ceilingFrontY) * t - 0.06;

    lightXPositions.forEach((lx, xi) => {
      // Softly offset alternate rows like the real Phoenix Marketcity IMAX ceiling pattern
      const offsetX = zi % 2 === 1 ? (xi % 2 === 0 ? 0.5 : -0.5) : 0;
      const mat = zi === lightZPositions.length - 1 ? warmSpotMat : potLightMat;

      const disc = new THREE.Mesh(potGeo, mat);
      disc.rotation.x = Math.PI / 2;
      disc.position.set(lx + offsetX, ceilY, lz);
      group.add(disc);

      const bezel = new THREE.Mesh(bezelGeo, bezelMat);
      bezel.rotation.x = Math.PI / 2;
      bezel.position.set(lx + offsetX, ceilY - 0.002, lz);
      group.add(bezel);
    });
  });

  // 8. Authentic Dark IMAX Lighting Rig (restrained cool-blue ambience + realistic screen bounce)
  const lights = buildImaxLightingRig(scene, backFloorY);
  scene.add(group);

  return {
    group,
    screenBounceLight: lights.screenBounceLight,
    dispose: () => {
      carpetTex.dispose();
      acousticTex.dispose();
      curtainTex.dispose();
      rearImaxTex.dispose();
      exitTex.dispose();
    },
  };
}

function buildCurvedImaxScreen(screenTexture, matteBlackMat, curtainMat) {
  const container = new THREE.Group();
  container.name = "ImaxScreen";

  const segX = 56;
  const segY = 16;

  // Massive gently concave 1.90:1 screen surface
  const screenGeo = new THREE.PlaneGeometry(SCREEN.width, SCREEN.height, segX, segY);
  const pos = screenGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setZ(i, getScreenSurfaceZ(x) - SCREEN.centerZ);
  }
  screenGeo.computeVertexNormals();

  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTexture,
    toneMapped: false,
  });

  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(SCREEN.centerX, SCREEN.centerY, SCREEN.centerZ);
  container.add(screenMesh);

  // Thin crisp dark masking backing matching the real screen edge
  const outerW = SCREEN.width + SCREEN.frameThickness * 2;
  const outerH = SCREEN.height + SCREEN.frameThickness * 2;
  const backingGeo = new THREE.BoxGeometry(outerW, outerH, SCREEN.frameDepth, segX, 1, 1);
  const bPos = backingGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    bPos.setZ(i, bPos.getZ(i) + (getScreenSurfaceZ(x) - SCREEN.centerZ) - SCREEN.frameDepth * 0.56);
  }
  backingGeo.computeVertexNormals();
  const backingMesh = new THREE.Mesh(backingGeo, matteBlackMat);
  backingMesh.position.set(SCREEN.centerX, SCREEN.centerY, SCREEN.centerZ);
  container.add(backingMesh);

  // Vertical pleated matte-black curtains closely framing both sides of the IMAX screen
  const wingWidth = (ROOM.width - SCREEN.width) / 2 + 0.15;
  [-1, 1].forEach((side) => {
    const curtain = new THREE.Mesh(
      new THREE.BoxGeometry(wingWidth, ROOM.ceilingFrontY, 0.28),
      curtainMat
    );
    curtain.position.set(
      side * (SCREEN.width / 2 + wingWidth / 2 - 0.05),
      ROOM.ceilingFrontY / 2,
      SCREEN.centerZ + SCREEN.curveDepth + 0.05
    );
    container.add(curtain);
  });

  return container;
}

function buildCurvedRiserGeometry(width, height, frontZ, backZ) {
  const segs = 36;
  const shape = new THREE.Shape();

  // Trace front concave arc left -> right
  for (let i = 0; i <= segs; i++) {
    const x = -width / 2 + (i / segs) * width;
    const z = frontZ + getRowCurveOffsetZ(x);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  // Trace back edge right -> left
  for (let i = segs; i >= 0; i--) {
    const x = -width / 2 + (i / segs) * width;
    const z = backZ + getRowCurveOffsetZ(x);
    shape.lineTo(x, -z);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
  });
  // ExtrudeGeometry extrudes along +Z from XY plane; rotate -90° around X so shape lies on XZ and height runs downward
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height, 0);
  geo.computeVertexNormals();
  return geo;
}

function buildCurvedEdgeStripGeometry(width, height, thickness, baseZ) {
  const segs = 36;
  const shape = new THREE.Shape();

  for (let i = 0; i <= segs; i++) {
    const x = -width / 2 + (i / segs) * width;
    const z = baseZ + getRowCurveOffsetZ(x);
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  for (let i = segs; i >= 0; i--) {
    const x = -width / 2 + (i / segs) * width;
    const z = baseZ + thickness + getRowCurveOffsetZ(x);
    shape.lineTo(x, -z);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildImaxLightingRig(scene, backFloorY) {
  // Subtle cool dark hemisphere ambience (blue-grey top, deep charcoal bounce)
  const hemiLight = new THREE.HemisphereLight(0x476591, 0x10131b, 0.56);
  scene.add(hemiLight);

  // Low restrained ambient fill so dark seat upholstery silhouettes read crisply
  const ambientLight = new THREE.AmbientLight(0x1b2333, 0.42);
  scene.add(ambientLight);

  // Dynamic soft silver-blue bounce light emitted from the 63-ft IMAX screen
  const screenBounceLight = new THREE.PointLight(0x638ec4, 78, 42, 1.32);
  screenBounceLight.position.set(0, SCREEN.centerY, 2.5);
  scene.add(screenBounceLight);

  // Subtle overhead pot-light directional fill giving armrests & cushions soft specular shape
  const overheadKey = new THREE.DirectionalLight(0xdce8fa, 0.48);
  overheadKey.position.set(4, 14, 12);
  overheadKey.target.position.set(0, 2.5, 11);
  scene.add(overheadKey);
  scene.add(overheadKey.target);

  // Signature cool royal-blue wall-wash lights grazing the rear IMAX signage wall & outer aisles
  const rearBlueWash = new THREE.PointLight(0x1b6cff, 52, 26, 1.35);
  rearBlueWash.position.set(0, backFloorY + 3.2, ROOM.backWallZ - 3.6);
  scene.add(rearBlueWash);

  [-8.6, 8.6].forEach((sideX) => {
    const aisleBlue = new THREE.PointLight(0x1d6bff, 22, 20, 1.45);
    aisleBlue.position.set(sideX, 5.2, 15.5);
    scene.add(aisleBlue);
  });

  // Gentle warm grazing fill under the rear ceiling spotlights
  const rearWarm = new THREE.PointLight(0xffb86a, 12, 16, 1.6);
  rearWarm.position.set(0, backFloorY + 5.1, ROOM.backWallZ - 2.4);
  scene.add(rearWarm);

  return { screenBounceLight };
}

function computeAisleCentersX() {
  const centerBlockW = SEATING.rowPlans.default.center * SEATING.seatPitch;
  const leftAisleX = -centerBlockW / 2 - SEATING.aisleWidth / 2;
  const rightAisleX = centerBlockW / 2 + SEATING.aisleWidth / 2;
  return [leftAisleX, rightAisleX];
}
