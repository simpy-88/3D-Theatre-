import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  SCREEN,
  SEATING,
  SEAT_COLORS,
  UNAVAILABLE_SEATS,
} from "./config.js";
import { createSeatNumberTexture } from "./textures.js";

/**
 * Builds all 160 individually selectable, realistically proportioned cinema seats
 * with shared BufferGeometry for performance and per-seat state materials.
 */
export function buildSeats(scene) {
  const seatsGroup = new THREE.Group();
  seatsGroup.name = "CinemaSeats";

  const seatsById = new Map();
  const seatList = [];
  const raycastTargets = [];

  // Shared geometries across every seat (1 seat = 1 luxury cinema rocker facing -Z)
  const cushionGeo = new RoundedBoxGeometry(0.49, 0.125, 0.48, 3, 0.032);
  const backrestGeo = new RoundedBoxGeometry(0.49, 0.62, 0.12, 3, 0.036);
  const headrestGeo = new RoundedBoxGeometry(0.45, 0.19, 0.135, 3, 0.042);
  const armrestPadGeo = new RoundedBoxGeometry(0.078, 0.045, 0.4, 2, 0.015);
  const armrestPostGeo = new RoundedBoxGeometry(0.068, 0.34, 0.28, 2, 0.01);
  const pedestalGeo = new RoundedBoxGeometry(0.11, 0.34, 0.18, 2, 0.015);
  const basePlateGeo = new THREE.BoxGeometry(0.28, 0.03, 0.28);
  const cupOuterGeo = new THREE.CylinderGeometry(0.043, 0.039, 0.045, 14);
  const cupInnerGeo = new THREE.CylinderGeometry(0.033, 0.03, 0.046, 12);
  const seatPlateGeo = new THREE.PlaneGeometry(0.085, 0.085);
  const selectionRingGeo = new THREE.RingGeometry(0.32, 0.37, 28);
  selectionRingGeo.rotateX(-Math.PI / 2);

  // Invisible generous raycast box so hovering between seat parts never flickers
  const hitBoxGeo = new THREE.BoxGeometry(0.56, 1.05, 0.62);

  // Shared structural materials (metal, leatherette, cup holder)
  const frameMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1d2028,
    roughness: 0.48,
    metalness: 0.72,
  });

  const leatherPadMat = new THREE.MeshStandardMaterial({
    color: 0x17181d,
    roughness: 0.56,
    metalness: 0.12,
  });

  const cupInnerMat = new THREE.MeshStandardMaterial({
    color: 0x050608,
    roughness: 0.9,
    metalness: 0.1,
  });

  const hitBoxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x5da0ff,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  // Pre-build seat number badge textures (1–16)
  const seatNumberMaterials = new Map();
  const totalPerRow =
    SEATING.leftWingCount + SEATING.centerBlockCount + SEATING.rightWingCount;
  for (let n = 1; n <= totalPerRow; n++) {
    const tex = createSeatNumberTexture(n);
    seatNumberMaterials.set(
      n,
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: 0xd9a857,
        emissiveIntensity: 0.25,
        roughness: 0.45,
      })
    );
  }

  // Compute exact seat X positions left-to-right (from viewer's perspective facing -Z)
  const layoutSlots = computeRowSlots();

  SEATING.rows.forEach((rowLetter, rowIndex) => {
    const floorY = rowIndex * SEATING.rowRise;
    const rowZ = SEATING.firstRowZ + rowIndex * SEATING.rowPitch;

    layoutSlots.forEach((slot) => {
      const seatId = `${rowLetter}${slot.number}`;
      const isUnavailable = UNAVAILABLE_SEATS.has(seatId);
      const status = isUnavailable ? "unavailable" : "available";

      const seatGroup = new THREE.Group();
      seatGroup.name = `Seat_${seatId}`;
      seatGroup.position.set(slot.x, floorY, rowZ);

      // Gentle toe-in angle on wing seats so they subtly face the curved screen
      const toeIn = Math.atan2(-slot.x, rowZ - SCREEN.centerZ) * 0.32;
      seatGroup.rotation.y = toeIn;

      // Per-seat upholstery material so hover & selection updates are instant
      const initialStyle = isUnavailable
        ? SEAT_COLORS.unavailable
        : SEAT_COLORS.available;
      const upholsteryMat = new THREE.MeshStandardMaterial({
        color: initialStyle.color,
        emissive: initialStyle.emissive,
        emissiveIntensity: initialStyle.emissiveIntensity,
        roughness: initialStyle.roughness,
        metalness: initialStyle.metalness,
      });

      // Floor base plate & pedestal
      const basePlate = new THREE.Mesh(basePlateGeo, frameMetalMat);
      basePlate.position.set(0, 0.015, 0.02);
      seatGroup.add(basePlate);

      const pedestal = new THREE.Mesh(pedestalGeo, frameMetalMat);
      pedestal.position.set(0, 0.19, 0.04);
      seatGroup.add(pedestal);

      // Contoured seat cushion
      const cushion = new THREE.Mesh(cushionGeo, upholsteryMat);
      cushion.position.set(0, 0.43, -0.02);
      cushion.rotation.x = 0.06; // Slight ergonomic thigh tilt
      seatGroup.add(cushion);

      // Contoured reclined backrest
      const backrest = new THREE.Mesh(backrestGeo, upholsteryMat);
      backrest.position.set(0, 0.72, 0.21);
      backrest.rotation.x = -0.2; // Comfortable 11.5° recline
      seatGroup.add(backrest);

      // Plush headrest bolster
      const headrest = new THREE.Mesh(headrestGeo, upholsteryMat);
      headrest.position.set(0, 0.99, 0.26);
      headrest.rotation.x = -0.14;
      seatGroup.add(headrest);

      // Side armrests & cup holder
      [-0.275, 0.275].forEach((ax, idx) => {
        const post = new THREE.Mesh(armrestPostGeo, frameMetalMat);
        post.position.set(ax, 0.43, 0.04);
        seatGroup.add(post);

        const pad = new THREE.Mesh(armrestPadGeo, leatherPadMat);
        pad.position.set(ax, 0.61, -0.01);
        seatGroup.add(pad);

        // Recessed cup holder on the right armrest of each seat
        if (idx === 1) {
          const cupOuter = new THREE.Mesh(cupOuterGeo, frameMetalMat);
          cupOuter.position.set(ax, 0.61, -0.21);
          seatGroup.add(cupOuter);

          const cupInner = new THREE.Mesh(cupInnerGeo, cupInnerMat);
          cupInner.position.set(ax, 0.612, -0.21);
          seatGroup.add(cupInner);
        }
      });

      // Small seat number plaque on front center edge of seat base
      const numPlate = new THREE.Mesh(
        seatPlateGeo,
        seatNumberMaterials.get(slot.number)
      );
      numPlate.position.set(0, 0.35, -0.255);
      numPlate.rotation.y = Math.PI;
      seatGroup.add(numPlate);

      // Subtle glowing floor ring (visible when selected)
      const selectRing = new THREE.Mesh(selectionRingGeo, ringMat);
      selectRing.position.set(0, 0.012, 0.01);
      selectRing.visible = false;
      seatGroup.add(selectRing);

      // Compute viewer eye-level world position & optical metrics relative to screen
      const eyeLocal = new THREE.Vector3(0, SEATING.eyeHeight, SEATING.eyeOffsetZ);
      const eyeWorld = eyeLocal.clone().applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        toeIn
      );
      eyeWorld.add(seatGroup.position);

      const screenCenter = new THREE.Vector3(
        SCREEN.centerX,
        SCREEN.centerY,
        SCREEN.centerZ
      );
      const distanceToScreen = eyeWorld.distanceTo(screenCenter);
      const dx = eyeWorld.x - SCREEN.centerX;
      const dz = eyeWorld.z - SCREEN.centerZ;
      const horizAngleDeg = Math.round(Math.abs((Math.atan2(dx, dz) * 180) / Math.PI));
      const sightlineLabel = computeSightlineRating(distanceToScreen, horizAngleDeg, rowIndex);

      const seatData = {
        id: seatId,
        row: rowLetter,
        rowIndex,
        number: slot.number,
        section: slot.section,
        status, // "available" | "unavailable"
        position: seatGroup.position.clone(),
        eyePosition: eyeWorld,
        toeIn,
        distanceToScreen,
        horizAngleDeg,
        sightlineLabel,
        group: seatGroup,
        upholsteryMat,
        selectRing,
      };

      // Invisible hit-box used exclusively for silky-smooth raycasting
      const hitMesh = new THREE.Mesh(hitBoxGeo, hitBoxMat);
      hitMesh.position.set(0, 0.54, 0.02);
      hitMesh.userData.seatId = seatId;
      seatGroup.add(hitMesh);
      raycastTargets.push(hitMesh);

      seatsById.set(seatId, seatData);
      seatList.push(seatData);
      seatsGroup.add(seatGroup);
    });
  });

  scene.add(seatsGroup);

  let selectedId = null;
  let hoveredId = null;

  function applyVisualState(seat) {
    if (!seat) return;
    const isSelected = seat.id === selectedId;
    const isHovered = seat.id === hoveredId;

    let style;
    if (seat.status === "unavailable") {
      if (isSelected) style = SEAT_COLORS.unavailableSelected;
      else if (isHovered) style = SEAT_COLORS.unavailableHover;
      else style = SEAT_COLORS.unavailable;
    } else {
      if (isSelected) style = SEAT_COLORS.selected;
      else if (isHovered) style = SEAT_COLORS.availableHover;
      else style = SEAT_COLORS.available;
    }

    seat.upholsteryMat.color.setHex(style.color);
    seat.upholsteryMat.emissive.setHex(style.emissive);
    seat.upholsteryMat.emissiveIntensity = style.emissiveIntensity;
    seat.upholsteryMat.roughness = style.roughness;
    seat.upholsteryMat.metalness = style.metalness;
    seat.selectRing.visible = isSelected;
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
    raycastTargets,
    setHoveredSeat,
    setSelectedSeat,
    getSelectedSeat: () => seatsById.get(selectedId) || null,
    getHoveredSeat: () => seatsById.get(hoveredId) || null,
    getSeatStats,
    dispose: () => {
      cushionGeo.dispose();
      backrestGeo.dispose();
      headrestGeo.dispose();
      armrestPadGeo.dispose();
      armrestPostGeo.dispose();
      pedestalGeo.dispose();
      basePlateGeo.dispose();
      cupOuterGeo.dispose();
      cupInnerGeo.dispose();
      seatPlateGeo.dispose();
      selectionRingGeo.dispose();
      hitBoxGeo.dispose();
      frameMetalMat.dispose();
      leatherPadMat.dispose();
      cupInnerMat.dispose();
      hitBoxMat.dispose();
      ringMat.dispose();
      seatNumberMaterials.forEach((m) => {
        if (m.map) m.map.dispose();
        m.dispose();
      });
      seatList.forEach((s) => s.upholsteryMat.dispose());
    },
  };
}

function computeRowSlots() {
  const slots = [];
  const p = SEATING.seatPitch;
  const aisle = SEATING.aisleWidth;
  const centerHalfW = (SEATING.centerBlockCount * p) / 2;

  let seatNumber = 1;

  // Left Wing (seats 1–3)
  const leftWingRightEdge = -centerHalfW - aisle;
  for (let i = 0; i < SEATING.leftWingCount; i++) {
    const x =
      leftWingRightEdge - (SEATING.leftWingCount - i - 0.5) * p;
    slots.push({ number: seatNumber++, x, section: "Left Wing" });
  }

  // Center Block (seats 4–13)
  for (let i = 0; i < SEATING.centerBlockCount; i++) {
    const x = -centerHalfW + (i + 0.5) * p;
    slots.push({ number: seatNumber++, x, section: "Center Block" });
  }

  // Right Wing (seats 14–16)
  const rightWingLeftEdge = centerHalfW + aisle;
  for (let i = 0; i < SEATING.rightWingCount; i++) {
    const x = rightWingLeftEdge + (i + 0.5) * p;
    slots.push({ number: seatNumber++, x, section: "Right Wing" });
  }

  return slots;
}

function computeSightlineRating(distance, horizAngleDeg, rowIndex) {
  if (distance >= 10.2 && distance <= 14.2 && horizAngleDeg <= 12) {
    return "Optimal Sweet Spot";
  }
  if (distance < 7.8) {
    return horizAngleDeg <= 18 ? "Front · Very Immersive" : "Front · Steep Angle";
  }
  if (rowIndex >= 8) {
    return horizAngleDeg <= 14 ? "Elevated Rear Panorama" : "Rear · Angled View";
  }
  if (horizAngleDeg > 20) {
    return "Side Wing · Angled";
  }
  return "Great Balanced View";
}

