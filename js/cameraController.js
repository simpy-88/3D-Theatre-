import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CAMERA_CONFIG, ROOM, SCREEN, SEATING } from "./config.js";

/**
 * Dual-mode 360° cinema camera controller:
 * - "overview": Unrestricted 360° horizontal OrbitControls centered inside the auditorium
 *               with wide vertical tilt to inspect floor, seats, walls, rear entrance, and ceiling.
 * - "seat": Camera eye position locked at the selected seat's eye level, initially oriented
 *           toward the cinema screen, allowing full 360° horizontal look-around, wide vertical
 *           pitch (floor to ceiling without flipping), and smooth scroll zoom (FOV).
 */
export function createCameraController(camera, domElement, onModeChange) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.enableRotate = true;
  controls.enableZoom = true;

  // Unrestricted 360-degree horizontal rotation
  controls.minAzimuthAngle = -Infinity;
  controls.maxAzimuthAngle = Infinity;

  // Full vertical inspection (look down at floor/seats & tilt up at ceiling/lighting)
  // while keeping small polar margins to prevent camera flipping at the poles
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI - 0.1;

  // Smooth zoom distances suited to the large 23m × 27m IMAX auditorium volume
  controls.minDistance = 1.0;
  controls.maxDistance = 16.5;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.85;

  const screenCenter = new THREE.Vector3(
    SCREEN.centerX,
    SCREEN.centerY,
    SCREEN.centerZ
  );

  // Initial overview framing
  const overviewPos = new THREE.Vector3(...CAMERA_CONFIG.overview.position);
  const overviewTarget = new THREE.Vector3(...CAMERA_CONFIG.overview.target);
  camera.position.copy(overviewPos);
  camera.fov = CAMERA_CONFIG.overview.fov;
  camera.updateProjectionMatrix();
  controls.target.copy(overviewTarget);
  controls.update();

  let mode = "overview"; // "overview" | "seat"
  let activeSeat = null;

  // Smooth transition animation state
  let transition = null;

  // Seat look-around Euler angles (unrestricted 360° yaw; safe clamped pitch)
  let baseYaw = 0;
  let basePitch = 0;
  let yawOffset = 0;
  let pitchOffset = 0;
  let targetYawOffset = 0;
  let targetPitchOffset = 0;
  let targetSeatFov = CAMERA_CONFIG.seatFov;
  const lookEuler = new THREE.Euler(0, 0, 0, "YXZ");
  const lookDir = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();

  // Pointer drag state for seat look-around
  let isLooking = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  function setMode(nextMode) {
    if (mode !== nextMode) {
      mode = nextMode;
      if (onModeChange) onModeChange(mode, activeSeat);
    }
  }

  function startTransition({ toPos, toLookAt, toFov, onComplete }) {
    const fromPos = camera.position.clone();
    const fromLookAt = new THREE.Vector3();

    if (mode === "seat" && activeSeat && !transition) {
      camera.getWorldDirection(lookDir);
      fromLookAt.copy(camera.position).addScaledVector(lookDir, 10);
    } else {
      fromLookAt.copy(controls.target);
    }

    transition = {
      startTime: performance.now(),
      duration: CAMERA_CONFIG.transitionDurationMs,
      fromPos,
      toPos: toPos.clone(),
      fromLookAt,
      toLookAt: toLookAt.clone(),
      fromFov: camera.fov,
      toFov,
      onComplete: onComplete || null,
    };
  }

  function computeSeatBaseAngles(eyePos) {
    const dir = screenCenter.clone().sub(eyePos).normalize();
    // Standard YXZ camera forward is -Z
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    return { yaw, pitch };
  }

  /**
   * Smoothly moves the camera to the given seat's eye-level view facing the screen.
   */
  function moveToSeat(seat) {
    if (!seat) return;
    activeSeat = seat;
    controls.enabled = false;

    const angles = computeSeatBaseAngles(seat.eyePosition);
    baseYaw = angles.yaw;
    basePitch = angles.pitch;
    yawOffset = 0;
    pitchOffset = 0;
    targetYawOffset = 0;
    targetPitchOffset = 0;
    targetSeatFov = CAMERA_CONFIG.seatFov;

    mode = "seat";
    if (onModeChange) onModeChange(mode, activeSeat);

    startTransition({
      toPos: seat.eyePosition,
      toLookAt: screenCenter,
      toFov: CAMERA_CONFIG.seatFov,
    });
  }

  /**
   * Smoothly returns the camera to the signature auditorium overview position.
   */
  function moveToOverview() {
    activeSeat = null;
    isLooking = false;
    setMode("overview");

    startTransition({
      toPos: overviewPos,
      toLookAt: overviewTarget,
      toFov: CAMERA_CONFIG.overview.fov,
      onComplete: () => {
        controls.target.copy(overviewTarget);
        controls.enabled = true;
        controls.update();
      },
    });
  }

  /**
   * Resets view: straightens gaze and zoom in Seat View, or restores default Overview angle.
   */
  function resetCamera() {
    if (mode === "seat" && activeSeat) {
      const angles = computeSeatBaseAngles(activeSeat.eyePosition);
      baseYaw = angles.yaw;
      basePitch = angles.pitch;
      targetYawOffset = 0;
      targetPitchOffset = 0;
      targetSeatFov = CAMERA_CONFIG.seatFov;
      startTransition({
        toPos: activeSeat.eyePosition,
        toLookAt: screenCenter,
        toFov: CAMERA_CONFIG.seatFov,
        onComplete: () => {
          yawOffset = 0;
          pitchOffset = 0;
        },
      });
    } else {
      moveToOverview();
    }
  }

  function handlePointerDown(event) {
    if (mode !== "seat") {
      // Allow manual orbit drag to cancel an in-progress overview transition
      if (transition) {
        controls.enabled = true;
        transition = null;
      }
      return;
    }

    isLooking = true;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
  }

  function handlePointerMove(event) {
    if (mode !== "seat" || !isLooking) return;

    const dx = event.clientX - lastPointerX;
    const dy = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;

    // If the user drags during a seat transition, hand off immediately at eye level
    if (transition) {
      const angles = computeSeatBaseAngles(activeSeat.eyePosition);
      baseYaw = angles.yaw;
      basePitch = angles.pitch;
      camera.position.copy(activeSeat.eyePosition);
      camera.fov = targetSeatFov;
      camera.updateProjectionMatrix();
      transition = null;
    }

    const sensitivity = 0.0042;
    // Complete unrestricted 360-degree horizontal rotation
    targetYawOffset -= dx * sensitivity;

    // Wide vertical rotation (floor to ceiling) safely clamped before gimbal flip
    const minPitchOffset = -CAMERA_CONFIG.maxAbsolutePitch - basePitch;
    const maxPitchOffset = CAMERA_CONFIG.maxAbsolutePitch - basePitch;
    targetPitchOffset = THREE.MathUtils.clamp(
      targetPitchOffset - dy * sensitivity,
      minPitchOffset,
      maxPitchOffset
    );
  }

  function handlePointerUp() {
    isLooking = false;
  }

  function handleWheel(event) {
    if (mode !== "seat" || !activeSeat) return;
    event.preventDefault();

    // Smooth optical FOV zoom while staying fixed at the seat's eye level
    const zoomStep = event.deltaY * 0.032;
    targetSeatFov = THREE.MathUtils.clamp(
      targetSeatFov + zoomStep,
      CAMERA_CONFIG.seatMinFov,
      CAMERA_CONFIG.seatMaxFov
    );

    if (transition) {
      const angles = computeSeatBaseAngles(activeSeat.eyePosition);
      baseYaw = angles.yaw;
      basePitch = angles.pitch;
      camera.position.copy(activeSeat.eyePosition);
      transition = null;
    }
  }

  function getLocalFloorY(z) {
    if (z < ROOM.frontApronZ) return ROOM.stageHeight;
    const firstRowEdgeZ = SEATING.firstRowZ - SEATING.rowPitch / 2;
    if (z < firstRowEdgeZ) return 0;
    const rowIdx = Math.min(
      SEATING.rows.length - 1,
      Math.max(0, Math.floor((z - firstRowEdgeZ) / SEATING.rowPitch))
    );
    return rowIdx * SEATING.rowRise;
  }

  function clampInsideAuditorium() {
    const b = CAMERA_CONFIG.bounds;
    const floorClearY = getLocalFloorY(camera.position.z) + 1.15;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, b.minX, b.maxX);
    camera.position.y = THREE.MathUtils.clamp(
      camera.position.y,
      Math.max(b.minY, floorClearY),
      b.maxY
    );
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, b.minZ, b.maxZ);
  }

  function update(deltaSeconds) {
    if (transition) {
      const elapsed = performance.now() - transition.startTime;
      const rawT = Math.min(1, elapsed / transition.duration);
      const t = rawT < 0.5
        ? 4 * rawT * rawT * rawT
        : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      camera.position.lerpVectors(transition.fromPos, transition.toPos, t);
      lookTarget.lerpVectors(transition.fromLookAt, transition.toLookAt, t);
      camera.lookAt(lookTarget);
      controls.target.copy(lookTarget);

      camera.fov = THREE.MathUtils.lerp(transition.fromFov, transition.toFov, t);
      camera.updateProjectionMatrix();

      if (rawT >= 1) {
        const done = transition.onComplete;
        transition = null;
        if (done) done();
      }
      return;
    }

    if (mode === "seat" && activeSeat) {
      const damp = 1 - Math.exp(-12 * deltaSeconds);
      yawOffset = THREE.MathUtils.lerp(yawOffset, targetYawOffset, damp);
      pitchOffset = THREE.MathUtils.lerp(pitchOffset, targetPitchOffset, damp);

      if (Math.abs(camera.fov - targetSeatFov) > 0.02) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetSeatFov, damp);
        camera.updateProjectionMatrix();
      }

      camera.position.copy(activeSeat.eyePosition);
      lookEuler.set(basePitch + pitchOffset, baseYaw + yawOffset, 0, "YXZ");
      camera.quaternion.setFromEuler(lookEuler);
      return;
    }

    // Overview mode: unrestricted 360° OrbitControls safely inside auditorium bounds
    controls.update();
    clampInsideAuditorium();
  }

  domElement.addEventListener("pointerdown", handlePointerDown);
  domElement.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerUp);

  return {
    controls,
    getMode: () => mode,
    getActiveSeat: () => activeSeat,
    isTransitioning: () => transition !== null,
    getViewAngles: () => ({
      yawDeg: Math.round(((baseYaw + yawOffset) * 180) / Math.PI),
      pitchDeg: Math.round(((basePitch + pitchOffset) * 180) / Math.PI),
      fov: Math.round(camera.fov),
    }),
    moveToSeat,
    moveToOverview,
    resetCamera,
    update,
    dispose: () => {
      domElement.removeEventListener("pointerdown", handlePointerDown);
      domElement.removeEventListener("wheel", handleWheel);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      controls.dispose();
    },
  };
}
