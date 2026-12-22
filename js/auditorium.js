import * as THREE from "three";
import { ROOM, SCREEN, SEATING, getScreenSurfaceZ } from "./config.js";
import {
  createCarpetTexture,
  createAcousticPanelTexture,
  createWoodSlatTexture,
  createRowLabelTexture,
  createExitSignTexture,
} from "./textures.js";

/**
 * Builds the entire premium 3D cinema auditorium architecture:
 * - Stepped stadium floor risers & carpet
 * - Intermediate illuminated aisle steps & glowing row letter plaques (A–J)
 * - Front stage apron with warm LED trim & recessed speaker baffles
 * - Slightly curved 2.37:1 CinemaScope screen with velvet masking frame
 * - Acoustic slatted side walls with concealed vertical LED coves
 * - Recessed EXIT doors with glowing green signs
 * - Stepped coffered ceiling with acoustic baffles & dimmed pinhole downlights
 * - Rear projection booth window & subtle volumetric projector light beam
 */
export function buildAuditorium(scene, screenTexture) {
  const group = new THREE.Group();
  group.name = "Auditorium";

  // Procedural textures
  const carpetTex = createCarpetTexture();
  const acousticTex = createAcousticPanelTexture();
  const woodSlatTex = createWoodSlatTexture();
  const exitTex = createExitSignTexture();

  // Shared materials
  const carpetMat = new THREE.MeshStandardMaterial({
    map: carpetTex,
    roughness: 0.96,
    metalness: 0.02,
  });

  const riserFaceMat = new THREE.MeshStandardMaterial({
    color: 0x15171e,
    roughness: 0.88,
    metalness: 0.08,
  });

  const acousticWallMat = new THREE.MeshStandardMaterial({
    map: acousticTex,
    color: 0xcbd0dc,
    roughness: 0.92,
    metalness: 0.04,
  });

  const woodSlatMat = new THREE.MeshStandardMaterial({
    map: woodSlatTex,
    roughness: 0.62,
    metalness: 0.12,
  });

  const velvetBlackMat = new THREE.MeshStandardMaterial({
    color: 0x090a0d,
    roughness: 0.96,
    metalness: 0.02,
  });

  const brushedMetalMat = new THREE.MeshStandardMaterial({
    color: 0x3b3f4a,
    roughness: 0.36,
    metalness: 0.82,
  });

  const amberLedMat = new THREE.MeshStandardMaterial({
    color: 0xffc66e,
    emissive: 0xffa63d,
    emissiveIntensity: 1.6,
    roughness: 0.3,
    metalness: 0.1,
  });

  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0x101218,
    roughness: 0.94,
    metalness: 0.05,
  });

  const baffleMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    roughness: 0.9,
    metalness: 0.08,
  });

  // 1. Base Front Floor (under stage apron to Row A)
  const frontFloorDepth = SEATING.firstRowZ + SEATING.rowPitch / 2 - ROOM.frontWallZ;
  const frontFloor = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width, 0.2, frontFloorDepth),
    carpetMat
  );
  frontFloor.position.set(0, -0.1, ROOM.frontWallZ + frontFloorDepth / 2);
  frontFloor.receiveShadow = true;
  group.add(frontFloor);

  // 2. Front Stage Apron with Warm LED Strip Edge
  const stageGeo = new THREE.BoxGeometry(ROOM.width, ROOM.stageHeight, ROOM.stageDepth);
  const stage = new THREE.Mesh(stageGeo, velvetBlackMat);
  stage.position.set(0, ROOM.stageHeight / 2, ROOM.frontWallZ + ROOM.stageDepth / 2);
  stage.receiveShadow = true;
  group.add(stage);

  const stageTrim = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width - 0.6, 0.035, 0.045),
    amberLedMat
  );
  stageTrim.position.set(0, ROOM.stageHeight - 0.025, ROOM.stageEndZ + 0.01);
  group.add(stageTrim);

  // Subtle brass apron lip
  const stageLip = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width, 0.04, 0.08),
    brushedMetalMat
  );
  stageLip.position.set(0, ROOM.stageHeight - 0.005, ROOM.stageEndZ - 0.01);
  group.add(stageLip);

  // 3. Stepped Stadium Seating Risers, Intermediate Aisle Steps & Row Plaques
  const aislePositionsX = computeAisleCentersX();
  const numRows = SEATING.rows.length;

  for (let r = 0; r < numRows; r++) {
    const rowLetter = SEATING.rows[r];
    const rowZ = SEATING.firstRowZ + r * SEATING.rowPitch;
    const floorY = r * SEATING.rowRise;
    const depth = r === numRows - 1
      ? SEATING.backWalkwayEndZ - (rowZ - SEATING.rowPitch / 2)
      : SEATING.rowPitch;
    const centerZ = (rowZ - SEATING.rowPitch / 2) + depth / 2;

    if (r > 0) {
      // Main stadium riser slab down to Y = -0.2
      const slabHeight = floorY + 0.2;
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(ROOM.width, slabHeight, depth),
        carpetMat
      );
      slab.position.set(0, floorY - slabHeight / 2, centerZ);
      slab.receiveShadow = true;
      group.add(slab);

      // Subtle dark riser fascia
      const fascia = new THREE.Mesh(
        new THREE.BoxGeometry(ROOM.width, SEATING.rowRise, 0.04),
        riserFaceMat
      );
      fascia.position.set(0, floorY - SEATING.rowRise / 2, rowZ - SEATING.rowPitch / 2 - 0.01);
      group.add(fascia);
    }

    // Add aisle step lighting + intermediate half-step + row letter plaques
    aislePositionsX.forEach((aisleX) => {
      const stripWidth = SEATING.aisleWidth - 0.14;

      if (r > 0) {
        // Intermediate half-step between rows in each aisle
        const halfStepHeight = SEATING.rowRise / 2;
        const halfStepDepth = 0.34;
        const halfStepZ = rowZ - SEATING.rowPitch / 2 - halfStepDepth / 2;
        const halfStep = new THREE.Mesh(
          new THREE.BoxGeometry(SEATING.aisleWidth, halfStepHeight, halfStepDepth),
          carpetMat
        );
        halfStep.position.set(
          aisleX,
          floorY - SEATING.rowRise + halfStepHeight / 2,
          halfStepZ
        );
        halfStep.receiveShadow = true;
        group.add(halfStep);

        // Glowing LED nosing on the half-step
        const midLed = new THREE.Mesh(
          new THREE.BoxGeometry(stripWidth, 0.024, 0.03),
          amberLedMat
        );
        midLed.position.set(
          aisleX,
          floorY - halfStepHeight - 0.004,
          halfStepZ - halfStepDepth / 2 - 0.005
        );
        group.add(midLed);

        // Glowing LED nosing on the main row riser edge
        const topLed = new THREE.Mesh(
          new THREE.BoxGeometry(stripWidth, 0.024, 0.03),
          amberLedMat
        );
        topLed.position.set(
          aisleX,
          floorY - 0.008,
          rowZ - SEATING.rowPitch / 2 - 0.015
        );
        group.add(topLed);
      }

      // Row letter glowing floor plaque on each edge of the center aisle sides
      const plaqueTex = createRowLabelTexture(rowLetter);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissiveMap: plaqueTex,
        emissive: 0xffc668,
        emissiveIntensity: 0.9,
        roughness: 0.4,
      });
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), plaqueMat);
      plaque.rotation.x = -Math.PI / 2;
      plaque.position.set(
        aisleX,
        floorY + 0.006,
        rowZ - 0.36
      );
      group.add(plaque);
    });
  }

  // 4. Curved Cinema Screen & Matte Velvet Masking Frame
  const screenMesh = buildCurvedScreen(screenTexture, velvetBlackMat, brushedMetalMat);
  group.add(screenMesh);

  // 5. Front Wall behind screen + flanking acoustic wings & speaker grilles
  const frontWallHeight = ROOM.ceilingFrontY;
  const frontWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.4, frontWallHeight, 0.3),
    velvetBlackMat
  );
  frontWall.position.set(0, frontWallHeight / 2, ROOM.frontWallZ - 0.15);
  group.add(frontWall);

  // Subtle recessed stereo surround speaker arrays flanking the screen
  [-7.08, 7.08].forEach((sx) => {
    const speakerCol = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 3.8, 0.18),
      new THREE.MeshStandardMaterial({
        color: 0x111319,
        roughness: 0.78,
        metalness: 0.22,
      })
    );
    speakerCol.position.set(sx, 3.65, ROOM.frontWallZ + 0.15);
    group.add(speakerCol);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.71, 3.88, 0.06),
      brushedMetalMat
    );
    frame.position.set(sx, 3.65, ROOM.frontWallZ + 0.05);
    group.add(frame);
  });

  // 6. Side Acoustic Walls with Slatted Timber Fins & Warm Vertical LED Coves
  const wallLength = ROOM.backWallZ - ROOM.frontWallZ;
  const wallCenterZ = (ROOM.backWallZ + ROOM.frontWallZ) / 2;
  const wallHeight = ROOM.ceilingFrontY + 0.4;

  [-1, 1].forEach((side) => {
    const wallX = side * ROOM.halfWidth;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, wallHeight, wallLength),
      acousticWallMat
    );
    wall.position.set(wallX + side * 0.15, wallHeight / 2, wallCenterZ);
    wall.receiveShadow = true;
    group.add(wall);

    // Rhythmic vertical architectural fins & concealed warm cove lighting
    const finPositionsZ = [1.8, 4.4, 7.0, 9.6, 12.2, 14.8, 17.2];
    finPositionsZ.forEach((fz) => {
      const floorBase = Math.max(0, Math.floor((fz - SEATING.firstRowZ) / SEATING.rowPitch) * SEATING.rowRise);

      // Slatted walnut/charcoal pilaster
      const pilasterHeight = wallHeight - floorBase - 0.55;
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, pilasterHeight, 0.54),
        woodSlatMat
      );
      pilaster.position.set(
        wallX - side * 0.13,
        floorBase + pilasterHeight / 2 + 0.05,
        fz
      );
      pilaster.castShadow = false;
      pilaster.receiveShadow = true;
      group.add(pilaster);

      // Concealed thin vertical warm amber LED cove strip along front edge of pilaster
      const ledStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, pilasterHeight - 0.7, 0.035),
        amberLedMat
      );
      ledStrip.position.set(
        wallX - side * 0.05,
        floorBase + pilasterHeight / 2 + 0.08,
        fz - 0.285
      );
      group.add(ledStrip);
    });

    // Side surround Atmos speaker pods
    [5.7, 8.3, 10.9, 13.5, 16.0].forEach((sz, idx) => {
      const spY = 4.6 + idx * 0.28;
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.42, 0.34),
        brushedMetalMat
      );
      sp.position.set(wallX - side * 0.14, spY, sz);
      sp.rotation.y = side * -0.25;
      group.add(sp);
    });

    // Side fire EXIT door alcove near the front
    const doorZ = 2.65;
    const doorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.35, 1.15),
      brushedMetalMat
    );
    doorFrame.position.set(wallX - side * 0.07, 1.175, doorZ);
    group.add(doorFrame);

    const doorPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.22, 1.0),
      velvetBlackMat
    );
    doorPanel.position.set(wallX - side * 0.075, 1.11, doorZ);
    group.add(doorPanel);

    // Glowing green EXIT sign above door
    const exitMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      emissiveMap: exitTex,
      emissive: 0x39d98a,
      emissiveIntensity: 1.05,
      roughness: 0.35,
    });
    const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.21), exitMat);
    exitSign.position.set(wallX - side * 0.18, 2.68, doorZ);
    exitSign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(exitSign);
  });

  // 7. Back Wall, Rear Entrance Doors & Projection Booth Window
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.4, ROOM.ceilingBackY + 0.6, 0.35),
    acousticWallMat
  );
  backWall.position.set(0, ROOM.ceilingBackY / 2, ROOM.backWallZ + 0.175);
  group.add(backWall);

  // Rear walkway architectural details: twin entrance doors aligned with aisles
  const backFloorY = (SEATING.rows.length - 1) * SEATING.rowRise;
  aislePositionsX.forEach((ax) => {
    const entryFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 2.55, 0.16),
      brushedMetalMat
    );
    entryFrame.position.set(ax, backFloorY + 1.275, ROOM.backWallZ - 0.04);
    group.add(entryFrame);

    // Double dark acoustic entrance door panels with center seam
    [-0.35, 0.35].forEach((dx) => {
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.66, 2.4, 0.14),
        velvetBlackMat
      );
      leaf.position.set(ax + dx, backFloorY + 1.2, ROOM.backWallZ - 0.055);
      group.add(leaf);

      // Subtle vertical brushed-metal push bar
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.52, 0.05),
        brushedMetalMat
      );
      handle.position.set(
        ax + dx + (dx < 0 ? 0.22 : -0.22),
        backFloorY + 1.15,
        ROOM.backWallZ - 0.14
      );
      group.add(handle);
    });

    // Warm entrance wall header glow strip
    const headerLight = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.04, 0.05),
      amberLedMat
    );
    headerLight.position.set(ax, backFloorY + 2.59, ROOM.backWallZ - 0.12);
    group.add(headerLight);

    // Glowing green EXIT sign above each rear entrance
    const rearExitMat = new THREE.MeshStandardMaterial({
      map: exitTex,
      emissiveMap: exitTex,
      emissive: 0x39d98a,
      emissiveIntensity: 1.0,
      roughness: 0.35,
    });
    const rearExit = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.2), rearExitMat);
    rearExit.position.set(ax, backFloorY + 2.84, ROOM.backWallZ - 0.12);
    rearExit.rotation.y = Math.PI;
    group.add(rearExit);
  });

  // Subtle decorative slatted walnut pilasters on back wall flanking booth
  [-6.2, -1.9, 1.9, 6.2].forEach((px) => {
    const backPilasterH = ROOM.ceilingBackY - backFloorY - 0.55;
    const pilaster = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, backPilasterH, 0.22),
      woodSlatMat
    );
    pilaster.position.set(px, backFloorY + backPilasterH / 2 + 0.05, ROOM.backWallZ - 0.11);
    group.add(pilaster);
  });

  // Sleek dark glass booth window at center top of back wall
  const boothY = 6.25;
  const boothFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.75, 1.18, 0.16),
    brushedMetalMat
  );
  boothFrame.position.set(0, boothY, ROOM.backWallZ - 0.03);
  group.add(boothFrame);

  const boothGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.48, 0.94),
    new THREE.MeshStandardMaterial({
      color: 0x1e2c44,
      emissive: 0x4a76a8,
      emissiveIntensity: 0.38,
      roughness: 0.12,
      metalness: 0.9,
    })
  );
  boothGlass.position.set(0, boothY, ROOM.backWallZ - 0.12);
  boothGlass.rotation.y = Math.PI;
  group.add(boothGlass);

  // Bright projector lens glow inside window
  const lensGlow = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 24),
    new THREE.MeshBasicMaterial({ color: 0xe6f2ff })
  );
  lensGlow.position.set(0, boothY - 0.04, ROOM.backWallZ - 0.13);
  lensGlow.rotation.y = Math.PI;
  group.add(lensGlow);

  // Subtle volumetric projector light cone from booth toward screen
  const beamCone = buildProjectorBeam(0, boothY - 0.04, ROOM.backWallZ - 0.15);
  group.add(beamCone);

  // 8. Coffered Acoustic Ceiling, Stepped Baffles & Pinhole Downlights
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width + 0.6, 0.3, wallLength + 0.6),
    ceilingMat
  );
  ceiling.position.set(0, ROOM.ceilingFrontY + 0.05, wallCenterZ);
  ceiling.rotation.x = Math.atan2(ROOM.ceilingFrontY - ROOM.ceilingBackY, wallLength);
  group.add(ceiling);

  const downlightMat = new THREE.MeshBasicMaterial({ color: 0xffd79e });
  const baffleCount = 7;
  for (let i = 0; i < baffleCount; i++) {
    const bz = 1.6 + i * 2.45;
    const t = (bz - ROOM.frontWallZ) / wallLength;
    const ceilY = ROOM.ceilingFrontY + (ROOM.ceilingBackY - ROOM.ceilingFrontY) * t;

    const baffle = new THREE.Mesh(
      new THREE.BoxGeometry(ROOM.width - 1.1, 0.28, 0.56),
      baffleMat
    );
    baffle.position.set(0, ceilY - 0.24, bz);
    group.add(baffle);

    // Subtle warm ceiling cove edge strip on every second baffle
    if (i % 2 === 0 && i < baffleCount - 1) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(ROOM.width - 3.6, 0.025, 0.035),
        new THREE.MeshStandardMaterial({
          color: 0xffbe66,
          emissive: 0xff9e38,
          emissiveIntensity: 0.9,
        })
      );
      strip.position.set(0, ceilY - 0.38, bz - 0.26);
      group.add(strip);
    }

    // Recessed pinhole aisle downlights
    aislePositionsX.forEach((ax) => {
      const lightDisc = new THREE.Mesh(new THREE.CircleGeometry(0.065, 16), downlightMat);
      lightDisc.rotation.x = Math.PI / 2;
      lightDisc.position.set(ax, ceilY - 0.386, bz);
      group.add(lightDisc);
    });
  }

  // 9. Cinema Lighting Rig
  const lights = buildLightingRig(scene);
  scene.add(group);

  return {
    group,
    screenBounceLight: lights.screenBounceLight,
    dispose: () => {
      carpetTex.dispose();
      acousticTex.dispose();
      woodSlatTex.dispose();
      exitTex.dispose();
    },
  };
}

function buildCurvedScreen(screenTexture, velvetBlackMat, brushedMetalMat) {
  const container = new THREE.Group();
  container.name = "CinemaScreen";

  const segX = 48;
  const segY = 12;

  // Main curved cinema screen plane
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
  screenMesh.name = "MovieScreenSurface";
  container.add(screenMesh);

  // Matte-black velvet curved backing & masking frame around the screen
  const outerW = SCREEN.width + SCREEN.frameThickness * 2;
  const outerH = SCREEN.height + SCREEN.frameThickness * 2;
  const backingGeo = new THREE.BoxGeometry(outerW, outerH, SCREEN.frameDepth, segX, 1, 1);
  const bPos = backingGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const localCurve = getScreenSurfaceZ(x) - SCREEN.centerZ;
    bPos.setZ(i, bPos.getZ(i) + localCurve - SCREEN.frameDepth * 0.54);
  }
  backingGeo.computeVertexNormals();

  const backingMesh = new THREE.Mesh(backingGeo, velvetBlackMat);
  backingMesh.position.set(SCREEN.centerX, SCREEN.centerY, SCREEN.centerZ);
  container.add(backingMesh);

  // Thin brushed metallic bottom chin trim below masking border
  const chinGeo = new THREE.BoxGeometry(outerW, 0.045, 0.08, segX, 1, 1);
  const cPos = chinGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    cPos.setZ(i, cPos.getZ(i) + (getScreenSurfaceZ(x) - SCREEN.centerZ) + 0.01);
  }
  chinGeo.computeVertexNormals();
  const chin = new THREE.Mesh(chinGeo, brushedMetalMat);
  chin.position.set(
    SCREEN.centerX,
    SCREEN.centerY - outerH / 2 + 0.02,
    SCREEN.centerZ
  );
  container.add(chin);

  return container;
}

function buildProjectorBeam(originX, originY, originZ) {
  const targetZ = SCREEN.centerZ + 0.4;
  const targetY = SCREEN.centerY + 0.3;
  const length = originZ - targetZ;

  // Tapered cone: small at projector booth (-Z end after lookAt), wide at screen (+Z end aimed by lookAt)
  const beamGeo = new THREE.CylinderGeometry(2.85, 0.14, length, 24, 1, true);
  beamGeo.rotateX(Math.PI / 2);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x7fb4eb,
    transparent: true,
    opacity: 0.028,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(originX, (originY + targetY) / 2, (originZ + targetZ) / 2);
  beam.lookAt(0, targetY, targetZ);
  return beam;
}

function buildLightingRig(scene) {
  // Balanced hemisphere light so burgundy velvet seats and architecture read clearly
  const hemiLight = new THREE.HemisphereLight(0x526487, 0x241618, 0.72);
  scene.add(hemiLight);

  // Subtle ambient fill
  const ambientLight = new THREE.AmbientLight(0x282d3d, 0.55);
  scene.add(ambientLight);

  // Dynamic soft bounce light cast from the movie screen into the auditorium
  const screenBounceLight = new THREE.PointLight(0x5d84b0, 48, 28, 1.35);
  screenBounceLight.position.set(0, SCREEN.centerY + 0.2, 1.2);
  scene.add(screenBounceLight);

  // Soft elevated overhead key so seat contours & armrests catch specular highlights
  const dirKey = new THREE.DirectionalLight(0xffdfb0, 0.62);
  dirKey.position.set(4.5, 11.5, 9.0);
  dirKey.target.position.set(0, 1.5, 8.0);
  scene.add(dirKey);
  scene.add(dirKey.target);

  // Warm wall-washer accent lights along the left and right auditorium walls
  const wallLightZ = [5.4, 12.2];
  [-1, 1].forEach((side) => {
    wallLightZ.forEach((wz, idx) => {
      const pLight = new THREE.PointLight(0xffab57, 13.5, 14, 1.55);
      pLight.position.set(side * (ROOM.halfWidth - 0.9), 3.6 + idx * 2.2, wz);
      scene.add(pLight);
    });
  });

  // Gentle rear ceiling fill so upper Row J and overview corner stay readable
  const rearFill = new THREE.PointLight(0x88a4cc, 14, 18, 1.45);
  rearFill.position.set(0, 7.6, 15.8);
  scene.add(rearFill);

  return { screenBounceLight };
}

function computeAisleCentersX() {
  const centerBlockW = SEATING.centerBlockCount * SEATING.seatPitch;
  const leftAisleX = -centerBlockW / 2 - SEATING.aisleWidth / 2;
  const rightAisleX = centerBlockW / 2 + SEATING.aisleWidth / 2;
  return [leftAisleX, rightAisleX];
}
