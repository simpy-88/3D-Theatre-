import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  SCREEN,
  SEATING,
  SEAT_COLORS,
  UNAVAILABLE_SEATS,
  getRowPlan,
  getRowCurveOffsetZ,
} from "./config.js";

/**
 * Builds all ~440 curved-row INOX LUXE IMAX cinema seats using THREE.InstancedMesh
 * for ultra-smooth browser performance (~11 draw calls total instead of 4,000+!).
 *
 * Every seat includes: contoured thick backrest, ergonomic headrest, deep cushion,
 * wide armrests, recessed cupholder, pedestal base, and instant O(1) raycast picking
 * via instanceId.
 */
export function buildSeats(scene) {
  const seatsGroup = new THREE.Group();
  seatsGroup.name = "ImaxSeats";

  const seatsById = new Map();
  const seatList = [];

  // Compute exact 3D curved layout positions for all ~440 seats
  SEATING.rows.forEach((rowLetter, rowIndex) => {
    const floorY = rowIndex * SEATING.rowRise;
    const baseRowZ = SEATING.firstRowZ + rowIndex * SEATING.rowPitch;
    const slots = computeRowSlots(rowLetter);

    slots.forEach((slot) => {
      const seatId = `${rowLetter}${slot.number}`;
      const status = UNAVAILABLE_SEATS.has(seatId) ? "unavailable" : "available";
      const z = baseRowZ + getRowCurveOffsetZ(slot.x);
      const pos = new THREE.Vector3(slot.x, floorY, z);

      // Rotate each seat smoothly inward perpendicular to the row arc facing the screen
      const yaw = Math.atan2(-slot.x, z - SCREEN.centerZ) * 0.42;

      // Exact seated eye-level world position
      const eyeLocal = new THREE.Vector3(0, SEATING.eyeHeight, SEATING.eyeOffsetZ);
      const eyeWorld = eyeLocal
        .clone()
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
        .add(pos);

      const screenCenter = new THREE.Vector3(
        SCREEN.centerX,
        SCREEN.centerY,
        SCREEN.centerZ
      );
      const distanceToScreen = eyeWorld.distanceTo(screenCenter);
      const dx = eyeWorld.x - SCREEN.centerX;
      const dz = eyeWorld.z - SCREEN.centerZ;
      const horizAngleDeg = Math.round(Math.abs((Math.atan2(dx, dz) * 180) / Math.PI));

      const seatData = {
        index: seatList.length,
        id: seatId,
        row: rowLetter,
        rowIndex,
        number: slot.number,
        section: slot.section,
        status,
        position: pos,
        eyePosition: eyeWorld,
        yaw,
        distanceToScreen,
        horizAngleDeg,
        sightlineLabel: computeSightlineRating(distanceToScreen, horizAngleDeg, rowIndex),
      };

      seatsById.set(seatId, seatData);
      seatList.push(seatData);
    });
  });

  const count = seatList.length;

  // Shared high-craft seat part geometries
  const cushionGeo = new RoundedBoxGeometry(0.47, 0.13, 0.46, 2, 0.032);
  const backrestGeo = new RoundedBoxGeometry(0.47, 0.62, 0.13, 2, 0.036);
  const headrestGeo = new RoundedBoxGeometry(0.43, 0.19, 0.14, 2, 0.042);
  const basePlateGeo = new THREE.BoxGeometry(0.24, 0.025, 0.24);
  const pedestalGeo = new RoundedBoxGeometry(0.1, 0.34, 0.16, 2, 0.014);
  const armrestPostGeo = new RoundedBoxGeometry(0.062, 0.33, 0.24, 1, 0.01);
  const armrestPadGeo = new RoundedBoxGeometry(0.074, 0.042, 0.39, 2, 0.014);
  const cupOuterGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.044, 12);
  const cupInnerGeo = new THREE.CylinderGeometry(0.032, 0.029, 0.046, 10);
  const cupRimGeo = new THREE.RingGeometry(0.032, 0.041, 14);
  cupRimGeo.rotateX(-Math.PI / 2);

  // Invisible raycast hit-box geometry (1 InstancedMesh handles all 440 seats!)
  const hitBoxGeo = new THREE.BoxGeometry(0.55, 1.06, 0.6);

  // Upholstery material uses per-instance color (white base so instanceColor controls exact tint)
  const upholsteryMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.06,
  });

  const frameMetalMat = new THREE.MeshStandardMaterial({
    color: 0x181b22,
    roughness: 0.48,
    metalness: 0.68,
  });

  const leatherPadMat = new THREE.MeshStandardMaterial({
    color: 0x14171d,
    roughness: 0.56,
    metalness: 0.1,
  });

  const cupInnerMat = new THREE.MeshStandardMaterial({
    color: 0x050608,
    roughness: 0.92,
  });

  // Subtle warm-tinted cupholder rim echo visible in reference photos
  const cupRimMat = new THREE.MeshBasicMaterial({
    color: 0x6f5a4a,
    transparent: true,
    opacity: 0.65,
  });

  const hitBoxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  // Create InstancedMeshes
  const cushionMesh = new THREE.InstancedMesh(cushionGeo, upholsteryMat, count);
  const backrestMesh = new THREE.InstancedMesh(backrestGeo, upholsteryMat, count);
  const headrestMesh = new THREE.InstancedMesh(headrestGeo, upholsteryMat, count);
  const basePlateMesh = new THREE.InstancedMesh(basePlateGeo, frameMetalMat, count);
  const pedestalMesh = new THREE.InstancedMesh(pedestalGeo, frameMetalMat, count);
  const armrestPostMesh = new THREE.InstancedMesh(armrestPostGeo, frameMetalMat, count * 2);
  const armrestPadMesh = new THREE.InstancedMesh(armrestPadGeo, leatherPadMat, count * 2);
  const cupOuterMesh = new THREE.InstancedMesh(cupOuterGeo, frameMetalMat, count);
  const cupInnerMesh = new THREE.InstancedMesh(cupInnerGeo, cupInnerMat, count);
  const cupRimMesh = new THREE.InstancedMesh(cupRimGeo, cupRimMat, count);
  const hitBoxMesh = new THREE.InstancedMesh(hitBoxGeo, hitBoxMat, count);
  hitBoxMesh.name = "SeatRaycastInstances";

  // Matrix assembly helpers
  const seatMatrix = new THREE.Matrix4();
  const localMatrix = new THREE.Matrix4();
  const finalMatrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scaleOne = new THREE.Vector3(1, 1, 1);
  const tmpPos = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  function composeLocal(px, py, pz, rx = 0) {
    euler.set(rx, 0, 0);
    quat.setFromEuler(euler);
    tmpPos.set(px, py, pz);
    localMatrix.compose(tmpPos, quat, scaleOne);
    finalMatrix.multiplyMatrices(seatMatrix, localMatrix);
    return finalMatrix;
  }

  seatList.forEach((seat, i) => {
    euler.set(0, seat.yaw, 0);
    quat.setFromEuler(euler);
    seatMatrix.compose(seat.position, quat, scaleOne);

    basePlateMesh.setMatrixAt(i, composeLocal(0, 0.0125, 0.02));
    pedestalMesh.setMatrixAt(i, composeLocal(0, 0.19, 0.04));
    cushionMesh.setMatrixAt(i, composeLocal(0, 0.43, -0.02, 0.06));
    backrestMesh.setMatrixAt(i, composeLocal(0, 0.72, 0.21, -0.2));
    headrestMesh.setMatrixAt(i, composeLocal(0, 0.99, 0.26, -0.14));

    // Left & right armrests
    armrestPostMesh.setMatrixAt(i * 2, composeLocal(-0.26, 0.43, 0.04));
    armrestPostMesh.setMatrixAt(i * 2 + 1, composeLocal(0.26, 0.43, 0.04));
    armrestPadMesh.setMatrixAt(i * 2, composeLocal(-0.26, 0.61, -0.01));
    armrestPadMesh.setMatrixAt(i * 2 + 1, composeLocal(0.26, 0.61, -0.01));

    // Recessed cupholder on right armrest
    cupOuterMesh.setMatrixAt(i, composeLocal(0.26, 0.61, -0.2));
    cupInnerMesh.setMatrixAt(i, composeLocal(0.26, 0.612, -0.2));
    cupRimMesh.setMatrixAt(i, composeLocal(0.26, 0.634, -0.2));

    // Generous raycast hitbox for silky-smooth picking
    hitBoxMesh.setMatrixAt(i, composeLocal(0, 0.54, 0.02));

    // Initial upholstery instance color
    tmpColor.setHex(
      seat.status === "unavailable" ? SEAT_COLORS.unavailable : SEAT_COLORS.available
    );
    cushionMesh.setColorAt(i, tmpColor);
    backrestMesh.setColorAt(i, tmpColor);
    headrestMesh.setColorAt(i, tmpColor);
  });

  [
    cushionMesh,
    backrestMesh,
    headrestMesh,
    basePlateMesh,
    pedestalMesh,
    armrestPostMesh,
    armrestPadMesh,
    cupOuterMesh,
    cupInnerMesh,
    cupRimMesh,
    hitBoxMesh,
  ].forEach((m) => {
    m.instanceMatrix.needsUpdate = true;
    seatsGroup.add(m);
  });

  cushionMesh.instanceColor.needsUpdate = true;
  backrestMesh.instanceColor.needsUpdate = true;
  headrestMesh.instanceColor.needsUpdate = true;

  // Single movable glowing blue floor selection ring
  const ringGeo = new THREE.RingGeometry(0.32, 0.37, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x5ca6ff,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.visible = false;
  seatsGroup.add(selectionRing);

  scene.add(seatsGroup);

  let selectedId = null;
  let hoveredId = null;

  function applyVisualState(seat) {
    if (!seat) return;
    const isSelected = seat.id === selectedId;
    const isHovered = seat.id === hoveredId;

    let hex;
    if (seat.status === "unavailable") {
      hex = isHovered ? SEAT_COLORS.unavailableHover : SEAT_COLORS.unavailable;
    } else if (isSelected) {
      hex = SEAT_COLORS.selected;
    } else if (isHovered) {
      hex = SEAT_COLORS.availableHover;
    } else {
      hex = SEAT_COLORS.available;
    }

    tmpColor.setHex(hex);
    cushionMesh.setColorAt(seat.index, tmpColor);
    backrestMesh.setColorAt(seat.index, tmpColor);
    headrestMesh.setColorAt(seat.index, tmpColor);
    cushionMesh.instanceColor.needsUpdate = true;
    backrestMesh.instanceColor.needsUpdate = true;
    headrestMesh.instanceColor.needsUpdate = true;

    if (isSelected) {
      selectionRing.position.set(seat.position.x, seat.position.y + 0.014, seat.position.z + 0.01);
      selectionRing.visible = true;
    }
  }

  function setHoveredSeat(seatId) {
    if (hoveredId === seatId) return;
    const prev = seatsById.get(hoveredId);
    hoveredId = seatId;
    if (prev) applyVisualState(prev);
    const next = seatsById.get(hoveredId);
    if (next) applyVisualState(next);
  }

  function setSelectedSeat(seatId) {
    if (seatId === null) {
      const prev = seatsById.get(selectedId);
      selectedId = null;
      selectionRing.visible = false;
      if (prev) applyVisualState(prev);
      return null;
    }

    const candidate = seatsById.get(seatId);
    // Single-source guard: unavailable/booked seats cannot be selected
    if (!candidate || candidate.status === "unavailable") {
      return null;
    }

    if (selectedId === seatId) return candidate;
    const prev = seatsById.get(selectedId);
    selectedId = seatId;
    if (prev) applyVisualState(prev);
    applyVisualState(candidate);
    return candidate;
  }

  function getSeatStats() {
    let available = 0;
    let unavailable = 0;
    seatList.forEach((s) => {
      if (s.status === "available") available++;
      else unavailable++;
    });
    return {
      total: seatList.length,
      available,
      unavailable,
    };
  }

  return {
    group: seatsGroup,
    seatsById,
    seatList,
    raycastTargets: [hitBoxMesh],
    getSeatByInstanceId: (instanceId) => seatList[instanceId] || null,
    setHoveredSeat,
    setSelectedSeat,
    getSelectedSeat: () => seatsById.get(selectedId) || null,
    getHoveredSeat: () => seatsById.get(hoveredId) || null,
    getSeatStats,
    dispose: () => {
      [
        cushionGeo, backrestGeo, headrestGeo, basePlateGeo, pedestalGeo,
        armrestPostGeo, armrestPadGeo, cupOuterGeo, cupInnerGeo, cupRimGeo,
        hitBoxGeo, ringGeo,
      ].forEach((g) => g.dispose());
      [
        upholsteryMat, frameMetalMat, leatherPadMat, cupInnerMat,
        cupRimMat, hitBoxMat, ringMat,
      ].forEach((m) => m.dispose());
    },
  };
}

function computeRowSlots(rowLetter) {
  const plan = getRowPlan(rowLetter);
  const p = SEATING.seatPitch;
  const aisle = SEATING.aisleWidth;
  const centerHalfW = (plan.center * p) / 2;

  const slots = [];
  let seatNumber = 1;

  // Left Wing
  const leftRightEdge = -centerHalfW - aisle;
  for (let i = 0; i < plan.left; i++) {
    const x = leftRightEdge - (plan.left - i - 0.5) * p;
    slots.push({ number: seatNumber++, x, section: "Left Wing" });
  }

  // Center Block
  for (let i = 0; i < plan.center; i++) {
    const x = -centerHalfW + (i + 0.5) * p;
    slots.push({ number: seatNumber++, x, section: "Center Block" });
  }

  // Right Wing
  const rightLeftEdge = centerHalfW + aisle;
  for (let i = 0; i < plan.right; i++) {
    const x = rightLeftEdge + (i + 0.5) * p;
    slots.push({ number: seatNumber++, x, section: "Right Wing" });
  }

  return slots;
}

function computeSightlineRating(distance, horizAngleDeg, rowIndex) {
  if (distance >= 12.8 && distance <= 18.8 && horizAngleDeg <= 14) {
    return "IMAX Sweet Spot";
  }
  if (distance < 9.5) {
    return horizAngleDeg <= 22 ? "Front · Immersive IMAX" : "Front · Steep Angle";
  }
  if (rowIndex >= 13) {
    return horizAngleDeg <= 15 ? "Rear Panorama" : "Rear · Angled";
  }
  if (horizAngleDeg > 24) {
    return "Side Wing · Angled";
  }
  return "Balanced View";
}
